"use client";

import { useState } from "react";
import type { EstadoSala } from "@/lib/f2/sala";
import { Bandera } from "@/components/f2/Bandera";
import { btnPri, tarjeta, type Accion, type Del } from "./tipos";

const COLOR = { A: "#B4531F", P: "#3070A0", PV: "#042341" } as const;
const NOMBRE = { A: "ausente", P: "presente", PV: "presente y votando" } as const;
const enOscuro = "min-h-[44px] rounded-[4px] border border-[rgba(254,254,254,.4)] bg-transparent px-3.5 text-[14px] font-semibold text-[#FEFEFE] disabled:opacity-60";

/** Lista de asistencia: lo primero que ve la presidencia. En pleno debate se abre igual, sin cortar al orador. */
export function Asistencia({ e, gestiona, ocupado, accion, alAgregar, alVolver }: { e: EstadoSala; gestiona: boolean; ocupado: boolean; accion: Accion; alAgregar: () => void; alVolver?: () => void }) {
  const [retirar, setRetirar] = useState<string | null>(null);
  const abierta = !!e.sesion && !e.sesion.fin;
  const inicio = e.momento === "ASISTENCIA";
  const llamadas = e.delegaciones.filter((d) => d.marcada).length;
  const total = e.delegaciones.length;
  const pres = e.resumen.presentes;
  const edita = gestiona && abierta;
  return (
    <section aria-labelledby="h-asis" className={`${tarjeta} overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 text-[#FEFEFE]" style={{ background: e.comite.color }}>
        <div>
          <h1 id="h-asis" className="m-0 text-[22px] font-extrabold">Lista de asistencia</h1>
          <p className="m-0 text-[13px] text-[#E8D8A8]" aria-live="polite">{llamadas === total ? "Lista completa" : `${llamadas} de ${total} ${e.comite.esCorte ? "personas llamadas" : "delegaciones llamadas"}`}</p>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[13px]">
          <span><span className="mr-1 font-anton text-[28px]">{pres}</span>presentes</span>
          <span><span className="mr-1 font-anton text-[28px]">{pres ? e.resumen.simple : 0}</span>mayoría simple</span>
          <span><span className="mr-1 font-anton text-[28px]">{pres ? e.resumen.dosTercios : 0}</span>dos tercios</span>
          {pres > 0 && !e.resumen.quorum && <span className="font-semibold text-[#E8D8A8]">Falta quórum: mínimo {e.resumen.quorumMinimo}</span>}
        </div>
        <div className="flex-1" />
        {edita && (
          <div className="flex flex-wrap gap-2">
            {inicio && (
              <>
                <button type="button" disabled={ocupado} onClick={() => accion({ accion: "asistencia.todos", estado: "P" })} className={enOscuro}>Todos presentes</button>
                <button type="button" disabled={ocupado} onClick={() => accion({ accion: "asistencia.todos", estado: "PV" })} className={enOscuro}>Todos presentes y votando</button>
                <button type="button" disabled={ocupado || !llamadas} onClick={() => accion({ accion: "asistencia.todos", estado: null })} className={enOscuro}>Limpiar</button>
              </>
            )}
            <button type="button" onClick={alAgregar} className="min-h-[44px] rounded-[4px] border-0 bg-[#C9A064] px-4 text-[14px] font-extrabold text-[#042341]">Agregar adhoc</button>
          </div>
        )}
      </div>

      <ul className="m-0 grid list-none gap-x-10 px-5 py-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))" }}>
        {e.delegaciones.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[#EEF2F6] py-2">
            <Bandera iso={d.iso} nombre={d.nombre} ancho={40} alto={30} />
            <div className="min-w-[130px] flex-1">
              <div className="flex flex-wrap items-center gap-x-2 text-[16px] font-bold leading-[1.25]">
                {d.nombre}
                {(d.adhoc || d.reemplaza) && <span className="rounded-[3px] bg-[#F3E7CF] px-1.5 text-[12px] font-bold text-[#6B4A10]">{d.adhoc ? "Adhoc, sin voto" : "Adhoc"}</span>}
              </div>
              <div className="text-[13px] text-[#4C6178]">
                <Persona d={d} corte={e.comite.esCorte} />
                {d.conectada && <span className="ml-2 inline-flex items-center gap-1 text-[#00306F]"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#0070B0]" />En línea</span>}
              </div>
              {edita && (d.adhoc || d.reemplaza) && (
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => (d.adhoc && retirar !== d.id ? setRetirar(d.id) : void accion({ accion: "adhoc.retirar", delegacionId: d.id }).then(() => setRetirar(null)))}
                  className="min-h-[32px] border-0 bg-transparent p-0 text-[13px] font-bold text-[#00306F] underline"
                >
                  {d.reemplaza ? "Llegó el titular" : retirar === d.id ? "Confirmar: retirar adhoc" : "Retirar adhoc"}
                </button>
              )}
            </div>
            <div role="radiogroup" aria-label={`Asistencia de ${d.nombre}`} className="flex rounded-[4px] bg-[#E3EAF1]">
              {(d.sinVoto ? (["A", "P"] as const) : (["A", "P", "PV"] as const)).map((k) => {
                const on = d.marcada && d.estado === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={`${d.nombre}, ${NOMBRE[k]}`}
                    disabled={!edita}
                    onClick={() => !on && accion({ accion: "asistencia", delegacionId: d.id, estado: k })}
                    className="h-11 w-12 rounded-[4px] border-0 text-[14px] font-extrabold"
                    style={on ? { background: COLOR[k], color: "#FEFEFE" } : { background: "transparent", color: "#4C6178" }}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D5DEE7] px-5 py-4">
        <p className="m-0 text-[13px] text-[#4C6178]">A: ausente. P: presente. PV: presente y votando, no puede abstenerse en votaciones de fondo.</p>
        {alVolver ? (
          <button type="button" onClick={alVolver} className={`${btnPri} min-h-[52px] px-6 text-[16px]`}>Volver a la sesión</button>
        ) : (
          edita && (
            <button type="button" disabled={ocupado || !pres} onClick={() => accion({ accion: "sesion.abrirDebate" })} className={`${btnPri} min-h-[52px] px-6 text-[16px]`}>
              {pres ? `Abrir el debate con ${pres} ${pres === 1 ? "presente" : "presentes"}` : "Marca al menos a una persona presente"}
            </button>
          )
        )}
      </div>
    </section>
  );
}

/** "Delegado: Mateo Andrade", o el cargo en la CIJ. */
export function Persona({ d, corte }: { d: Pick<Del, "delegado" | "reemplaza">; corte: boolean }) {
  if (!d.delegado) return <>Sin delegado asignado</>;
  return <>{corte ? d.delegado : `Delegado: ${d.delegado}`}{d.reemplaza?.titular ? `, reemplaza a ${d.reemplaza.titular}` : ""}</>;
}
