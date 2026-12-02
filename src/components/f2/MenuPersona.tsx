"use client";

import { conBase, elegirCuenta } from "@/demo/sesion";

import { useState } from "react";

/** Avatar con nombre y cargo; al tocarlo muestra «Cerrar sesión» (cierra la sesión en el servidor). */
export function MenuPersona({ iniciales, nombre, cargo, fondo = "#00306F", texto = "#FEFEFE" }: { iniciales: string; nombre: string; cargo: string; fondo?: string; texto?: string }) {
  const [abierto, setAbierto] = useState(false);
  async function salir() {
    elegirCuenta(null);
    window.location.assign(conBase("/"));
  }
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={abierto}
        aria-haspopup="true"
        onClick={() => setAbierto(!abierto)}
        className="flex min-h-[44px] items-center gap-2.5 rounded-[4px] border-0 bg-transparent p-0 text-left text-[#042341]"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full text-[14px] font-bold" style={{ background: fondo, color: texto }}>
          {iniciales}
        </span>
        <span className="text-[13px] leading-[1.3]">
          <span className="block font-bold">{nombre}</span>
          <span className="block text-[#4C6178]">{cargo}</span>
        </span>
      </button>
      {abierto && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-40 min-w-[180px] rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-1 shadow-[0_10px_24px_rgba(4,35,65,.16)]">
          <button type="button" onClick={salir} className="flex min-h-[44px] w-full items-center rounded-[4px] border-0 bg-transparent px-3 text-left font-semibold text-[#042341] hover:bg-[#EEF2F6]">
            Cambiar de rol
          </button>
        </div>
      )}
    </div>
  );
}
