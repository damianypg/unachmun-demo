"use client";

import Link from "next/link";
import { cabeceraComite, inicialesPersona } from "@/lib/f2/comite";
import { NOMBRE_AREA, NOMBRE_ROL } from "@/lib/f2/personas";
import { puede } from "@/lib/f2/permisos";
import { Protegida } from "@/demo/hooks";
import { Insignia } from "@/components/f2/Insignia";
import { Marco } from "@/components/f2/Marco";
import { MenuPersona } from "@/components/f2/MenuPersona";
import { NavMesa } from "@/components/f2/mesa/NavMesa";

/** Armazón de la mesa (maqueta Main.dc.html): cabecera con insignia, navegación, proyección y persona. */
export function CabeceraComite({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <Protegida permite={(yo) => puede(yo, "comite.verMesa", { comiteId: id })}>
      {(yo) => {
        const cab = cabeceraComite(id);
        if (!cab) return <p className="p-8">No encontrado.</p>;
        const soloLectura = !puede(yo, "sala.gestionar", { comiteId: id });
        const cargo = yo.rol === "PRESIDENCIA" ? "Presidencia" : yo.rol === "VICEPRESIDENCIA" ? "Vicepresidencia" : yo.area ? NOMBRE_AREA[yo.area] : NOMBRE_ROL[yo.rol];
        return (
          <Marco>
            <header className="border-b border-[#D5DEE7] bg-[#FBFCFD]">
              <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-5 gap-y-3 px-6 py-3">
                <div className="flex items-center gap-3">
                  <Insignia romano={cab.comite.romano} color={cab.comite.color} />
                  <div>
                    <div className="text-[17px] font-extrabold">{cab.comite.nombre}</div>
                    <div className="text-[13px] text-[#4C6178]">{cab.sesionTexto}</div>
                  </div>
                </div>
                <NavMesa comiteId={id} documentos={cab.contadores.documentos} notas={cab.contadores.notas} />
                <div className="flex-1" />
                {soloLectura && (
                  <Link href="/plataforma/organizador" className="flex min-h-[44px] items-center gap-2 rounded-[4px] bg-[#E3EAF1] px-3.5 text-[14px] font-semibold no-underline" style={{ color: "#042341" }}>
                    Solo lectura · Volver al panel
                  </Link>
                )}
                <Link
                  href={`/plataforma/proyeccion/${id}`}
                  target="_blank"
                  className="flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[#B8C7D6] px-3.5 font-semibold no-underline"
                  style={{ color: "#042341" }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="12" rx="1" />
                    <path d="M8 20h8M12 16v4" />
                  </svg>
                  Proyectar en sala
                </Link>
                <MenuPersona iniciales={inicialesPersona(yo.nombre)} nombre={yo.nombre} cargo={cargo} />
              </div>
            </header>
            {children}
          </Marco>
        );
      }}
    </Protegida>
  );
}
