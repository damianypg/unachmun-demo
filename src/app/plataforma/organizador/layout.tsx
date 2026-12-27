"use client";

import { inicialesPersona } from "@/lib/f2/comite";
import { NOMBRE_AREA, NOMBRE_ROL } from "@/lib/f2/personas";
import { puede } from "@/lib/f2/permisos";
import { Protegida } from "@/demo/hooks";
import { Marco } from "@/components/f2/Marco";
import { MenuPersona } from "@/components/f2/MenuPersona";
import { NavOrg } from "@/components/f2/org/NavOrg";

/** Armazón del comité organizador (maqueta Organizador.dc.html). */
export default function LayoutOrganizador({ children }: { children: React.ReactNode }) {
  return (
    <Protegida permite={(yo) => puede(yo, "organizacion.ver")}>
      {(yo) => {
        const cargo = yo.rol === "SUPERADMIN" ? NOMBRE_ROL.SUPERADMIN : yo.area ? NOMBRE_AREA[yo.area] : NOMBRE_ROL[yo.rol];
        return (
          <Marco>
            <header className="border-b border-[#D5DEE7] bg-[#FBFCFD]">
              <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-5 gap-y-3 px-6 py-3">
                <div className="font-anton text-[22px] tracking-[.02em]">UNACHMUN IV</div>
                <NavOrg amonestaciones={puede(yo, "amonestacion.ver")} />
                <div className="flex-1" />
                <MenuPersona iniciales={inicialesPersona(yo.nombre)} nombre={yo.nombre} cargo={cargo} fondo="#C9A064" texto="#042341" />
              </div>
            </header>
            {children}
          </Marco>
        );
      }}
    </Protegida>
  );
}
