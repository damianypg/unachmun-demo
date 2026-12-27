"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

const base = "min-h-[44px] flex items-center gap-1.5 px-3.5 no-underline";
const activo = "font-bold text-[#042341] shadow-[inset_0_-3px_0_#C9A064]";
const inactivo = "text-[#4C6178]";

/** Navegación de la mesa (sesión, mensajes, amonestaciones, delegaciones, documentos, puntajes y bitácora). */
export function NavMesa({ comiteId, documentos, mensajes }: { comiteId: string; documentos: number; mensajes: number }) {
  const seg = useSelectedLayoutSegment();
  const items: [string | null, string, React.ReactNode?][] = [
    [null, "Sesión"],
    ["notas", "Mensajes", mensajes > 0 ? <span className="rounded-[3px] bg-[#C9A064] px-1.5 text-[12px] font-bold text-[#042341]">{mensajes}</span> : null],
    ["amonestaciones", "Amonestaciones"],
    ["delegaciones", "Delegaciones"],
    ["documentos", "Documentos", documentos > 0 ? <span className="rounded-[3px] bg-[#D5DEE7] px-1.5 text-[12px] font-bold text-[#042341]">{documentos}</span> : null],
    ["puntajes", "Puntajes"],
    ["bitacora", "Bitácora"],
  ];
  return (
    <nav aria-label="Secciones" className="-mx-3.5 flex basis-full flex-wrap gap-0.5">
      {items.map(([s, texto, extra]) => {
        const actual = seg === s;
        return (
          <Link
            key={texto}
            href={`/plataforma/comite/${comiteId}${s ? `/${s}` : ""}`}
            aria-current={actual ? "page" : undefined}
            className={`${base} ${actual ? activo : inactivo}`}
            style={{ color: actual ? "#042341" : "#4C6178" }}
          >
            {texto}
            {extra}
          </Link>
        );
      })}
    </nav>
  );
}
