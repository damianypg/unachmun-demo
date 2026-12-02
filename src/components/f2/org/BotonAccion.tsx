"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Botón que hace un POST y muestra el resultado en una línea (recordar, reenviar, desactivar…). */
export function BotonAccion({ url, cuerpo = {}, texto, exito, className, confirmar }: { url: string; cuerpo?: unknown; texto: string; /** Texto al terminar; {campo} se reemplaza con la respuesta (p. ej. "Enviado a {enviados}"). */
  exito: string; className?: string; confirmar?: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<{ ok: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={ocupado}
        onClick={async () => {
          if (confirmar && !window.confirm(confirmar)) return;
          setOcupado(true);
          const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) }).catch(() => null);
          const d = r ? await r.json().catch(() => ({})) : { error: "Sin conexión." };
          setEstado(d.ok ? { ok: true, texto: exito.replace(/\{(\w+)\}/g, (_, k) => String(d[k] ?? "")) } : { ok: false, texto: d.error ?? "No se pudo." });
          setOcupado(false);
          if (d.ok) router.refresh();
        }}
        className={className ?? "min-h-[44px] rounded-[4px] border border-[#00306F] bg-transparent px-3 text-[14px] font-bold text-[#00306F] disabled:opacity-60"}
      >
        {texto}
      </button>
      {estado && <span role={estado.ok ? "status" : "alert"} className={`text-[12px] ${estado.ok ? "text-[#00306F]" : "text-[#7A3410]"}`}>{estado.texto}</span>}
    </span>
  );
}
