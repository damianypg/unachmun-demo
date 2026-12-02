"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Escribir una nota (va a la mesa para su moderación) y marcar las recibidas como leídas al abrir. */
export function NuevaNota({ destinos, hayNoLeidas }: { destinos: { id: string; nombre: string }[]; hayNoLeidas: boolean }) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [largo, setLargo] = useState(0);
  useEffect(() => {
    if (hayNoLeidas) void fetch("/api/notas/leidas", { method: "POST" });
  }, [hayNoLeidas]);
  return (
    <form
      className="flex flex-col gap-3 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-4"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const form = ev.currentTarget;
        const fd = new FormData(form);
        const r = await fetch("/api/notas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paraId: fd.get("para"), texto: fd.get("texto") }) });
        const d = await r.json().catch(() => ({}));
        if (d.ok) {
          form.reset();
          setLargo(0);
          setMensaje({ ok: true, texto: "Enviada. La mesa la revisa antes de entregarla." });
          router.refresh();
        } else setMensaje({ ok: false, texto: d.error ?? "No se pudo enviar." });
      }}
    >
      <h2 className="m-0 text-[17px] font-extrabold">Escribir una nota</h2>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="n-para" className="text-[14px] font-bold">Para</label>
        <select id="n-para" name="para" required className="campo">
          {destinos.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="n-texto" className="text-[14px] font-bold">Mensaje</label>
        <textarea id="n-texto" name="texto" required maxLength={1000} onChange={(e) => setLargo(e.target.value.length)} className="campo" aria-describedby="n-cuenta" />
        <span id="n-cuenta" className="text-right text-[13px] text-[#4C6178]">{largo} de 1000</span>
      </div>
      {mensaje && <p role={mensaje.ok ? "status" : "alert"} className={`m-0 text-[14px] ${mensaje.ok ? "text-[#00306F]" : "text-[#7A3410]"}`}>{mensaje.texto}</p>}
      <button type="submit" className="min-h-[48px] rounded-[4px] border-0 bg-[#00306F] font-bold text-[#FEFEFE]">Enviar a la mesa</button>
    </form>
  );
}
