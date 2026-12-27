"use client";

import { useState } from "react";
import { hora } from "@/lib/f2/fechas";
import { Bandera } from "@/components/f2/Bandera";
import { btnPri, btnSec } from "./tipos";

export const MOTIVOS_RECHAZO = ["Fuera del tema", "Lenguaje no diplomático", "Contenido personal"];
export const MOTIVOS_DEVOLUCION = ["Redacción poco clara", "Ya hay una enmienda igual", "Fuera del tema"];

type Pais = { nombre: string; iso: string | null };

export async function enviar(url: string, cuerpo: unknown): Promise<{ ok: boolean; error?: string }> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) }).catch(() => null);
  return r ? r.json().catch(() => ({ ok: false, error: "No se pudo guardar." })) : { ok: false, error: "No hay conexión. Inténtalo de nuevo." };
}

/** Aprobar o rechazar con un motivo (mensajes y enmiendas). El motivo solo lo ve quien escribió. */
export function Decidir({ url, si, no, siTexto, noTexto, motivos, extra }: { url: string; si: string; no: string; siTexto: string; noTexto: string; motivos: string[]; extra?: React.ReactNode }) {
  const [rechazando, setRechazando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  async function decidir(cuerpo: unknown) {
    setOcupado(true);
    const d = await enviar(url, cuerpo);
    setOcupado(false);
    setError(d.ok ? null : (d.error ?? "No se pudo guardar."));
  }
  return (
    <div className="mt-2.5">
      {rechazando ? (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-bold">Motivo, lo verá solo quien escribió</span>
          <div className="flex flex-wrap gap-2">
            {motivos.map((m) => <button key={m} type="button" disabled={ocupado} onClick={() => decidir({ decision: no, motivo: m })} className={btnSec}>{m}</button>)}
            <button type="button" onClick={() => setRechazando(false)} className="min-h-[44px] border-0 bg-transparent px-2 text-[14px] font-bold text-[#00306F] underline">Cancelar</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={ocupado} onClick={() => decidir({ decision: si })} className={btnPri}>{siTexto}</button>
          <button type="button" disabled={ocupado} onClick={() => setRechazando(true)} className={btnSec}>{noTexto}</button>
          {extra}
        </div>
      )}
      {error && <p role="alert" className="mb-0 mt-2 text-[13px] text-[#7A3410]">{error}</p>}
    </div>
  );
}

/** Un mensaje entre delegaciones que espera a la mesa. */
export function MensajePendiente({ m, gestiona, cerrado }: { m: { id: string; de: Pais; para: Pais; texto: string; creadaEn: string }; gestiona: boolean; cerrado: boolean }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]">
        <Bandera iso={m.de.iso} nombre={m.de.nombre} ancho={24} alto={18} /><strong>{m.de.nombre}</strong>
        <span className="text-[#4C6178]">para</span>
        <Bandera iso={m.para.iso} nombre={m.para.nombre} ancho={24} alto={18} /><strong>{m.para.nombre}</strong>
        <span className="ml-auto text-[13px] text-[#4C6178]">{hora(m.creadaEn)}</span>
      </div>
      <p className="mb-0 mt-1.5 whitespace-pre-wrap [overflow-wrap:anywhere]">{m.texto}</p>
      {gestiona && !cerrado && <Decidir url={`/api/notas/${m.id}/moderar`} si="ENTREGAR" no="RECHAZAR" siTexto="Aprobar y enviar" noTexto="Rechazar" motivos={MOTIVOS_RECHAZO} />}
    </div>
  );
}
