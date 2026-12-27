"use client";

import { useEffect, useState } from "react";
import { MESA } from "@/demo/db";
import { enviar } from "@/components/f2/mesa/Revision";
import { opcion } from "@/components/f2/mesa/tipos";

const TIPOS = [["AGREGAR", "Agregar"], ["MODIFICAR", "Modificar"], ["ELIMINAR", "Eliminar"]] as const;

/** Escribir un mensaje (pasa por la mesa) o, en la etapa de anteproyectos, presentar una enmienda. */
export function Escribir({ destinos, hayNoLeidas, enmiendas, cerrado }: { destinos: { id: string; nombre: string }[]; hayNoLeidas: boolean; enmiendas: boolean; cerrado: boolean }) {
  const [modo, setModo] = useState<"MENSAJE" | "ENMIENDA">("MENSAJE");
  const [para, setPara] = useState("");
  const [tipo, setTipo] = useState<(typeof TIPOS)[number][0]>("MODIFICAR");
  const [clausula, setClausula] = useState("");
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (hayNoLeidas) void fetch("/api/notas/leidas", { method: "POST" });
  }, [hayNoLeidas]);

  if (cerrado) return <p role="status" className="m-0 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-4 font-semibold">Los mensajes están cerrados mientras se vota. Vuelven cuando la mesa cierre la votación.</p>;

  const esEnmienda = enmiendas && modo === "ENMIENDA";
  const listo = esEnmienda ? !!clausula.trim() && (tipo === "ELIMINAR" || !!texto.trim()) : !!para && !!texto.trim();
  return (
    <form
      className="flex flex-col gap-3 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-4"
      onSubmit={async (ev) => {
        ev.preventDefault();
        if (!listo || ocupado) return;
        setOcupado(true);
        const d = esEnmienda ? await enviar("/api/enmiendas", { tipo, clausula, texto }) : await enviar("/api/notas", { paraId: para, texto });
        setOcupado(false);
        if (!d.ok) return setAviso({ ok: false, texto: d.error ?? "No se pudo enviar." });
        setAviso({ ok: true, texto: esEnmienda ? "Enmienda enviada a la mesa." : para === MESA ? "La mesa ya lo recibió." : "Enviado. La mesa lo revisa antes de que llegue." });
        setTexto("");
        setClausula("");
      }}
    >
      {enmiendas && (
        <div role="radiogroup" aria-label="Qué quieres enviar" className="grid grid-cols-2 gap-2">
          {(["MENSAJE", "ENMIENDA"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={modo === k} onClick={() => { setModo(k); setAviso(null); }} className="min-h-[48px] rounded-[4px] font-bold" style={opcion(modo === k)}>{k === "MENSAJE" ? "Mensaje" : "Enmienda"}</button>)}
        </div>
      )}
      {esEnmienda ? (
        <>
          <div role="radiogroup" aria-label="Qué hace la enmienda" className="grid grid-cols-3 gap-2">
            {TIPOS.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={tipo === k} onClick={() => setTipo(k)} className="min-h-[44px] rounded-[4px] text-[14px] font-bold" style={opcion(tipo === k)}>{t}</button>)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="n-clau" className="text-[14px] font-bold">Cláusula</label>
            <input id="n-clau" value={clausula} maxLength={120} onChange={(e) => setClausula(e.target.value)} placeholder="Cláusula 3" className="campo" />
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="n-para" className="text-[14px] font-bold">Para</label>
          <select id="n-para" value={para} onChange={(e) => setPara(e.target.value)} className="campo">
            <option value="">Elige a quién</option>
            <option value={MESA}>La mesa</option>
            {destinos.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
          </select>
        </div>
      )}
      {!(esEnmienda && tipo === "ELIMINAR") && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="n-texto" className="text-[14px] font-bold">{esEnmienda ? "Texto propuesto" : "Mensaje"}</label>
          <textarea id="n-texto" value={texto} maxLength={1000} onChange={(e) => setTexto(e.target.value)} className="campo" />
        </div>
      )}
      {aviso && <p role={aviso.ok ? "status" : "alert"} className={`m-0 text-[14px] ${aviso.ok ? "text-[#00306F]" : "text-[#7A3410]"}`}>{aviso.texto}</p>}
      <button type="submit" disabled={!listo || ocupado} className="min-h-[48px] rounded-[4px] border-0 bg-[#00306F] font-bold text-[#FEFEFE] disabled:bg-[#D5DEE7] disabled:text-[#4C6178]">{esEnmienda ? "Enviar enmienda" : "Enviar mensaje"}</button>
      <p className="m-0 text-[13px] text-[#4C6178]">La mesa lee todo antes de que llegue a otra delegación.</p>
    </form>
  );
}
