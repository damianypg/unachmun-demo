"use client";

import Link from "next/link";
import { useState } from "react";
import type { EstadoSala } from "@/lib/f2/sala";
import { formatoReloj, restanteMs } from "@/lib/f2/calculos";
import { Bandera } from "@/components/f2/Bandera";
import { Persona } from "./Asistencia";
import { MensajePendiente } from "./Revision";
import { btnPri, btnSec, tarjeta, type Accion, type Del } from "./tipos";

const TIEMPOS = [45, 60, 75, 90, 120];

/** Debate, anteproyectos y caucus: países a la izquierda, orador al centro y lo que espera a la mesa a la derecha. */
export function Debate({ e, ahora, gestiona, ocupado, accion, alAgregar, alCeder, mociones }: {
  e: EstadoSala; ahora: number; gestiona: boolean; ocupado: boolean; accion: Accion; alAgregar: () => void; alCeder: () => void; mociones: React.ReactNode;
}) {
  const [replica, setReplica] = useState(false);
  const simple = e.momento === "CAUCUS_SIMPLE";
  const corte = e.comite.esCorte;
  const turno = e.estrado.turno;
  const crono = e.estrado.crono;
  const rest = restanteMs(crono, ahora);
  const caucus = e.estrado.caucus ? restanteMs(e.estrado.caucus, ahora) : null;
  const avance = Math.min(100, Math.max(0, Math.round((rest / Math.max(1, crono.duracionSeg * 1000)) * 100)));
  const mensajes = e.mesa?.mensajes ?? [];
  const presentes = e.delegaciones.filter((d) => d.estado !== "A");

  function tocar(d: Del) {
    if (!gestiona || simple || d.estado === "A" || d.hablando) return;
    const enCola = e.lista.find((o) => o.delegacionId === d.id);
    return accion(enCola ? { accion: "orador.quitar", turnoId: enCola.turnoId } : { accion: "orador.agregar", delegacionId: d.id });
  }

  return (
    <div className="flex flex-wrap items-start gap-5">
      {/* Países */}
      <section aria-label={corte ? "Personas del comité" : "Países del comité"} className={`${tarjeta} order-2 min-w-0 flex-[1_1_290px] overflow-hidden xl:order-1 xl:max-w-[330px]`}>
        <div className="flex flex-col gap-3 px-4 py-3.5 text-[#FEFEFE]" style={{ background: e.comite.color }}>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px]">
            <span><span className="mr-1 font-anton text-[26px]">{e.resumen.presentes}</span>presentes</span>
            <span><span className="mr-1 font-anton text-[26px]">{e.resumen.simple}</span>mayoría simple</span>
            <span><span className="mr-1 font-anton text-[26px]">{e.resumen.dosTercios}</span>dos tercios</span>
          </div>
          {!e.resumen.quorum && <p className="m-0 text-[13px] font-semibold text-[#E8D8A8]">No hay quórum: hacen falta {e.resumen.quorumMinimo}.</p>}
          {gestiona && <button type="button" onClick={alAgregar} className="min-h-[44px] rounded-[4px] border border-[rgba(254,254,254,.4)] bg-transparent text-[14px] font-bold text-[#FEFEFE]">Agregar adhoc</button>}
        </div>
        {gestiona && !simple && <p className="m-0 px-4 pb-1.5 pt-3 text-[13px] text-[#4C6178]">Toca {corte ? "un nombre" : "un país"} para sumarlo a la lista. Tócalo otra vez para quitarlo.</p>}
        <ul className="m-0 max-h-[640px] list-none overflow-y-auto p-0 pb-2">
          {e.delegaciones.map((d) => {
            const i = e.lista.findIndex((o) => o.delegacionId === d.id);
            const aus = d.estado === "A";
            const am = e.mesa?.amonestaciones[d.id];
            return (
              <li key={d.id} className="flex items-center" style={{ background: d.hablando ? "#F3E7CF" : i >= 0 ? "#FBF5E8" : aus ? "#EEF2F6" : "transparent" }}>
                <button
                  type="button"
                  aria-pressed={i >= 0 || d.hablando}
                  aria-disabled={!gestiona || simple || aus || d.hablando || undefined}
                  disabled={ocupado}
                  onClick={() => tocar(d)}
                  className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 border-0 bg-transparent py-1.5 pl-4 pr-1 text-left text-[#042341]"
                >
                  <Bandera iso={d.iso} nombre={d.nombre} ancho={32} alto={24} />
                  <span className="min-w-0 flex-1 leading-[1.25]">
                    <span className="block text-[15px] font-bold">{d.nombre}</span>
                    <span className="block text-[12px] text-[#4C6178]">{d.hablando ? "Tiene la palabra" : aus ? "Ausente" : <Persona d={d} corte={corte} />}{d.adhoc ? ", adhoc sin voto" : ""}</span>
                  </span>
                  {i >= 0 && <span className="font-anton text-[20px] text-[#8A6420]">{i + 1}</span>}
                </button>
                {gestiona && (
                  <Link
                    href={`/plataforma/comite/${e.comite.id}/amonestaciones?a=${d.id}`}
                    aria-label={`Amonestar a ${d.nombre}${am?.verbales ? `, lleva ${am.verbales} verbales` : ""}${am?.escritas ? ", tiene una escrita" : ""}`}
                    title="Amonestar"
                    className="relative flex h-11 w-11 flex-none items-center justify-center"
                    style={{ color: am?.escritas ? "#B4531F" : "#4C6178" }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill={am?.escritas ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 21V4h13l-3 4.5 3 4.5H5" /></svg>
                    {!!am?.verbales && !am.escritas && <span aria-hidden="true" className="absolute right-0.5 top-0.5 rounded-[3px] bg-[#F3E7CF] px-1 text-[11px] font-bold text-[#6B4A10]">{am.verbales}</span>}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Orador */}
      <section aria-labelledby="h-orador" className={`${tarjeta} order-1 min-w-0 flex-[999_1_440px] p-5 xl:order-2`}>
        {!simple && (
          <div className="border-b border-[#E3EAF1] pb-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="m-0 text-[17px] font-extrabold">Lista de oradores</h2>
              {caucus !== null && <span className="text-[14px] text-[#4C6178]">Al caucus le quedan {formatoReloj(caucus)}</span>}
            </div>
            {e.lista.length === 0 && <p className="mb-0 mt-2 text-[14px] text-[#4C6178]">La lista está vacía.</p>}
            <ol className="m-0 mt-2.5 flex list-none flex-wrap gap-2 p-0">
              {e.lista.map((o, i) => (
                <li key={o.turnoId} className="flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[#D5DEE7] bg-[#EEF2F6] pl-3">
                  <span className="font-anton text-[17px] text-[#8A6420]">{i + 1}</span>
                  <Bandera iso={o.iso} nombre={o.nombre} ancho={24} alto={18} />
                  <span className="text-[14px] font-semibold">{o.nombre}{o.replica ? <span className="font-normal text-[#4C6178]"> (réplica)</span> : ""}</span>
                  {gestiona ? (
                    <span className="flex">
                      <button type="button" disabled={ocupado || i === 0} onClick={() => accion({ accion: "orador.subir", turnoId: o.turnoId })} aria-label={`Adelantar a ${o.nombre}`} className="h-11 w-9 border-0 bg-transparent text-[18px] text-[#4C6178] disabled:opacity-30">‹</button>
                      <button type="button" disabled={ocupado} onClick={() => accion({ accion: "orador.quitar", turnoId: o.turnoId })} aria-label={`Quitar a ${o.nombre}`} className="h-11 w-9 border-0 bg-transparent text-[18px] text-[#4C6178]">×</button>
                    </span>
                  ) : <span className="w-3" />}
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="mx-auto flex max-w-[520px] flex-col items-center gap-3 pt-6 text-center">
          {simple ? (
            <div>
              <h1 id="h-orador" className="m-0 text-[30px] font-extrabold leading-[1.15]">{e.estrado.mocion?.tema ?? "Caucus simple"}</h1>
              <p className="mb-0 mt-1 text-[#4C6178]">{e.estrado.mocion?.propone ? `Propuso ${e.estrado.mocion.propone.nombre}` : "Debate informal, sin lista de oradores"}</p>
            </div>
          ) : (
            <>
              {turno && <Bandera iso={turno.iso} nombre={turno.nombre} ancho={160} alto={120} />}
              <div>
                <h1 id="h-orador" className="m-0 text-[32px] font-extrabold leading-[1.15]">{turno ? turno.nombre : "Nadie tiene la palabra"}</h1>
                <p className="mb-0 mt-1 text-[#4C6178]">
                  {turno
                    ? `${corte ? (turno.delegado ?? "") : `Delegado: ${turno.delegado ?? "sin asignar"}`}${turno.replica ? ", derecho a réplica" : ""}${turno.cesion === "PREGUNTAS" ? ", cedió su tiempo a preguntas" : ""}`
                    : e.lista.length ? "Da la palabra a quien está primero en la lista." : `Toca ${corte ? "un nombre" : "un país"} para armar la lista.`}
                </p>
              </div>
            </>
          )}
          <div role="timer" aria-label={`Quedan ${formatoReloj(rest)}`} className="font-anton text-[120px] leading-none max-[420px]:text-[92px]" style={{ color: rest <= 10_000 ? "#B4531F" : "#042341" }}>{formatoReloj(rest)}</div>
          <div className="h-2 w-full bg-[#E3EAF1]"><div className="h-2 bg-[#C9A064]" style={{ width: `${avance}%` }} /></div>
          {gestiona && (
            <>
              <div className="flex w-full flex-wrap gap-2">
                {turno || simple ? (
                  <button type="button" disabled={ocupado || (rest === 0 && !crono.inicio)} onClick={() => accion({ accion: crono.inicio ? "crono.pausar" : "crono.iniciar" })} className={`${btnPri} min-h-[52px] flex-[2_1_130px] text-[17px]`}>{crono.inicio ? "Pausar" : "Iniciar"}</button>
                ) : (
                  <button type="button" disabled={ocupado || !e.lista.length} onClick={() => accion({ accion: "orador.siguiente" })} className={`${btnPri} min-h-[52px] flex-[2_1_130px] text-[17px]`}>Dar la palabra</button>
                )}
                {turno && <button type="button" disabled={ocupado || !e.lista.length} onClick={() => accion({ accion: "orador.siguiente" })} className={`${btnSec} min-h-[52px] flex-[2_1_140px] border-[#00306F]`}>Siguiente orador</button>}
                <button type="button" disabled={ocupado || (!turno && !simple)} onClick={() => accion({ accion: "crono.sumar", segundos: 15 })} className={`${btnSec} min-h-[52px] flex-[1_1_70px]`}>+15 s</button>
                <button type="button" disabled={ocupado} onClick={() => accion({ accion: "crono.reiniciar" })} className={`${btnSec} min-h-[52px] flex-[1_1_90px]`}>Reiniciar</button>
              </div>
              {!simple && (
                <div className="flex w-full flex-wrap items-center gap-2">
                  {(e.momento === "DEBATE_GENERAL" || e.momento === "ANTEPROYECTOS") && TIEMPOS.map((t) => {
                    const on = crono.duracionSeg === t;
                    return <button key={t} type="button" aria-pressed={on} aria-label={`${t} segundos por orador`} disabled={ocupado} onClick={() => !on && accion({ accion: "crono.duracion", segundos: t })} className="min-h-[44px] min-w-[54px] rounded-[4px] text-[14px] font-bold" style={on ? { background: "#042341", color: "#FEFEFE", border: "1px solid #042341" } : { background: "#FBFCFD", color: "#042341", border: "1px solid #B8C7D6" }}>{t} s</button>;
                  })}
                  <button type="button" aria-expanded={replica} onClick={() => setReplica(!replica)} className={`${btnSec} ml-auto`}>Derecho a réplica</button>
                </div>
              )}
              {!simple && replica && (
                <label className="flex w-full flex-col gap-1.5 text-left text-[14px] font-bold">
                  ¿Quién responde? Pasa al primer lugar de la lista
                  <select value="" onChange={async (ev) => { if (ev.target.value && (await accion({ accion: "orador.replica", delegacionId: ev.target.value }))) setReplica(false); }} className="campo font-normal">
                    <option value="">Elige a alguien</option>
                    {presentes.filter((d) => !d.hablando).map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                  </select>
                </label>
              )}
              {!simple && turno && (
                <div className="flex w-full flex-wrap items-center gap-2 border-t border-[#E3EAF1] pt-3 text-left">
                  <span className="text-[14px] text-[#4C6178]">Cede su tiempo</span>
                  <button type="button" disabled={ocupado} onClick={() => accion({ accion: "ceder", destino: "MESA" })} className={btnSec}>a la mesa</button>
                  <button type="button" disabled={ocupado} onClick={() => accion({ accion: "ceder", destino: "PREGUNTAS" })} className={btnSec}>a preguntas</button>
                  <button type="button" disabled={ocupado} onClick={alCeder} className={btnSec}>a otra delegación</button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Lo que espera a la mesa */}
      <aside aria-label="Pendientes de la mesa" className="order-3 flex min-w-0 flex-[1_1_290px] flex-col gap-4 xl:max-w-[350px]">
        {!simple && gestiona && (
          <section aria-labelledby="h-pedidos" className={tarjeta}>
            <h2 id="h-pedidos" className="m-0 px-4 pb-1 pt-3.5 text-[16px] font-extrabold">Levantaron su cartel</h2>
            {e.pedidos.length === 0 && <p className="m-0 px-4 pb-3.5 text-[14px] text-[#4C6178]">Nadie pide la palabra por ahora.</p>}
            {e.pedidos.map((p) => (
              <div key={p.solicitudId} className="flex items-center gap-2.5 px-4 py-1.5 last:pb-3">
                <Bandera iso={p.iso} nombre={p.nombre} ancho={28} alto={21} />
                <span className="flex-1 text-[15px] font-semibold">{p.nombre}</span>
                <button type="button" disabled={ocupado} onClick={() => accion({ accion: "solicitud.aprobar", solicitudId: p.solicitudId })} aria-label={`Sumar a ${p.nombre} a la lista`} className={btnPri}>Sumar</button>
                <button type="button" disabled={ocupado} onClick={() => accion({ accion: "solicitud.rechazar", solicitudId: p.solicitudId })} aria-label={`Rechazar el pedido de ${p.nombre}`} className="h-11 w-9 border-0 bg-transparent text-[20px] text-[#4C6178]">×</button>
              </div>
            ))}
          </section>
        )}
        <section aria-labelledby="h-msg" className={`${tarjeta} px-4 py-3.5`}>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 id="h-msg" className="m-0 text-[16px] font-extrabold">Mensaje por aprobar</h2>
            {mensajes.length > 0 && <Link href={`/plataforma/comite/${e.comite.id}/notas`} className="inline-flex min-h-[32px] items-center text-[13px] font-bold">{mensajes.length === 1 ? "Ver mensajes" : `Ver los ${mensajes.length}`}</Link>}
          </div>
          {mensajes[0] ? <MensajePendiente key={mensajes[0].id} m={mensajes[0]} gestiona={gestiona} cerrado={false} /> : <p className="m-0 text-[14px] text-[#4C6178]">Estás al día.</p>}
        </section>
        {mociones}
      </aside>
    </div>
  );
}
