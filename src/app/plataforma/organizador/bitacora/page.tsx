"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import Link from "next/link";
import { TablaBitacora } from "@/components/f2/TablaBitacora";


export default function BitacoraGlobal() {
  return <Suspense><Contenido /></Suspense>;
}

function Contenido() {
  const { yo } = useYo();
  const sp = useSearchParams();
  if (!yo) return null;
  const comite = sp.get("comite") ?? undefined;
  const antes = sp.get("antes") ?? undefined;
  const comites = [...leer().comites].sort((a, b) => a.numero - b.numero);
  const sel = comites.find((c) => c.id === comite);
  return (
    <main className="mx-auto flex max-w-[1400px] flex-col gap-5 px-6 pb-12 pt-7">
      <nav aria-label="Filtrar por comité" className="flex flex-wrap gap-1 self-start rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-1">
        <Link href="/plataforma/organizador/bitacora" aria-current={!sel ? "page" : undefined} className="flex min-h-[44px] items-center rounded-[4px] px-3 font-semibold no-underline" style={!sel ? { background: "#042341", color: "#FEFEFE" } : { color: "#042341" }}>Todo</Link>
        {comites.map((c) => (
          <Link key={c.id} href={`/plataforma/organizador/bitacora?comite=${c.id}`} title={c.nombre} aria-current={sel?.id === c.id ? "page" : undefined} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] px-2 font-cinzel text-[14px] font-bold no-underline" style={sel?.id === c.id ? { background: c.color, color: "#E8D8A8" } : { color: "#042341" }}>
            {c.romano}
          </Link>
        ))}
      </nav>
      <TablaBitacora comiteId={sel?.id} antesDe={antes} base={`/plataforma/organizador/bitacora${sel ? `?comite=${sel.id}` : ""}`} conComite={!sel} />
    </main>
  );
}
