"use client";

import { useYo } from "@/demo/hooks";
import { puede } from "@/lib/f2/permisos";
import { CRITERIOS, MAX_PUNTAJE, ranking } from "@/lib/f2/puntajes";
import { TablaPuntajes } from "@/components/f2/mesa/TablaPuntajes";


export function Vista({ id }: { id: string }) {
  const { yo } = useYo();
  if (!yo) return null;
  const filas = ranking(id).sort((a, b) => a.orden - b.orden);
  const veFaltas = puede(yo, "amonestacion.ver", { comiteId: id });
  const edita = puede(yo, "puntaje.editar", { comiteId: id });
  return (
    <main className="mx-auto max-w-[1400px] px-6 pb-12 pt-7">
      <section aria-labelledby="h-puntajes" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <h1 id="h-puntajes" className="m-0 text-[20px] font-extrabold">Puntajes</h1>
            <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">De 0 a {MAX_PUNTAJE} por criterio. Se guarda al salir de cada casilla y queda en la bitácora.{edita ? "" : " Solo lectura."}</p>
          </div>
          <a href={`/api/org/exportar/puntajes?comite=${id}`} className="flex min-h-[44px] items-center rounded-[4px] border border-[#B8C7D6] px-3.5 font-semibold no-underline" style={{ color: "#042341" }}>Exportar</a>
        </div>
        <TablaPuntajes comiteId={id} filas={filas.map((f) => ({ id: f.id, nombre: f.nombre, iso: f.iso, delegado: f.delegado, total: f.total, porCriterio: f.porCriterio, fuera: veFaltas && f.fuera }))} criterios={CRITERIOS} max={MAX_PUNTAJE} edita={edita} />
      </section>
    </main>
  );
}
