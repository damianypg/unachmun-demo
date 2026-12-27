"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { leer } from "@/demo/db";
import { useYo } from "@/demo/hooks";
import { cuentaDe, MOTIVOS_AMONESTACION, VERBALES_POR_ESCRITA } from "@/lib/f2/amonestaciones";
import { puede } from "@/lib/f2/permisos";
import { Bandera } from "@/components/f2/Bandera";
import { Campo, MensajeError } from "@/components/f2/Dialogo";
import { HistorialAmonestaciones } from "@/components/f2/HistorialAmonestaciones";
import { enviar } from "@/components/f2/mesa/Revision";
import { btnPri, opcion, tarjeta } from "@/components/f2/mesa/tipos";

export function Vista({ id }: { id: string }) {
  const { yo } = useYo();
  const inicial = useSearchParams().get("a") ?? "";
  const [quien, setQuien] = useState(inicial);
  const [tipo, setTipo] = useState<"VERBAL" | "ESCRITA">("VERBAL");
  const [motivo, setMotivo] = useState<string>(MOTIVOS_AMONESTACION[0]);
  const [detalle, setDetalle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  if (!yo) return null;

  if (!puede(yo, "amonestacion.ver", { comiteId: id })) {
    return <main className="mx-auto max-w-[1400px] px-6 py-7"><h1 className="m-0 text-[22px] font-extrabold">Amonestaciones</h1><p className="text-[#4C6178]">Solo las ven la mesa, Secretaría General y Dirección Académica.</p></main>;
  }
  const db = leer();
  const corte = db.comites.find((c) => c.id === id)?.tipo === "CORTE";
  const gestiona = puede(yo, "sala.gestionar", { comiteId: id });
  const dels = db.delegaciones.filter((d) => d.comiteId === id).sort((a, b) => a.orden - b.orden).map((d) => ({ ...d, persona: db.usuarios.find((u) => u.id === d.delegadoId)?.nombre ?? null }));
  const historial = db.amonestaciones.filter((a) => a.comiteId === id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn) || Number(b.automatica) - Number(a.automatica));
  const personas = [...new Map(historial.map((a) => [a.usuarioId ?? a.delegacionId, a])).entries()].map(([clave, a]) => ({ a, ...cuentaDe(db.amonestaciones, id, clave) }));
  const del = dels.find((d) => d.id === quien);
  const cuenta = del ? cuentaDe(db.amonestaciones, id, del.delegadoId ?? del.id) : null;
  const escrita = tipo === "ESCRITA";
  const escala = !!cuenta && !escrita && cuenta.verbales === VERBALES_POR_ESCRITA - 1;
  const pideDetalle = escrita || motivo === "Otro";
  const listo = !!del && (!pideDetalle || !!detalle.trim());

  async function registrar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!listo || ocupado) return;
    setOcupado(true);
    const d = (await enviar(`/api/comites/${id}/amonestaciones`, { delegacionId: quien, tipo, motivo, detalle })) as { ok: boolean; error?: string; escala?: boolean };
    setOcupado(false);
    if (!d.ok) return setError(d.error ?? "No se pudo registrar.");
    setError(null);
    setHecho(`Registrada para ${del!.nombre}.${d.escala ? ` Llegó a ${VERBALES_POR_ESCRITA} verbales y se sumó una escrita.` : ""} Se avisó a Secretaría General y al comité académico.`);
    setQuien("");
    setDetalle("");
    setTipo("VERBAL");
  }

  return (
    <main className="mx-auto flex max-w-[1400px] flex-wrap items-start gap-5 px-6 pb-12 pt-6 max-[600px]:px-4">
      {gestiona && (
        <form onSubmit={registrar} className={`${tarjeta} flex min-w-0 flex-[1_1_380px] flex-col gap-4 p-5`}>
          <h1 className="m-0 text-[22px] font-extrabold">Nueva amonestación</h1>
          <Campo etiqueta="A quién" id="am-quien" ayuda={cuenta ? (cuenta.escritas ? "Ya tiene una escrita y está fuera de premios." : `Lleva ${cuenta.verbales} de ${VERBALES_POR_ESCRITA} verbales.`) : undefined}>
            <select id="am-quien" value={quien} onChange={(ev) => { setQuien(ev.target.value); setHecho(null); }} className="campo">
              <option value="">Elige a alguien</option>
              {dels.map((d) => <option key={d.id} value={d.id}>{d.nombre}{d.persona && d.persona !== d.nombre ? `, ${d.persona}` : ""}</option>)}
            </select>
          </Campo>
          <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-2 gap-2">
            {(["VERBAL", "ESCRITA"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={tipo === k} onClick={() => setTipo(k)} className="min-h-[48px] rounded-[4px] font-bold" style={opcion(tipo === k)}>{k === "VERBAL" ? "Verbal" : "Escrita"}</button>)}
          </div>
          <Campo etiqueta="Motivo" id="am-motivo">
            <select id="am-motivo" value={motivo} onChange={(ev) => setMotivo(ev.target.value)} className="campo">
              {MOTIVOS_AMONESTACION.map((x) => <option key={x}>{x}</option>)}
            </select>
          </Campo>
          <Campo etiqueta={`Qué pasó (${pideDetalle ? "obligatorio" : "opcional"})`} id="am-detalle" ayuda="Solo la ven la persona amonestada y la mesa. También se avisa a Secretaría General y al comité académico.">
            <textarea id="am-detalle" value={detalle} maxLength={1000} onChange={(ev) => setDetalle(ev.target.value)} className="campo" />
          </Campo>
          {!!cuenta && !cuenta.escritas && (escala || escrita) && (
            <p className="m-0 rounded-[4px] bg-[#FBE3D6] px-3.5 py-3 text-[14px] font-semibold text-[#7A3410]">
              {escrita ? "Una amonestación escrita deja a la persona fuera de premios." : `Con esta llega a ${VERBALES_POR_ESCRITA} verbales. Se registra una escrita y queda fuera de premios.`}
            </p>
          )}
          <MensajeError texto={error} />
          {hecho && <p role="status" className="m-0 rounded-[4px] bg-[#E1EDF8] px-3.5 py-2.5 text-[14px] text-[#00306F]">{hecho}</p>}
          <button type="submit" disabled={!listo || ocupado} className={`${btnPri} min-h-[52px] text-[16px]`}>Registrar amonestación {escrita ? "escrita" : "verbal"}</button>
        </form>
      )}
      <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-5">
        <section aria-labelledby="h-cuenta" className={tarjeta}>
          <div className="px-5 py-4">
            <h2 id="h-cuenta" className="m-0 text-[17px] font-extrabold">Cómo va cada persona</h2>
            <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">{VERBALES_POR_ESCRITA} verbales equivalen a una escrita. Una escrita deja fuera de premios.</p>
          </div>
          {personas.length === 0 && <p className="m-0 border-t border-[#E3EAF1] px-5 py-4 text-[#4C6178]">Nadie tiene amonestaciones.</p>}
          <ul className="m-0 list-none p-0">
            {personas.map(({ a, verbales, escritas }) => (
              <li key={a.id} className="flex items-center gap-3 border-t border-[#E3EAF1] px-5 py-3">
                <Bandera iso={a.codigoIso} nombre={a.pais} ancho={32} alto={24} />
                <div className="flex-1"><div className="font-bold">{a.pais}</div>{!corte && <div className="text-[13px] text-[#4C6178]">{a.persona}</div>}</div>
                <div className="text-right font-bold" style={{ color: escritas ? "#8A3A12" : "#042341" }}>
                  {escritas ? "Fuera de premios" : `${verbales} de ${VERBALES_POR_ESCRITA} verbales`}
                  {escritas > 0 && <div className="text-[13px] font-normal">{escritas} {escritas === 1 ? "escrita" : "escritas"}</div>}
                </div>
              </li>
            ))}
          </ul>
        </section>
        {historial.length > 0 && (
          <section aria-labelledby="h-hist" className={tarjeta}>
            <h2 id="h-hist" className="m-0 px-5 py-4 text-[17px] font-extrabold">Historial</h2>
            <HistorialAmonestaciones lista={historial} />
          </section>
        )}
      </div>
    </main>
  );
}
