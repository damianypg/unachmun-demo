"use client";

import Link from "next/link";
import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import { puede } from "@/lib/f2/permisos";
import { VERBALES_POR_ESCRITA } from "@/lib/f2/amonestaciones";
import { HistorialAmonestaciones } from "@/components/f2/HistorialAmonestaciones";
import { Insignia } from "@/components/f2/Insignia";
import { tarjeta } from "@/components/f2/mesa/tipos";

/** Aviso a Secretaría General y Dirección Académica de lo que registra cada mesa (solo lectura). */
export default function AmonestacionesOrg() {
  const { yo } = useYo();
  if (!yo) return null;
  if (!puede(yo, "amonestacion.ver")) return <main className="mx-auto max-w-[1400px] px-6 py-7">Solo las ven Secretaría General y Dirección Académica.</main>;
  const db = leer();
  const comites = [...db.comites]
    .sort((a, b) => a.numero - b.numero)
    .map((c) => ({ ...c, lista: db.amonestaciones.filter((a) => a.comiteId === c.id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)) }))
    .filter((c) => c.lista.length > 0);
  return (
    <main className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-12 pt-7">
      <div>
        <h1 className="m-0 text-[30px] font-extrabold">Amonestaciones</h1>
        <p className="mb-0 mt-1 text-[#4C6178]">Las registra cada mesa. {VERBALES_POR_ESCRITA} verbales equivalen a una escrita, y una escrita deja fuera de premios.</p>
      </div>
      {comites.length === 0 && <p className="m-0 text-[#4C6178]">Ningún comité ha registrado amonestaciones.</p>}
      <div className="grid items-start gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(420px, 100%), 1fr))" }}>
        {comites.map((c) => (
          <section key={c.id} aria-labelledby={`h-${c.id}`} className={tarjeta}>
            <div className="flex items-center gap-3 px-5 py-3.5">
              <Insignia romano={c.romano} color={c.color} tam={36} />
              <h2 id={`h-${c.id}`} className="m-0 flex-1 text-[17px] font-extrabold">{c.nombre}</h2>
              <Link href={`/plataforma/comite/${c.id}/amonestaciones`} className="inline-flex min-h-[44px] items-center text-[14px] font-bold">Detalle</Link>
            </div>
            <HistorialAmonestaciones lista={c.lista} />
          </section>
        ))}
      </div>
    </main>
  );
}
