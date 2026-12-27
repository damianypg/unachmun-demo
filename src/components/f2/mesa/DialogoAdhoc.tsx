"use client";

import { useState } from "react";
import type { EstadoSala } from "@/lib/f2/sala";
import { PAISES, plano } from "@/lib/f2/paises";
import { Bandera } from "@/components/f2/Bandera";
import { BotonPrimario, BotonSecundario, Campo, Dialogo } from "@/components/f2/Dialogo";
import { opcion, type Accion } from "./tipos";

/** Sumar un adhoc: con un país que no está en el comité (sin voto) o en el puesto de quien no vino (con voto). */
export function DialogoAdhoc({ e, accion, alCerrar }: { e: EstadoSala; accion: Accion; alCerrar: () => void }) {
  const adhocs = e.mesa?.adhocs ?? [];
  const faltan = e.delegaciones.filter((d) => d.estado === "A" && !d.adhoc && !d.reemplaza);
  const corte = e.comite.esCorte;
  const [tipo, setTipo] = useState<"INTERVENIR" | "REEMPLAZAR">(corte ? "REEMPLAZAR" : "INTERVENIR");
  const [usuarioId, setUsuarioId] = useState(adhocs[0]?.id ?? "");
  const [buscar, setBuscar] = useState("");
  const [pais, setPais] = useState<{ iso: string; nombre: string } | null>(null);
  const [puesto, setPuesto] = useState("");

  const ocupados = new Set(e.delegaciones.map((d) => d.iso));
  const libres = PAISES.filter((p) => !ocupados.has(p.iso));
  const hallados = buscar.trim() ? libres.filter((p) => plano(p.nombre).includes(plano(buscar.trim()))).slice(0, 8) : libres.filter((p) => ["br", "ec", "eg", "in", "za", "tr", "mx", "jp", "de", "no"].includes(p.iso)).slice(0, 8);
  const listo = !!usuarioId && (tipo === "INTERVENIR" ? !!pais : !!puesto);
  const nombreAdhoc = adhocs.find((a) => a.id === usuarioId)?.nombre;

  return (
    <Dialogo titulo="Agregar un adhoc" alCerrar={alCerrar} ancho={560}>
      {adhocs.length === 0 ? (
        <p className="m-0">No quedan adhocs libres. Retira a uno de un comité para poder asignarlo aquí.</p>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={async (ev) => {
            ev.preventDefault();
            const ok = await accion(tipo === "INTERVENIR" ? { accion: "adhoc.intervenir", usuarioId, nombre: pais!.nombre, iso: pais!.iso } : { accion: "adhoc.reemplazar", usuarioId, delegacionId: puesto });
            alCerrar();
            return ok;
          }}
        >
          <Campo etiqueta="Persona" id="ad-persona">
            <select id="ad-persona" value={usuarioId} onChange={(ev) => setUsuarioId(ev.target.value)} className="campo">
              {adhocs.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </Campo>
          {!corte && (
            <div role="radiogroup" aria-label="Qué hará" className="grid gap-2.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))" }}>
              {([["INTERVENIR", "Solo intervenir", "Con un país que no está en el comité. No cuenta ni vota."], ["REEMPLAZAR", "Reemplazar a alguien", "Ocupa el lugar de quien no vino. Cuenta y vota igual."]] as const).map(([k, t, sub]) => (
                <button key={k} type="button" role="radio" aria-checked={tipo === k} onClick={() => setTipo(k)} className="rounded-[4px] px-3.5 py-3 text-left" style={opcion(tipo === k)}>
                  <span className="block font-bold">{t}</span>
                  <span className="text-[13px] text-[#4C6178]">{sub}</span>
                </button>
              ))}
            </div>
          )}
          {tipo === "INTERVENIR" ? (
            <>
              <Campo etiqueta="País" id="ad-pais" ayuda="Solo aparecen los que no están en este comité.">
                <input id="ad-pais" value={buscar} onChange={(ev) => { setBuscar(ev.target.value); setPais(null); }} placeholder="Busca un país" autoComplete="off" className="campo" />
              </Campo>
              <div role="radiogroup" aria-label="Países" className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))" }}>
                {hallados.map((p) => (
                  <button key={p.iso} type="button" role="radio" aria-checked={pais?.iso === p.iso} onClick={() => setPais(p)} className="flex min-h-[44px] items-center gap-2.5 rounded-[4px] px-3 text-left text-[14px] font-semibold" style={opcion(pais?.iso === p.iso)}>
                    <Bandera iso={p.iso} nombre={p.nombre} ancho={28} alto={21} />
                    {p.nombre}
                  </button>
                ))}
                {hallados.length === 0 && <p className="m-0 text-[14px] text-[#4C6178]">Ningún país libre coincide.</p>}
              </div>
            </>
          ) : (
            <Campo etiqueta="A quién reemplaza" id="ad-puesto" ayuda="Aparecen las personas ausentes o que aún no llamas en la lista.">
              <select id="ad-puesto" value={puesto} onChange={(ev) => setPuesto(ev.target.value)} className="campo">
                <option value="">{faltan.length ? "Elige a alguien" : "Nadie está ausente"}</option>
                {faltan.map((d) => <option key={d.id} value={d.id}>{d.nombre}{d.delegado ? `, ${d.delegado}` : ""}</option>)}
              </select>
            </Campo>
          )}
          <div className="flex flex-wrap gap-2">
            <BotonPrimario type="submit" disabled={!listo}>{listo ? `Asignar a ${nombreAdhoc}` : "Asignar"}</BotonPrimario>
            <BotonSecundario type="button" onClick={alCerrar}>Cancelar</BotonSecundario>
          </div>
        </form>
      )}
    </Dialogo>
  );
}
