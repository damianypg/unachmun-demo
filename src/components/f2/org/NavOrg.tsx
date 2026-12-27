"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

const ITEMS: [string | null, string][] = [
  [null, "Comités"],
  ["personas", "Personas"],
  ["asignacion", "Asignación de países"],
  ["premiaciones", "Premiaciones"],
  ["amonestaciones", "Amonestaciones"],
  ["bitacora", "Bitácora"],
];

export function NavOrg({ amonestaciones }: { amonestaciones: boolean }) {
  const seg = useSelectedLayoutSegment();
  return (
    <nav aria-label="Secciones" className="flex flex-wrap gap-0.5">
      {ITEMS.filter(([s]) => s !== "amonestaciones" || amonestaciones).map(([s, texto]) => {
        const on = seg === s;
        return (
          <Link
            key={texto}
            href={`/plataforma/organizador${s ? `/${s}` : ""}`}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-[44px] items-center px-3.5 no-underline ${on ? "font-bold shadow-[inset_0_-3px_0_#C9A064]" : ""}`}
            style={{ color: on ? "#042341" : "#4C6178" }}
          >
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}
