"use client";

import { conBase, elegirCuenta } from "@/demo/sesion";

export function BotonSalir() {
  return (
    <button
      type="button"
      onClick={async () => {
        elegirCuenta(null);
        window.location.assign(conBase("/"));
      }}
      className="min-h-[48px] rounded-[4px] border border-[#B8C7D6] bg-transparent font-semibold text-[#042341]"
    >
      Cambiar de rol
    </button>
  );
}
