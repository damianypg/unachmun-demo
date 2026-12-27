"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useYo } from "@/demo/hooks";
import { leer, MESA, type Enmienda, type NotaDiplomatica } from "@/demo/db";
import { puede } from "@/lib/f2/permisos";
import { fechaCorta, hora } from "@/lib/f2/fechas";
import { accionEnmienda } from "@/lib/f2/enmiendas";
import { Bandera } from "@/components/f2/Bandera";
import { Decidir, enviar, MensajePendiente, MOTIVOS_DEVOLUCION } from "@/components/f2/mesa/Revision";
import { btnPri, btnSec, tarjeta } from "@/components/f2/mesa/tipos";

/** Mensajes de la mesa: lo que espera aprobación, las enmiendas y lo que le escriben a la mesa. */
export function Vista({ id }: { id: string }) {
  const { yo } = useYo();
  if (!yo) return null;
  const db = leer();
  const gestiona = puede(yo, "nota.moderar", { comiteId: id });
  const momento = db.salas.find((s) => s.comiteId === id)?.momento;
  const cerrado = momento === "VOTACION";
  const conEnmiendas = momento === "ANTEPROYECTOS";
  const dels = new Map(db.delegaciones.filter((d) => d.comiteId === id).map((d) => [d.id, d]));
  const pais = (x: string) => (x === MESA ? { nombre: "La mesa", iso: null } : { nombre: dels.get(x)?.nombre ?? "Adhoc retirado", iso: dels.get(x)?.codigoIso ?? null });
  const notas = db.notas.filter((n) => n.comiteId === id);
  const pendientes = notas.filter((n) => n.estado === "PENDIENTE").sort((a, b) => a.creadaEn.localeCompare(b.creadaEn));
  const aMesa = notas.filter((n) => n.paraId === MESA && !n.respondidaEn).sort((a, b) => a.creadaEn.localeCompare(b.creadaEn));
  const revisados = notas.filter((n) => n.estado !== "PENDIENTE" && !aMesa.includes(n)).sort((a, b) => (b.moderadaEn ?? "").localeCompare(a.moderadaEn ?? "")).slice(0, 50);
  const enmiendas = db.enmiendas.filter((x) => x.comiteId === id).sort((a, b) => a.creadaEn.localeCompare(b.creadaEn));

  return (
    <main className="mx-auto flex max-w-[1400px] flex-wrap items-start gap-5 px-6 pb-12 pt-6 max-[600px]:px-4">
      <section aria-labelledby="h-pend" className={`${tarjeta} min-w-0 flex-[3_1_460px]`}>
        <div className="px-5 py-4">
          <h1 id="h-pend" className="m-0 text-[22px] font-extrabold">Mensajes por aprobar</h1>
          <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">{cerrado ? "Los mensajes están cerrados mientras se vota. Los pendientes esperan a que termine." : "Nada llega a la otra persona hasta que la mesa lo apruebe."}</p>
        </div>
        {pendientes.length === 0 && <p className="m-0 border-t border-[#E3EAF1] px-5 py-4 text-[#4C6178]">No hay mensajes pendientes.</p>}
        <ul className="m-0 list-none p-0">
          {pendientes.map((n) => (
            <li key={n.id} className="border-t border-[#E3EAF1] px-5 py-4">
              <MensajePendiente m={{ id: n.id, de: pais(n.deId), para: pais(n.paraId), texto: n.texto, creadaEn: n.creadaEn }} gestiona={gestiona} cerrado={cerrado} />
            </li>
          ))}
        </ul>
      </section>

      <div className="flex min-w-0 flex-[2_1_380px] flex-col gap-5">
        <section aria-labelledby="h-enm" className={tarjeta}>
          <h2 id="h-enm" className="m-0 px-5 py-4 text-[17px] font-extrabold">Enmiendas al anteproyecto</h2>
          {!conEnmiendas ? (
            <p className="m-0 border-t border-[#E3EAF1] px-5 py-4 text-[14px] text-[#4C6178]">{cerrado ? "Cerradas mientras se vota." : "Se abren cuando la sesión pasa a Anteproyectos."}</p>
          ) : (
            <>
              {enmiendas.length === 0 && <p className="m-0 border-t border-[#E3EAF1] px-5 py-4 text-[14px] text-[#4C6178]">Todavía no presentan enmiendas.</p>}
              <ul className="m-0 list-none p-0">{enmiendas.map((x) => <li key={x.id} className="border-t border-[#E3EAF1] px-5 py-4"><TarjetaEnmienda x={x} de={pais(x.deId)} comiteId={id} gestiona={gestiona} /></li>)}</ul>
            </>
          )}
        </section>
        <section aria-labelledby="h-mesa" className={tarjeta}>
          <h2 id="h-mesa" className="m-0 px-5 py-4 text-[17px] font-extrabold">Para la mesa</h2>
          {aMesa.length === 0 && <p className="m-0 border-t border-[#E3EAF1] px-5 py-4 text-[14px] text-[#4C6178]">Nadie le ha escrito a la mesa.</p>}
          <ul className="m-0 list-none p-0">{aMesa.map((n) => <li key={n.id} className="border-t border-[#E3EAF1] px-5 py-4"><ParaMesa n={n} de={pais(n.deId)} gestiona={gestiona} /></li>)}</ul>
        </section>
        {revisados.length > 0 && (
          <section aria-labelledby="h-rec" className={tarjeta}>
            <h2 id="h-rec" className="m-0 px-5 py-4 text-[17px] font-extrabold">Ya revisados</h2>
            <ul className="m-0 list-none p-0">
              {revisados.map((n) => (
                <li key={n.id} className="border-t border-[#E3EAF1] px-5 py-3 text-[14px]">
                  <div className="flex justify-between gap-2"><strong>{pais(n.deId).nombre} a {pais(n.paraId).nombre.replace("La mesa", "la mesa")}</strong><span className="flex-none font-bold" style={{ color: n.estado === "RECHAZADA" ? "#8A3A12" : "#00306F" }}>{n.estado === "RECHAZADA" ? "Rechazado" : n.paraId === MESA ? "Respondido" : "Enviado"}</span></div>
                  <p className="mb-0 mt-0.5 whitespace-pre-wrap text-[#4C6178] [overflow-wrap:anywhere]">{n.texto}</p>
                  <div className="text-[13px] text-[#4C6178]">{fechaCorta(n.moderadaEn ?? n.creadaEn)}{n.motivo ? `. Motivo: ${n.motivo.toLowerCase()}` : ""}</div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

function TarjetaEnmienda({ x, de, comiteId, gestiona }: { x: Enmienda; de: { nombre: string; iso: string | null }; comiteId: string; gestiona: boolean }) {
  const router = useRouter();
  const titulo = accionEnmienda(x);
  async function mostrar() {
    const d = await enviar(`/api/comites/${comiteId}/sala`, { accion: "pantalla", escena: "AVISO", aviso: `Enmienda de ${de.nombre}\n${titulo}${x.texto ? `: ${x.texto}` : ""}` });
    if (d.ok) router.push(`/plataforma/comite/${comiteId}/presentar`);
  }
  const boton = <button type="button" onClick={mostrar} className={btnSec}>Mostrar en sala</button>;
  return (
    <>
      <div className="flex items-center gap-2 text-[14px]"><Bandera iso={de.iso} nombre={de.nombre} ancho={24} alto={18} /><strong>{de.nombre}</strong><span className="ml-auto text-[13px] text-[#4C6178]">{hora(x.creadaEn)}</span></div>
      <div className="mt-1.5 font-bold">{titulo}</div>
      {x.texto && <p className="m-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{x.texto}</p>}
      {x.estado === "PENDIENTE" ? (
        gestiona && <Decidir url={`/api/enmiendas/${x.id}/revisar`} si="ADMITIR" no="DEVOLVER" siTexto="Admitir a votación" noTexto="Devolver" motivos={MOTIVOS_DEVOLUCION} extra={boton} />
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[14px]">
          <span className="font-bold" style={{ color: x.estado === "ADMITIDA" ? "#00306F" : "#8A3A12" }}>{x.estado === "ADMITIDA" ? "Admitida, está en la lista de mociones" : `Devuelta: ${x.motivo?.toLowerCase()}`}</span>
          {gestiona && x.estado === "ADMITIDA" && boton}
        </div>
      )}
    </>
  );
}

function ParaMesa({ n, de, gestiona }: { n: NotaDiplomatica; de: { nombre: string; iso: string | null }; gestiona: boolean }) {
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <div className="flex items-center gap-2 text-[14px]"><Bandera iso={de.iso} nombre={de.nombre} ancho={24} alto={18} /><strong>{de.nombre}</strong><span className="ml-auto text-[13px] text-[#4C6178]">{hora(n.creadaEn)}</span></div>
      <p className="mb-0 mt-1.5 whitespace-pre-wrap [overflow-wrap:anywhere]">{n.texto}</p>
      {gestiona && (
        <form className="mt-2.5 flex gap-2" onSubmit={async (ev) => { ev.preventDefault(); if (!texto.trim()) return; const d = await enviar(`/api/notas/${n.id}/responder`, { texto }); if (!d.ok) setError(d.error ?? "No se pudo enviar."); }}>
          <input value={texto} onChange={(ev) => setTexto(ev.target.value)} maxLength={1000} aria-label={`Respuesta a ${de.nombre}`} placeholder={`Escribe a ${de.nombre}`} className="campo min-w-0 flex-1" />
          <button type="submit" disabled={!texto.trim()} className={btnPri}>Enviar</button>
        </form>
      )}
      {error && <p role="alert" className="mb-0 mt-2 text-[13px] text-[#7A3410]">{error}</p>}
    </>
  );
}
