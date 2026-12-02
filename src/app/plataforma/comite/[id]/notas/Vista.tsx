"use client";

import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import { puede } from "@/lib/f2/permisos";
import { fechaCorta } from "@/lib/f2/fechas";
import { Bandera } from "@/components/f2/Bandera";
import { BotonAccion } from "@/components/f2/org/BotonAccion";
import { Refresco } from "@/components/f2/Refresco";


const ESTADO = { PENDIENTE: "Por revisar", ENTREGADA: "Entregada", RECHAZADA: "No entregada" } as const;

export function Vista({ id }: { id: string }) {
  const { yo } = useYo();
  if (!yo) return null;
  const db = leer();
  const modera = puede(yo, "nota.moderar", { comiteId: id });
  const dels = new Map(db.delegaciones.filter((d) => d.comiteId === id).map((d) => [d.id, d]));
  const pendientes = db.notas.filter((n) => n.comiteId === id && n.estado === "PENDIENTE").sort((a, b) => a.creadaEn.localeCompare(b.creadaEn));
  const recientes = db.notas.filter((n) => n.comiteId === id && n.estado !== "PENDIENTE").sort((a, b) => (b.moderadaEn ?? "").localeCompare(a.moderadaEn ?? "")).slice(0, 50);
  const Quien = ({ de, para }: { de: string; para: string }) => {
    const a = dels.get(de), b = dels.get(para);
    return (
      <span className="flex flex-wrap items-center gap-1.5 font-semibold">
        <Bandera iso={a?.codigoIso} nombre={a?.nombre ?? "?"} ancho={24} alto={18} />{a?.nombre}
        <span aria-hidden="true" className="text-[#4C6178]">→</span><span className="sr-only">para</span>
        <Bandera iso={b?.codigoIso} nombre={b?.nombre ?? "?"} ancho={24} alto={18} />{b?.nombre}
      </span>
    );
  };
  return (
    <main className="mx-auto flex max-w-[1000px] flex-col gap-6 px-6 pb-12 pt-7">
      <section aria-labelledby="h-pend" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
        <div className="px-5 py-4">
          <h1 id="h-pend" className="m-0 text-[20px] font-extrabold">Notas por revisar</h1>
          <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">Las delegaciones las ven solo cuando la mesa las entrega.</p>
        </div>
        {pendientes.length === 0 && <p className="m-0 border-t border-[#E3EAF1] px-5 py-4 text-[#4C6178]">No hay notas pendientes.</p>}
        <ul className="m-0 list-none p-0">
          {pendientes.map((n) => (
            <li key={n.id} className="flex flex-wrap items-start gap-3 border-t border-[#E3EAF1] px-5 py-3.5">
              <div className="min-w-[240px] flex-1">
                <div className="flex justify-between gap-2"><Quien de={n.deId} para={n.paraId} /><span className="text-[13px] text-[#4C6178]">{fechaCorta(n.creadaEn)}</span></div>
                <p className="mb-0 mt-1 whitespace-pre-wrap">{n.texto}</p>
              </div>
              {modera && (
                <span className="flex gap-2">
                  <BotonAccion url={`/api/notas/${n.id}/moderar`} cuerpo={{ decision: "ENTREGAR" }} texto="Entregar" exito="Entregada" className="min-h-[44px] rounded-[4px] border-0 bg-[#00306F] px-3 text-[14px] font-bold text-[#FEFEFE]" />
                  <BotonAccion url={`/api/notas/${n.id}/moderar`} cuerpo={{ decision: "RECHAZAR" }} texto="No entregar" exito="Descartada" className="min-h-[44px] rounded-[4px] border border-[#B8C7D6] bg-transparent px-3 text-[14px] font-semibold text-[#042341]" />
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="h-rec" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
        <h2 id="h-rec" className="m-0 px-5 py-4 text-[17px] font-extrabold">Revisadas</h2>
        <ul className="m-0 list-none p-0">
          {recientes.map((n) => (
            <li key={n.id} className="border-t border-[#E3EAF1] px-5 py-3">
              <div className="flex justify-between gap-2"><Quien de={n.deId} para={n.paraId} /><span className="text-[13px]" style={{ color: n.estado === "RECHAZADA" ? "#7A3410" : "#4C6178" }}>{ESTADO[n.estado]}</span></div>
              <p className="mb-0 mt-1 whitespace-pre-wrap text-[14px]">{n.texto}</p>
            </li>
          ))}
        </ul>
      </section>
      <Refresco comiteId={id} />
    </main>
  );
}
