"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Comite = { id: string; romano: string; nombre: string; delegaciones: { id: string; nombre: string; libre: boolean }[] };
const etiqueta = "text-[14px] font-bold";

/** Invitar a una persona: el comité organizador elige rol, comité y delegación. */
export function FormInvitar({ comites, roles }: { comites: Comite[]; roles: { valor: string; texto: string }[] }) {
  const router = useRouter();
  const [rol, setRol] = useState("DELEGADO");
  const [comiteId, setComiteId] = useState(comites[0]?.id ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const comite = comites.find((c) => c.id === comiteId);
  return (
    <form
      className="flex flex-col gap-3.5"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const form = ev.currentTarget;
        const fd = new FormData(form);
        const cuerpo = {
          nombre: fd.get("nombre"), correo: fd.get("correo"), rol,
          area: rol === "ORGANIZADOR" ? fd.get("area") : null,
          comiteId: rol === "PRESIDENCIA" || rol === "VICEPRESIDENCIA" ? comiteId : null,
          delegacionId: rol === "DELEGADO" ? fd.get("delegacion") : null,
        };
        const r = await fetch("/api/org/personas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
        const d = await r.json().catch(() => ({}));
        if (d.ok) {
          form.reset();
          setMsg({ ok: true, texto: d.enviado ? "Cuenta creada. En la demo no se envía ningún correo." : "Cuenta creada, pero el correo falló: reenvíala desde la lista." });
          router.refresh();
        } else setMsg({ ok: false, texto: d.campos?.[0]?.error ?? d.error ?? "No se pudo invitar." });
      }}
    >
      <div className="flex flex-col gap-1.5"><label htmlFor="i-nombre" className={etiqueta}>Nombre completo</label><input id="i-nombre" name="nombre" required minLength={3} maxLength={120} className="campo" /></div>
      <div className="flex flex-col gap-1.5"><label htmlFor="i-correo" className={etiqueta}>Correo</label><input id="i-correo" name="correo" type="email" required className="campo" /></div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="i-rol" className={etiqueta}>Rol</label>
        <select id="i-rol" value={rol} onChange={(e) => setRol(e.target.value)} className="campo">
          {roles.map((r) => <option key={r.valor} value={r.valor}>{r.texto}</option>)}
        </select>
      </div>
      {rol === "ORGANIZADOR" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="i-area" className={etiqueta}>Área</label>
          <select id="i-area" name="area" className="campo">
            <option value="SECRETARIA_GENERAL">Secretaría General</option>
            <option value="ACADEMICO">Dirección Académica</option>
            <option value="LOGISTICA">Dirección Logística</option>
            <option value="COMUNICACION">Dirección de Comunicación</option>
          </select>
        </div>
      )}
      {rol !== "ORGANIZADOR" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="i-comite" className={etiqueta}>Comité</label>
          <select id="i-comite" value={comiteId} onChange={(e) => setComiteId(e.target.value)} className="campo">
            {comites.map((c) => <option key={c.id} value={c.id}>{c.romano}. {c.nombre}</option>)}
          </select>
        </div>
      )}
      {rol === "DELEGADO" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="i-del" className={etiqueta}>Delegación</label>
          <select id="i-del" name="delegacion" required className="campo" key={comiteId}>
            {comite?.delegaciones.filter((d) => d.libre).map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
          {comite && !comite.delegaciones.some((d) => d.libre) && <span className="text-[13px] text-[#7A3410]">Este comité no tiene delegaciones libres. Agrégalas en Asignación de países.</span>}
        </div>
      )}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`m-0 text-[14px] ${msg.ok ? "text-[#00306F]" : "text-[#7A3410]"}`}>{msg.texto}</p>}
      <button type="submit" className="min-h-[48px] rounded-[4px] border-0 bg-[#00306F] font-bold text-[#FEFEFE]">Enviar invitación</button>
    </form>
  );
}

export function FormCsv() {
  const router = useRouter();
  const [res, setRes] = useState<{ fila: number; correo: string; ok: boolean; mensaje: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const r = await fetch("/api/org/personas/csv", { method: "POST", body: new FormData(ev.currentTarget) });
        const d = await r.json().catch(() => ({}));
        if (d.ok) {
          setRes(d.resultados);
          setError(null);
          router.refresh();
        } else setError(d.error ?? "No se pudo procesar el archivo.");
      }}
    >
      <p className="m-0 text-[14px] text-[#4C6178]">Columnas: nombre, correo, rol, comité, país. Rol: delegado, presidencia o vicepresidencia. Comité en número o romano (2 o II).</p>
      <label htmlFor="csv" className={etiqueta}>Archivo CSV</label>
      <input id="csv" name="archivo" type="file" accept=".csv,text/csv" required className="min-h-[44px]" />
      {error && <p role="alert" className="m-0 text-[14px] text-[#7A3410]">{error}</p>}
      <button type="submit" className="min-h-[48px] rounded-[4px] border border-[#00306F] bg-transparent font-bold text-[#00306F]">Cargar e invitar</button>
      {res && (
        <ul className="m-0 list-none rounded-[4px] bg-[#EEF2F6] p-2 text-[13px]" aria-live="polite">
          {res.map((x) => <li key={x.fila} className={x.ok ? "text-[#00306F]" : "text-[#7A3410]"}>Fila {x.fila} ({x.correo}): {x.mensaje}</li>)}
        </ul>
      )}
    </form>
  );
}
