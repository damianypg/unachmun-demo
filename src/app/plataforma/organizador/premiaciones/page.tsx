"use client";

import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import Link from "next/link";
import { CRITERIOS, MAX_PUNTAJE, ranking } from "@/lib/f2/puntajes";
import { puede } from "@/lib/f2/permisos";
import { Bandera } from "@/components/f2/Bandera";


export default function Premiaciones() {
  const { yo } = useYo();
  if (!yo) return null;
  const comites = [...leer().comites].sort((a, b) => a.numero - b.numero);
  const todo = ranking();
  const veFaltas = puede(yo, "amonestacion.ver");
  const max = CRITERIOS.length * MAX_PUNTAJE;
  return (
    <main className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-12 pt-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-[30px] font-extrabold">Premiaciones</h1>
          <p className="mb-0 mt-1 text-[#4C6178]">Suma de los puntajes que registran las mesas (máximo {max} por delegación). La Dirección Académica también puede editarlos.</p>
        </div>
        <a href="/api/org/exportar/puntajes" className="flex min-h-[44px] items-center rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] px-4 font-semibold no-underline" style={{ color: "#042341" }}>Exportar a Excel</a>
      </div>
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(400px, 100%), 1fr))" }}>
        {comites.map((c) => {
          const filas = todo.filter((d) => d.comite.id === c.id && d.total > 0 && !d.fuera).slice(0, 5);
          const fuera = todo.filter((d) => d.comite.id === c.id && d.fuera);
          return (
            <section key={c.id} aria-labelledby={`h-${c.id}`} className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
              <div className="flex items-center gap-3 px-[18px] py-3.5">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-[4px] font-cinzel text-[13px] font-bold text-[#E8D8A8]" style={{ background: c.color }}>{c.romano}</span>
                <h2 id={`h-${c.id}`} className="m-0 flex-1 text-[17px] font-extrabold">{c.nombre}</h2>
                <Link href={`/plataforma/comite/${c.id}/puntajes`} className="inline-flex min-h-[44px] items-center text-[14px] font-bold">Detalle</Link>
              </div>
              {filas.length === 0 && <p className="m-0 border-t border-[#E3EAF1] px-[18px] py-3 text-[14px] text-[#4C6178]">Sin puntajes todavía.</p>}
              <ol className="m-0 list-none p-0">
                {filas.map((d, i) => (
                  <li key={d.id} className="flex items-center gap-3 border-t border-[#E3EAF1] px-[18px] py-2.5">
                    <span className="w-5 font-anton text-[20px] text-[#8A6420]">{i + 1}</span>
                    <Bandera iso={d.iso} nombre={d.nombre} ancho={28} alto={21} />
                    <span className="flex-1"><span className="font-semibold">{d.nombre}</span><span className="block text-[13px] text-[#4C6178]">{d.delegado ?? "Sin delegado"}</span></span>
                    <span className="font-anton text-[24px]">{d.total}</span>
                  </li>
                ))}
              </ol>
              {veFaltas && fuera.length > 0 && <p className="m-0 border-t border-[#E3EAF1] px-[18px] py-3 text-[14px] text-[#8A3A12]">Fuera de premios por amonestación escrita: {fuera.map((d) => d.nombre).join(", ")}</p>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
