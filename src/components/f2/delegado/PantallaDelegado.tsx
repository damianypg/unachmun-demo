"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EstadoDelegado } from "@/lib/f2/delegado";
import { usaLista } from "@/lib/f2/sala";
import { formatoReloj, restanteMs, textoPosicion } from "@/lib/f2/calculos";
import { diaClave, hora } from "@/lib/f2/fechas";
import { VERBALES_POR_ESCRITA } from "@/lib/f2/amonestaciones";
import { Bandera } from "@/components/f2/Bandera";
import { conBase } from "@/demo/sesion";
import { AvisoConexion, useEnVivo } from "@/components/f2/EnVivo";
import { Campana, CabeceraDelegado, NavDelegado } from "./Marco";

const ETQ_ESTADO = { PV: "presente y votando", P: "presente", A: "ausente" } as const;
const NOMBRE_VOTO = { FAVOR: "a favor", CONTRA: "en contra", ABSTENCION: "abstención" } as const;

/** "hace 3 min" */
function haceCuanto(iso: string, ahora: number) {
  const min = Math.max(0, Math.round((ahora - new Date(iso).getTime()) / 60000));
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  return `hace ${h} h`;
}

/** "Cierra hoy a las 23:59" / "Cierra el 3 de diciembre a las 23:59" */
function textoCierre(iso: string, ahora: number) {
  const hoy = diaClave(new Date(ahora)) === diaClave(iso);
  const manana = diaClave(new Date(ahora + 86400_000)) === diaClave(iso);
  const dia = hoy ? "hoy" : manana ? "mañana" : `el ${new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", day: "numeric", month: "long" }).format(new Date(iso))}`;
  return `Cierra ${dia} a las ${hora(iso)}`;
}

