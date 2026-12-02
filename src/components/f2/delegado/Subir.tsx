"use client";

import { useRef, useState } from "react";

/**
 * Subida de un PDF al plazo, con barra de progreso. Versión demo: el archivo NO se envía a ningún lado;
 * se revisan los primeros bytes (%PDF-) y el tamaño, y solo se guarda el nombre en los datos de ejemplo.
 */
export function Subir({ plazoId, maxMb, texto }: { plazoId: string; maxMb: number; texto: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [progreso, setProgreso] = useState<number | null>(null);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  async function elegir(ev: React.ChangeEvent<HTMLInputElement>) {
    const f = ev.target.files?.[0];
    ev.target.value = "";
    if (!f) return;
    if (f.size > maxMb * 1024 * 1024) return setMensaje({ ok: false, texto: `El archivo pesa más de ${maxMb} MB.` });
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") return setMensaje({ ok: false, texto: "Solo se aceptan archivos PDF." });
    setMensaje(null);
    const esPdf = (await f.slice(0, 5).text()) === "%PDF-";
    for (let p = 0; p <= 100; p += 20) {
      setProgreso(p);
      await new Promise((r) => setTimeout(r, 120));
    }
    const r = await fetch(`/api/plazos/${plazoId}/documento`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre: f.name, tamano: f.size, esPdf }),
    }).catch(() => null);
    const d: { ok?: boolean; error?: string; version?: number } = r ? await r.json().catch(() => ({})) : {};
    setProgreso(null);
    setMensaje(d.ok ? { ok: true, texto: `Listo: se guardó la versión ${d.version}. (Demo: el archivo no salió de tu navegador.)` } : { ok: false, texto: d.error ?? "No se pudo subir." });
  }

  return (
    <div className="flex flex-col gap-2">
      <input ref={input} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={elegir} id={`f-${plazoId}`} />
      <button type="button" disabled={progreso !== null} onClick={() => input.current?.click()} className="min-h-[48px] rounded-[4px] border-0 bg-[#C9A064] px-4 text-[15px] font-extrabold text-[#042341] disabled:opacity-70">
        {progreso !== null ? `Subiendo… ${progreso} %` : texto}
      </button>
      {progreso !== null && (
        <div className="h-1.5 overflow-hidden rounded-[3px] bg-[#E3EAF1]" role="progressbar" aria-valuenow={progreso} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de la subida">
          <div className="h-1.5 bg-[#00306F]" style={{ width: `${progreso}%` }} />
        </div>
      )}
      {mensaje && (
        <p role={mensaje.ok ? "status" : "alert"} className={`m-0 rounded-[4px] px-3 py-2 text-[14px] ${mensaje.ok ? "bg-[#E1EDF8] text-[#00306F]" : "border border-[#E6B999] bg-[#FBE3D6] text-[#7A3410]"}`}>
          {mensaje.texto}
        </p>
      )}
    </div>
  );
}
