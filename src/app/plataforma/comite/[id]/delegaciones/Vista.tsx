"use client";

import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import { Bandera } from "@/components/f2/Bandera";
import { Refresco } from "@/components/f2/Refresco";


const CELDA = {
  PV: { background: "#042341", color: "#FEFEFE", border: "1px solid #042341" },
  P: { background: "#FBFCFD", color: "#042341", border: "2px solid #042341" },
  A: { background: "#E3EAF1", color: "#4C6178", border: "1px dashed #9FB2C6" },
} as const;

export function Vista({ id }: { id: string }) {
  const { yo } = useYo();
  if (!yo) return null;
  const db = leer();
  const sesiones = db.sesiones.filter((s) => s.comiteId === id).sort((a, b) => a.numero - b.numero).map((s) => ({ ...s, asistencias: db.asistencias.filter((a) => a.sesionId === s.id) }));
  const dels = db.delegaciones.filter((d) => d.comiteId === id).sort((a, b) => a.orden - b.orden).map((d) => ({ ...d, delegado: db.usuarios.find((u) => u.id === d.delegadoId) ?? null }));
  return (
    <main className="mx-auto max-w-[1400px] px-6 pb-12 pt-7">
      <section aria-labelledby="h-del" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <h1 id="h-del" className="m-0 text-[20px] font-extrabold">Delegaciones</h1>
            <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">Asistencia por sesión: P presente, PV presente y votando, A ausente.</p>
          </div>
          <a href={`/api/org/exportar/asistencia?comite=${id}`} className="flex min-h-[44px] items-center rounded-[4px] border border-[#B8C7D6] px-3.5 font-semibold no-underline" style={{ color: "#042341" }}>Exportar asistencia</a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-t border-[#D5DEE7] text-left text-[13px] text-[#4C6178]">
                <th scope="col" className="px-5 py-2.5 font-semibold">Delegación</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Cuenta</th>
                {sesiones.map((s) => <th key={s.id} scope="col" className="px-1.5 py-2.5 text-center font-semibold">S{s.numero}</th>)}
              </tr>
            </thead>
            <tbody>
              {dels.map((d) => (
                <tr key={d.id} className="border-t border-[#E3EAF1]">
                  <td className="px-5 py-2.5">
                    <span className="flex items-center gap-3">
                      <Bandera iso={d.codigoIso} nombre={d.nombre} ancho={36} alto={27} />
                      <span><span className="block font-bold">{d.nombre}</span><span className="text-[13px] text-[#4C6178]">{d.delegado?.nombre ?? "Sin delegado"}</span></span>
                    </span>
                  </td>
                  <td className="p-2.5 text-[14px]" style={{ color: d.delegado?.activada ? "#00306F" : "#7A3410" }}>{d.delegado ? (d.delegado.activada ? "Activa" : "Sin activar") : "—"}</td>
                  {sesiones.map((s) => {
                    const e = (s.asistencias.find((a) => a.delegacionId === d.id)?.estado ?? "A") as keyof typeof CELDA;
                    return (
                      <td key={s.id} className="px-1.5 py-2.5 text-center">
                        <span className="inline-flex h-8 min-w-[34px] items-center justify-center rounded-[4px] px-1 text-[12px] font-bold box-border" style={CELDA[e]}>{e}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Refresco comiteId={id} />
    </main>
  );
}
