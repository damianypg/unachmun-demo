"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { EstadoSala } from "@/lib/f2/sala";
import { useEnVivo } from "@/components/f2/EnVivo";

/** Estado en vivo de la sala, reloj sincronizado con el servidor y envío de acciones de la mesa. */
export function useSala(inicial: EstadoSala, gestiona: boolean) {
  const [e, setE] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const comiteId = inicial.comite.id;

  // Reloj: hora del servidor = hora local + desfase medido en cada estado recibido
  const desfase = useRef(new Date(inicial.ahora).getTime() - Date.now());
  const [ahora, setAhora] = useState(() => Date.now() + desfase.current);
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now() + desfase.current), 250);
    return () => clearInterval(t);
  }, []);
  const recibir = useCallback((nuevo: EstadoSala) => {
    desfase.current = new Date(nuevo.ahora).getTime() - Date.now();
    setE(nuevo);
  }, []);

  const refrescar = useCallback(async () => {
    const r = await fetch(`/api/comites/${comiteId}/estado`, { cache: "no-store" }).catch(() => null);
    if (r?.ok) recibir((await r.json()).estado);
  }, [comiteId, recibir]);
  const conexion = useEnVivo(comiteId, refrescar);

  const accion = useCallback(
    async (cuerpo: Record<string, unknown>) => {
      if (!gestiona) return false;
      setOcupado(true);
      try {
        const r = await fetch(`/api/comites/${comiteId}/sala`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
        const d = await r.json();
        if (d.ok) {
          recibir(d.estado);
          setError(null);
          return true;
        }
        setError(d.error ?? "No se pudo hacer el cambio.");
        void refrescar();
      } catch {
        setError("No hay conexión. Revisa tu internet e inténtalo de nuevo.");
      } finally {
        setOcupado(false);
      }
      return false;
    },
    [comiteId, gestiona, recibir, refrescar],
  );
  return { e, ahora, error, setError, ocupado, accion, conexion };
}
