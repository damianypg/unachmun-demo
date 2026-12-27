"use client";

import Link from "next/link";
import { useState } from "react";
import { cabeceraComite, inicialesPersona } from "@/lib/f2/comite";
import { NOMBRE_AREA, NOMBRE_ROL } from "@/lib/f2/personas";
import { puede } from "@/lib/f2/permisos";
import { Protegida } from "@/demo/hooks";
import { Insignia } from "@/components/f2/Insignia";
import { Marco } from "@/components/f2/Marco";
import { MenuPersona } from "@/components/f2/MenuPersona";
import { Dialogo } from "@/components/f2/Dialogo";
import { enlaceSala, QR } from "@/components/f2/QR";
import { NavMesa } from "@/components/f2/mesa/NavMesa";

/** Armazón de la mesa (maqueta Main.dc.html): cabecera con insignia, navegación, proyección y persona. */
export function CabeceraComite({ id, children }: { id: string; children: React.ReactNode }) {
  const [codigo, setCodigo] = useState(false);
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
              <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-2 px-6 pt-3 max-[600px]:px-4">
                <div className="flex items-center gap-3">
                  <Insignia romano={cab.comite.romano} color={cab.comite.color} />
                  <div>
                    <div className="text-[17px] font-extrabold">{cab.comite.nombre}</div>
                    <div className="text-[13px] text-[#4C6178]">{cab.sesionTexto}</div>
                  </div>
                </div>
                <div className="flex-1" />
                {soloLectura && (
                  <Link href="/plataforma/organizador" className="flex min-h-[44px] items-center gap-2 rounded-[4px] bg-[#E3EAF1] px-3.5 text-[14px] font-semibold no-underline" style={{ color: "#042341" }}>
                    Solo lectura · Volver al panel
                  </Link>
                )}
                <button type="button" onClick={() => setCodigo(true)} aria-label={`Mostrar el QR y el código ${cab.comite.codigo}`} className="flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] px-3 text-[14px] font-bold text-[#042341]">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2" /></svg>
                  {cab.comite.codigo}
                </button>
                <Link
                  href={`/plataforma/comite/${id}/presentar`}
                  className="flex min-h-[44px] items-center gap-2 rounded-[4px] px-3.5 text-[14px] font-bold no-underline"
                  style={cab.presentando ? { background: "#C9A064", color: "#042341" } : { background: "#00306F", color: "#FEFEFE" }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="12" rx="1" />
                    <path d="M8 20h8M12 16v4" />
                  </svg>
                  {cab.presentando ? "En sala" : "Presentar"}
                </Link>
                <MenuPersona iniciales={inicialesPersona(yo.nombre)} nombre={yo.nombre} cargo={cargo} />
                <NavMesa comiteId={id} documentos={cab.contadores.documentos} mensajes={cab.contadores.mensajes} />
              </div>
            </header>
            {children}
            {codigo && <DialogoCodigo codigo={cab.comite.codigo} alCerrar={() => setCodigo(false)} />}
          </Marco>
        );
      }}
    </Protegida>
  );
}

/** QR y código para que los delegados se sumen a la sesión con su cuenta. */
function DialogoCodigo({ codigo, alCerrar }: { codigo: string; alCerrar: () => void }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <Dialogo titulo="Que se sumen a la sesión" alCerrar={alCerrar} ancho={420}>
      <div className="flex flex-col items-center gap-3 text-center">
        <QR texto={enlaceSala(codigo)} style={{ width: 240, height: 240 }} />
        <div className="font-anton text-[44px] leading-none tracking-[.05em]">{codigo}</div>
        <p className="m-0 text-[14px] text-[#4C6178]">Cada delegado escanea el QR y entra con su propia cuenta. La asistencia la marcas tú.</p>
        <button type="button" onClick={() => navigator.clipboard?.writeText(enlaceSala(codigo)).then(() => setCopiado(true), () => {})} className="min-h-[44px] rounded-[4px] border border-[#B8C7D6] bg-transparent px-4 font-semibold text-[#042341]">{copiado ? "Enlace copiado" : "Copiar el enlace"}</button>
      </div>
    </Dialogo>
  );
}