export function PantallaDelegado({ inicial }: { inicial: EstadoDelegado }) {
  const [e, setE] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const desfase = useRef(new Date(inicial.ahora).getTime() - Date.now());
  const [ahora, setAhora] = useState(() => Date.now() + desfase.current);
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now() + desfase.current), 500);
    return () => clearInterval(t);
  }, []);
  const refrescar = useCallback(async () => {
    const r = await fetch("/api/delegado/estado", { cache: "no-store" }).catch(() => null);
    if (r?.status === 401) return window.location.assign(conBase("/"));
    if (r?.ok) {
      const d = await r.json();
      desfase.current = new Date(d.estado.ahora).getTime() - Date.now();
      setE(d.estado);
    }
  }, []);
  const conexion = useEnVivo(e.comite.id, refrescar);

  async function enviar(url: string, cuerpo: unknown) {
    setOcupado(true);
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
      const d = await r.json();
      if (!d.ok) setError(d.error ?? "No se pudo.");
      else setError(null);
      await refrescar();
    } catch {
      setError("No hay conexión. Revisa tu internet e inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  const avisoError = error && (
    <p role="alert" className="m-0 rounded-[4px] border border-[#E6B999] bg-[#FBE3D6] px-3.5 py-2.5 text-[14px] text-[#7A3410]">{error}</p>
  );

  // ── Votación abierta: votar es lo único importante (maqueta DelegadoVoto.dc.html) ──────────────
  if (e.votacion) {
    const v = e.votacion;
    const mio = e.yo.voto?.sentido ?? null;
    const ausente = e.yo.estado === "A" || e.yo.sinVoto;
    const sinAbstencion = v.deFondo && e.yo.estado === "PV";
    const SEL = {
      FAVOR: { background: "#00306F", color: "#FEFEFE", border: "2px solid #00306F" },
      CONTRA: { background: "#FBE3D6", color: "#7A3410", border: "2px solid #B4531F" },
      ABSTENCION: { background: "#E3EAF1", color: "#042341", border: "2px solid #4C6178" },
    } as const;
    const detalle = [
      v.propone ? `Propone ${v.propone.nombre}.` : null,
      v.detalle ? `${v.detalle.charAt(0).toLocaleUpperCase("es")}${v.detalle.slice(1)}.` : null,
      `Pasa con ${v.mayoria === "DOS_TERCIOS" ? "dos tercios" : "mayoría simple"}.`,
    ].filter(Boolean).join(" ");
    return (
      <>
        <CabeceraDelegado
          romano={e.comite.romano} color={e.comite.color} comite={e.comite.nombre}
          linea={`${e.yo.nombre}, ${ETQ_ESTADO[e.yo.estado]}`}
          derecha={<Bandera iso={e.yo.iso} nombre={e.yo.nombre} ancho={40} alto={30} alt={e.yo.iso ? `Bandera de ${e.yo.nombre}` : e.yo.nombre} />}
        />
        <main className="flex flex-1 flex-col gap-[18px] px-5 pb-5 pt-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B4531F]" aria-hidden="true" />
            <span className="font-bold text-[#8A3A12]">Votación abierta</span>
          </div>
          <div>
            <h1 className="m-0 text-[26px] font-extrabold leading-[1.2] [text-wrap:pretty]">{v.titulo}</h1>
            <p className="mb-0 mt-2 text-[#4C6178]">
              {v.propone && <Bandera iso={v.propone.iso} nombre={v.propone.nombre} ancho={20} alto={15} style={{ verticalAlign: -2, marginRight: 6, display: v.propone.iso ? "inline" : "inline-flex" }} />}
              {detalle}
            </p>
          </div>
          {ausente ? (
            <p className="m-0 rounded-[6px] border border-[#E6B999] bg-[#FBE3D6] px-3.5 py-3 text-[14px] text-[#7A3410]">
              {e.yo.sinVoto ? "Tu puesto participa sin voto. Aquí puedes seguir la votación." : "Tu delegación figura como ausente en esta sesión y no puede votar. Si estás en la sala, avísale a la mesa."}
            </p>
          ) : (
            <div role="radiogroup" aria-label="Tu voto" className="flex flex-col gap-2.5">
              {(["FAVOR", "CONTRA", "ABSTENCION"] as const).map((k) => {
                const on = mio === k;
                const bloqueada = k === "ABSTENCION" && sinAbstencion;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={ocupado || bloqueada}
                    onClick={() => !on && enviar("/api/delegado/voto", { votacionId: v.id, sentido: k })}
                    className="flex min-h-[68px] items-center gap-3.5 rounded-[4px] px-[18px] text-left disabled:opacity-60"
                    style={on ? SEL[k] : { background: "#FBFCFD", color: "#042341", border: "1px solid #B8C7D6" }}
                  >
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full border-2 border-current">
                      {on && <span className="h-3 w-3 rounded-full bg-current" />}
                    </span>
                    <span className="text-[18px] font-extrabold">{k === "FAVOR" ? "A favor" : k === "CONTRA" ? "En contra" : "Abstención"}</span>
                    {bloqueada && <span className="ml-auto text-[13px] font-semibold">No disponible</span>}
                  </button>
                );
              })}
            </div>
          )}
          {avisoError}
          {!ausente && (
            <p className="m-0 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] px-3.5 py-3 text-[14px]" aria-live="polite">
              {e.yo.voto
                ? `Votaste ${NOMBRE_VOTO[e.yo.voto.sentido]} a las ${hora(e.yo.voto.hora)}. Puedes cambiar tu voto hasta que la mesa cierre la votación.`
                : sinAbstencion
                  ? "Elige una opción. Tu delegación está presente y votando: en esta votación no puede abstenerse."
                  : "Elige una opción. Tu voto llega al instante a la mesa."}
            </p>
          )}
          <div className="mt-auto text-center text-[13px] text-[#4C6178]">
            {v.votaron} de {e.resumen.presentes} delegaciones ya votaron. El resultado aparece cuando la mesa cierre la votación.
          </div>
        </main>
        <AvisoConexion estado={conexion} />
      </>
    );
  }

  // ── Debate (maqueta Delegado.dc.html) ──────────────────────────────────────────────────────────
  const sesionAbierta = e.sesion && !e.sesion.fin;
  const hayLista = usaLista(e.momento);
  const paso = e.yo.pidiendo ? 1 : e.yo.posicion > 0 ? 2 : 0;
  const arriba = paso === 1;
  const turno = e.estrado.turno;
  const restMs = restanteMs(e.estrado.crono, ahora);
  const lineaSesion = sesionAbierta ? `Sesión ${e.sesion!.numero}, en curso` : e.sesion ? `Sesión ${e.sesion.numero} terminada` : "Sin sesión en curso";

  let boton: { texto: string; nota: string; fondo: string; borde: string; accion: string | null };
  if (e.yo.hablando) boton = { texto: "Tienes la palabra", nota: `Te quedan ${formatoReloj(restMs)}`, fondo: "#FBFCFD", borde: "2px solid #00306F", accion: null };
  else if (paso === 1) boton = { texto: "Bajar cartel", nota: "Esperando que la mesa te sume a la lista", fondo: "#FBFCFD", borde: "2px solid #C9A064", accion: "bajar" };
  else if (paso === 2) boton = { texto: textoPosicion(e.yo.posicion), nota: "Toca para salir de la lista", fondo: "#FBFCFD", borde: "1px solid #B8C7D6", accion: "salir" };
  else if (!sesionAbierta || !hayLista || e.yo.estado === "A")
    boton = {
      texto: "Levantar cartel",
      nota: !sesionAbierta ? "No hay una sesión en curso" : e.yo.estado === "A" ? "Figuras como ausente: avísale a la mesa" : e.momento === "CAUCUS_SIMPLE" ? "Caucus simple: no hay lista de oradores" : "La mesa está tomando asistencia",
      fondo: "#E3EAF1", borde: "1px solid #D5DEE7", accion: null,
    };
  else boton = { texto: "Levantar cartel", nota: "Pide la palabra a la mesa", fondo: "#C9A064", borde: "1px solid #C9A064", accion: "levantar" };

  const doc = e.documento;
  return (
    <>
      <CabeceraDelegado romano={e.comite.romano} color={e.comite.color} comite={e.comite.nombre} linea={lineaSesion} derecha={<Campana pendientes={e.notas.noLeidas} />} />
      <main className="flex flex-1 flex-col gap-4 px-5 pb-5 pt-1.5">
        <div className="flex flex-col items-center pt-[22px]">
          <div
            className="placa w-full rounded-[4px] bg-[#042341] px-5 pb-[18px] pt-[22px] text-center text-[#FEFEFE] box-border"
            style={{ transform: arriba ? "translateY(-18px)" : "translateY(0)", boxShadow: arriba ? "0 14px 24px rgba(4,35,65,.22)" : "none" }}
          >
            <div className="mb-3 flex justify-center">
              <Bandera iso={e.yo.iso} nombre={e.yo.nombre} ancho={72} alto={54} sobreOscuro />
            </div>
            <div className="font-anton text-[46px] uppercase leading-none tracking-[.02em] [overflow-wrap:anywhere]">{e.yo.nombre}</div>
            <div className="mt-1.5 text-[14px] opacity-85">{e.yo.delegado}</div>
            {e.yo.sinVoto && <div className="mt-1 text-[13px] text-[#E8D8A8]">Participa sin voto</div>}
          </div>
          <div className="palo w-2.5 bg-[#9FB2C6]" style={{ height: arriba ? 34 : 16 }} aria-hidden="true" />
        </div>

        <div className="flex items-center gap-3 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] px-3.5 py-3">
          <div className="flex-1">
            <div className="text-[13px] text-[#4C6178]">{e.momento === "CAUCUS_SIMPLE" ? "Caucus simple" : turno ? "Tiene la palabra" : "En el estrado"}</div>
            <div className="flex items-center gap-2 text-[17px] font-extrabold">
              {e.momento === "CAUCUS_SIMPLE" ? (
                e.estrado.mocion?.tema ?? "Debate informal"
              ) : turno ? (
                <>
                  <Bandera iso={turno.iso} nombre={turno.nombre} ancho={24} alto={18} />
                  {turno.nombre}
                </>
              ) : (
                <span className="font-semibold text-[#4C6178]">Nadie por ahora</span>
              )}
            </div>
          </div>
          {(turno || e.momento === "CAUCUS_SIMPLE") && <div className="font-anton text-[34px]" role="timer">{formatoReloj(restMs)}</div>}
        </div>

        <button
          type="button"
          disabled={!boton.accion || ocupado}
          aria-pressed={paso === 1}
          onClick={() => boton.accion && enviar("/api/delegado/palabra", { accion: boton.accion })}
          className="flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-[4px] px-4 py-2 text-[#042341] disabled:cursor-default"
          style={{ background: boton.fondo, border: boton.borde }}
        >
          <span className="text-[17px] font-extrabold">{boton.texto}</span>
          <span className="text-[13px]">{boton.nota}</span>
        </button>
        {avisoError}

        {(e.amonestaciones.verbales > 0 || e.amonestaciones.escritas > 0) && (
          <Link href="/plataforma/delegado/perfil" className="flex min-h-[44px] items-center gap-3 rounded-[6px] border border-[#E6B999] bg-[#FBE3D6] px-3.5 py-3 text-[14px] no-underline" style={{ color: "#7A3410" }}>
            <span className="flex-1"><strong className="block">{e.amonestaciones.escritas ? "Tienes una amonestación escrita" : `Tienes ${e.amonestaciones.verbales} de ${VERBALES_POR_ESCRITA} amonestaciones verbales`}</strong>Solo la ven tú y la mesa.</span>
            <span className="font-bold underline">Ver</span>
          </Link>
        )}

        <div className="flex flex-col rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
          {doc && (
            <Link href="/plataforma/delegado/documentos" className="flex min-h-[44px] items-center gap-3 border-b border-[#E3EAF1] p-3.5 no-underline" style={{ color: "#042341" }}>
              <div className="flex-1">
                <div className="font-bold">{doc.titulo}</div>
                {doc.subido ? (
                  <div className="text-[13px] text-[#4C6178]">Subido{doc.version > 1 ? `, versión ${doc.version}` : ""}. {textoCierre(doc.cierre, ahora)}</div>
                ) : (
                  <div className="text-[13px] font-semibold text-[#8A3A12]">{textoCierre(doc.cierre, ahora)}, aún no lo subes</div>
                )}
              </div>
              <span className={`rounded-[4px] px-3.5 py-2 text-[14px] font-extrabold ${doc.subido ? "border border-[#B8C7D6]" : "bg-[#C9A064]"}`}>{doc.subido ? "Ver" : "Subir"}</span>
            </Link>
          )}
          <Link href="/plataforma/delegado/notas" className="flex min-h-[44px] items-center gap-3 p-3.5 no-underline" style={{ color: "#042341" }}>
            <div className="flex-1">
              <div className="font-bold">{e.momento === "ANTEPROYECTOS" ? "Mensajes y enmiendas" : "Mensajes"}</div>
              <div className="flex items-center gap-1.5 text-[13px] text-[#4C6178]">
                {e.notas.ultima ? (
                  <>
                    <Bandera iso={e.notas.ultima.iso} nombre={e.notas.ultima.de} ancho={20} alto={15} />
                    {e.notas.ultima.de} te escribió {haceCuanto(e.notas.ultima.hora, ahora)}
                  </>
                ) : (
                  "Todavía no recibes mensajes"
                )}
              </div>
            </div>
            {e.notas.noLeidas > 0 && <span className="rounded-xl bg-[#00306F] px-[9px] py-0.5 text-[13px] font-bold text-[#FEFEFE]">{e.notas.noLeidas}</span>}
          </Link>
        </div>
      </main>
      <NavDelegado activa="sesion" />
      <AvisoConexion estado={conexion} />
    </>
  );
}
