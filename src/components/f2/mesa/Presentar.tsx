"use client";

import { useEffect, useRef, useState } from "react";
import type { Escena } from "@/demo/db";
import type { EstadoSala } from "@/lib/f2/sala";
import { formatoReloj, restanteMs } from "@/lib/f2/calculos";
import { conBase } from "@/demo/sesion";
import { Bandera } from "@/components/f2/Bandera";
import { PantallaSala } from "./PantallaSala";
import { useSala } from "./usarSala";
import { btnPri, btnSec, opcion, tarjeta } from "./tipos";

const ESCENAS: [Escena, string][] = [["EN_VIVO", "Sesión en vivo"], ["QR", "Código QR"], ["AVISO", "Aviso"], ["RECESO", "Receso"]];

/** Texto que se guarda solo, poco después de dejar de escribir. */
function useBorrador(valor: string, guardar: (t: string) => void) {
  const [texto, setTexto] = useState(valor);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimo = useRef(valor);
  const fn = useRef(guardar);
  fn.current = guardar;
  useEffect(() => {
    // Cambió desde otra pantalla (por ejemplo, otra persona de la mesa) y aquí no hay nada a medio escribir
    if (!t.current && valor !== ultimo.current) {
      ultimo.current = valor;
      setTexto(valor);
    }
  }, [valor]);
  const vaciar = () => {
    if (!t.current) return;
    clearTimeout(t.current);
    t.current = null;
    fn.current(ultimo.current);
  };
  const alSalir = useRef(vaciar);
  alSalir.current = vaciar;
  useEffect(() => () => alSalir.current(), []);
  return {
    value: texto,
    onBlur: vaciar,
    onChange: (ev: React.ChangeEvent<HTMLTextAreaElement>) => {
      setTexto(ev.target.value);
      ultimo.current = ev.target.value;
      if (t.current) clearTimeout(t.current);
      t.current = setTimeout(vaciar, 400);
    },
  };
}

/** Vista de presentador: a la izquierda lo que ve la sala, a la derecha lo que solo ve la mesa. */
export function Presentar({ inicial, gestiona }: { inicial: EstadoSala; gestiona: boolean }) {
  const { e, ahora, error, ocupado, accion } = useSala(inicial, gestiona);
  const p = e.pantalla;
  const aviso = useBorrador(p.aviso, (t) => void accion({ accion: "pantalla", aviso: t }));
  const notas = useBorrador(e.mesa?.notas ?? "", (t) => void accion({ accion: "pantalla", notas: t }));
  const turno = e.estrado.turno;
  const crono = e.estrado.crono;
  const rest = restanteMs(crono, ahora);
  const conOrador = e.momento !== "ASISTENCIA" && e.momento !== "VOTACION";
  const simple = e.momento === "CAUCUS_SIMPLE";
  const url = conBase(`/plataforma/proyeccion/${e.comite.id}/`);
  // La vista previa muestra la escena elegida aunque la sala todavía no la vea
  const previa: EstadoSala = { ...e, pantalla: { ...p, aviso: aviso.value, presentando: true } };

  return (
    <main className="mx-auto flex max-w-[1400px] flex-wrap items-start gap-5 px-6 pb-12 pt-6 max-[600px]:px-4">
      {error && <p role="alert" className="m-0 basis-full rounded-[4px] border border-[#E6B999] bg-[#FBE3D6] px-3.5 py-2.5 text-[14px] text-[#7A3410]">{error}</p>}
      <section aria-labelledby="h-sala" className={`${tarjeta} min-w-0 flex-[999_1_560px] p-5`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 id="h-sala" className="m-0 text-[22px] font-extrabold">Lo que ve la sala</h1>
            <p role="status" className="m-0 text-[14px] text-[#4C6178]">{p.presentando ? "La sala está viendo esto ahora." : "Vista previa. La sala todavía no lo ve."}</p>
          </div>
          {gestiona && (
            <div className="flex flex-wrap gap-2">
              {p.presentando ? (
                <>
                  <a href={url} target={`sala-${e.comite.id}`} className="inline-flex min-h-[44px] items-center rounded-[4px] border border-[#B8C7D6] px-3.5 text-[14px] font-semibold no-underline" style={{ color: "#042341" }}>Abrir la ventana otra vez</a>
                  <button type="button" disabled={ocupado} onClick={() => accion({ accion: "pantalla", presentando: false })} className={btnPri}>Dejar de presentar</button>
                </>
              ) : (
                <button type="button" disabled={ocupado} onClick={() => { window.open(url, `sala-${e.comite.id}`); void accion({ accion: "pantalla", presentando: true }); }} className={btnPri}>Abrir en la pantalla de la sala</button>
              )}
            </div>
          )}
        </div>
        <div className="aspect-video w-full overflow-hidden border border-[#B8C7D6]"><PantallaSala e={previa} ahora={ahora} /></div>
        {gestiona && (
          <>
            <div role="radiogroup" aria-label="Qué ve la sala" className="mt-4 grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
              {ESCENAS.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={p.escena === k} disabled={ocupado} onClick={() => accion({ accion: "pantalla", escena: k })} className="min-h-[48px] rounded-[4px] px-2 text-[14px] font-bold" style={opcion(p.escena === k)}>{t}</button>)}
            </div>
            {p.escena === "EN_VIVO" && <p className="mb-0 mt-2.5 text-[14px] text-[#4C6178]">Sigue la sesión sola: asistencia, orador y tiempo, o la votación abierta.</p>}
            {p.escena === "AVISO" && (
              <label className="mt-3 flex flex-col gap-1.5 text-[14px] font-bold">
                Texto del aviso
                <textarea {...aviso} maxLength={400} className="campo font-normal" />
              </label>
            )}
          </>
        )}
      </section>

      <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
        {conOrador && (
          <section aria-labelledby="h-control" className={`${tarjeta} p-5`}>
            <h2 id="h-control" className="m-0 text-[17px] font-extrabold">Control del orador</h2>
            <div className="my-3 flex items-center gap-3">
              {turno && <Bandera iso={turno.iso} nombre={turno.nombre} ancho={40} alto={30} />}
              <span className="flex-1 text-[16px] font-bold">{simple ? "Caucus simple" : (turno?.nombre ?? "Nadie tiene la palabra")}</span>
              <span role="timer" className="font-anton text-[34px]" style={{ color: rest <= 10_000 ? "#B4531F" : "#042341" }}>{formatoReloj(rest)}</span>
            </div>
            {gestiona && (
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={ocupado || (!turno && !simple) || (rest === 0 && !crono.inicio)} onClick={() => accion({ accion: crono.inicio ? "crono.pausar" : "crono.iniciar" })} className={`${btnPri} flex-1`}>{crono.inicio ? "Pausar" : "Iniciar"}</button>
                {!simple && <button type="button" disabled={ocupado || !e.lista.length} onClick={() => accion({ accion: "orador.siguiente" })} className={`${btnSec} flex-1`}>{turno ? "Siguiente orador" : "Dar la palabra"}</button>}
              </div>
            )}
          </section>
        )}
        <section aria-labelledby="h-notas" className={`${tarjeta} p-5`}>
          <h2 id="h-notas" className="m-0 text-[17px] font-extrabold">Notas de la mesa</h2>
          <p id="notas-ayuda" className="mb-3 mt-0.5 text-[14px] text-[#4C6178]">La sala y los delegados no las ven. Se guardan solas.</p>
          <textarea {...notas} readOnly={!gestiona} aria-labelledby="h-notas" aria-describedby="notas-ayuda" maxLength={5000} className="campo min-h-[220px] w-full" />
        </section>
      </div>
    </main>
  );
}
