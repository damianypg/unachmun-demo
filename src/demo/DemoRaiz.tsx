"use client";

import Link from "next/link";
import { instalarApi } from "./api";
import { reiniciar } from "./db";

// Se instala al cargar el módulo, antes de que cualquier pantalla haga su primer fetch("/api/…").
instalarApi();

/** Franja fija de la demo: aviso de datos ficticios, cambiar de rol y reiniciar los datos. */
export function DemoRaiz() {
  return (
    <div role="note" className="relative z-50 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-[#C9A064] px-4 py-1.5 text-center text-[14px] font-semibold text-[#042341]" style={{ fontFamily: "var(--ff-opensans), system-ui, sans-serif" }}>
      <span>Demo con datos ficticios, no guarda información real</span>
      <span className="flex gap-3">
        <Link href="/" className="inline-flex min-h-[32px] items-center font-bold text-[#042341] underline">Cambiar de rol</Link>
        <button
          type="button"
          onClick={() => {
            if (confirm("¿Volver a los datos de ejemplo iniciales? Se pierde lo que hiciste en la demo.")) reiniciar();
          }}
          className="min-h-[32px] border-0 bg-transparent p-0 text-[14px] font-bold text-[#042341] underline"
        >
          Reiniciar datos
        </button>
      </span>
    </div>
  );
}
