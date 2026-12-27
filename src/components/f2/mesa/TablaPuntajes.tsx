"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bandera } from "@/components/f2/Bandera";

type Fila = { id: string; nombre: string; iso: string | null; delegado: string | null; total: number; porCriterio: Record<string, number>; fuera: boolean };

/** Tabla de puntajes editable (0 a máx.). Se guarda al salir de cada casilla. */
export function TablaPuntajes({ comiteId, filas, criterios, max, edita }: { comiteId: string; filas: Fila[]; criterios: readonly string[]; max: number; edita: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  async function guardar(delegacionId: string, criterio: string, texto: string, anterior: number | undefined) {
    const valor = texto.trim() === "" ? null : Number(texto);
    if (valor === (anterior ?? null)) return;
    if (valor !== null && (!Number.isInteger(valor) || valor < 0 || valor > max)) return setError(`Los puntajes van de 0 a ${max}.`);
    const r = await fetch(`/api/comites/${comiteId}/puntajes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ delegacionId, criterio, valor }) });
    const d = await r.json().catch(() => ({}));
    if (!d.ok) setError(d.error ?? "No se pudo guardar.");
    else {
      setError(null);
      router.refresh();
    }
  }
  // Empates comparten puesto (1, 2, 2, 4…)
  const puesto = new Map(filas.map((f) => [f.id, 1 + filas.filter((o) => o.total > f.total).length]));
  return (
    <>
      {error && <p role="alert" className="mx-5 mb-3 mt-0 rounded-[4px] border border-[#E6B999] bg-[#FBE3D6] px-3.5 py-2 text-[14px] text-[#7A3410]">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse">
          <thead>
            <tr className="border-t border-[#D5DEE7] text-left text-[13px] text-[#4C6178]">
              <th scope="col" className="px-5 py-2.5 font-semibold">Delegación</th>
              {criterios.map((c) => <th key={c} scope="col" className="px-2 py-2.5 text-center font-semibold">{c}</th>)}
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">Total</th>
              <th scope="col" className="px-5 py-2.5 text-right font-semibold">Puesto</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.id} className="border-t border-[#E3EAF1]">
                <td className="px-5 py-2"><span className="flex items-center gap-3"><Bandera iso={f.iso} nombre={f.nombre} ancho={28} alto={21} /><span><span className="block font-bold">{f.nombre}</span><span className="text-[13px] text-[#4C6178]">{f.delegado ?? "Sin delegado"}</span>{f.fuera && <span className="block text-[13px] font-bold text-[#8A3A12]">Fuera de premios por amonestación escrita</span>}</span></span></td>
                {criterios.map((c) => (
                  <td key={c} className="px-2 py-2 text-center">
                    {edita ? (
                      <input
                        type="number" inputMode="numeric" min={0} max={max} step={1}
                        defaultValue={f.porCriterio[c] ?? ""}
                        aria-label={`${c} de ${f.nombre}`}
                        onBlur={(e) => guardar(f.id, c, e.target.value, f.porCriterio[c])}
                        className="h-11 w-16 rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] text-center text-[15px] text-[#042341]"
                      />
                    ) : (
                      <span>{f.porCriterio[c] ?? "—"}</span>
                    )}
                  </td>
                ))}
                <td className="px-3 py-2 text-right font-anton text-[22px]">{f.total}</td>
                <td className="px-5 py-2 text-right font-bold text-[#8A6420]">{f.total > 0 ? puesto.get(f.id) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
