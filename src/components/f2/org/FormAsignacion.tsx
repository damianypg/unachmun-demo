"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

async function post(url: string, cuerpo: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) }).catch(() => null);
  return r ? r.json().catch(() => ({ ok: false })) : { ok: false, error: "Sin conexión." };
}

/** Selector de delegado para una delegación (cambia al instante). */
export function SelectorDelegado({ delegacionId, actual, opciones, etiqueta }: { delegacionId: string; actual: string | null; opciones: { id: string; nombre: string; detalle: string }[]; etiqueta: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex flex-col gap-1">
      <select
        aria-label={etiqueta}
        defaultValue={actual ?? ""}
        onChange={async (e) => {
          const d = await post("/api/org/asignar", { delegacionId, usuarioId: e.target.value || null });
          if (!d.ok) setError(d.error ?? "No se pudo asignar.");
          else {
            setError(null);
            router.refresh();
          }
        }}
        className="min-h-[44px] max-w-[260px] rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] px-2 text-[14px] text-[#042341]"
      >
        <option value="">Sin delegado</option>
        {opciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}{o.detalle ? ` (${o.detalle})` : ""}</option>)}
      </select>
      {error && <span role="alert" className="text-[12px] text-[#7A3410]">{error}</span>}
    </span>
  );
}

/** Código de bandera editable (ISO 3166-1 alfa-2). */
export function EditarIso({ delegacionId, iso, nombre }: { delegacionId: string; iso: string | null; nombre: string }) {
  const router = useRouter();
  return (
    <input
      aria-label={`Código de bandera de ${nombre}`}
      defaultValue={iso ?? ""}
      maxLength={2}
      pattern="[a-zA-Z]{0,2}"
      placeholder="—"
      onBlur={async (e) => {
        const v = e.target.value.trim().toLowerCase();
        if (v === (iso ?? "")) return;
        const d = await post(`/api/org/delegaciones/${delegacionId}`, { codigoIso: v || null });
        if (d.ok) router.refresh();
        else e.target.value = iso ?? "";
      }}
      className="min-h-[44px] w-14 rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] text-center text-[14px] uppercase text-[#042341]"
    />
  );
}

export function NuevaDelegacion({ comiteId }: { comiteId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-wrap items-end gap-2.5 border-t border-[#D5DEE7] px-5 py-4"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const form = ev.currentTarget;
        const fd = new FormData(form);
        const d = await post(`/api/org/comites/${comiteId}/delegaciones`, { nombre: fd.get("nombre"), codigoIso: String(fd.get("iso") || "") || null });
        if (d.ok) {
          form.reset();
          setError(null);
          router.refresh();
        } else setError(d.campos?.[0]?.error ?? d.error ?? "No se pudo agregar.");
      }}
    >
      <div className="flex flex-[1_1_220px] flex-col gap-1.5">
        <label htmlFor="nd-nombre" className="text-[14px] font-bold">País o cargo</label>
        <input id="nd-nombre" name="nombre" required minLength={2} maxLength={120} className="campo" />
      </div>
      <div className="flex w-[120px] flex-col gap-1.5">
        <label htmlFor="nd-iso" className="text-[14px] font-bold">Bandera</label>
        <input id="nd-iso" name="iso" maxLength={2} placeholder="pa" className="campo" aria-describedby="nd-ayuda" />
      </div>
      <button type="submit" className="min-h-[48px] rounded-[4px] border-0 bg-[#00306F] px-4 font-bold text-[#FEFEFE]">Agregar</button>
      <p id="nd-ayuda" className="m-0 basis-full text-[13px] text-[#4C6178]">Código de 2 letras del país (pa, fr, gb). Déjalo vacío para jueces o cargos de crisis: se mostrarán sus iniciales.</p>
      {error && <p role="alert" className="m-0 basis-full text-[14px] text-[#7A3410]">{error}</p>}
    </form>
  );
}
