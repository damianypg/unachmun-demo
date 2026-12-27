"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { EstadoSala } from "@/lib/f2/sala";
import { AvisoConexion, useEnVivo } from "@/components/f2/EnVivo";
import { PantallaSala } from "./PantallaSala";

/** Ventana para el proyector: muestra lo que la mesa elige en «Presentar» y se actualiza sola. */
export function Proyeccion({ inicial }: { inicial: EstadoSala }) {
  const [e, setE] = useState(inicial);
  const [completa, setCompleta] = useState(false);
  const desfase = useRef(new Date(inicial.ahora).getTime() - Date.now());
  const [ahora, setAhora] = useState(() => Date.now() + desfase.current);
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now() + desfase.current), 250);
    const alCambiar = () => setCompleta(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", alCambiar);
    return () => {
      clearInterval(t);
      document.removeEventListener("fullscreenchange", alCambiar);
    };
  }, []);
  const refrescar = useCallback(async () => {
    const r = await fetch(`/api/comites/${inicial.comite.id}/estado?vista=proyeccion`, { cache: "no-store" }).catch(() => null);
    if (r?.ok) {
      const d = await r.json();
      desfase.current = new Date(d.estado.ahora).getTime() - Date.now();
      setE(d.estado);
    }
  }, [inicial.comite.id]);
  const conexion = useEnVivo(inicial.comite.id, refrescar);
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#FBFCFD]">
      <div style={{ width: "min(100vw, 177.78vh)", height: "min(100vh, 56.25vw)" }}><PantallaSala e={e} ahora={ahora} /></div>
      {!completa && (
        <button type="button" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})} className="absolute bottom-4 right-4 min-h-[44px] rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] px-4 text-[14px] font-semibold text-[#042341]">
          Pantalla completa
        </button>
      )}
      <AvisoConexion estado={conexion} />
    </div>
  );
}
