"use client";

import { useEffect, useRef } from "react";
import { suscribir } from "@/demo/db";

export type EstadoConexion = "conectando" | "conectado" | "sin-conexion";

/**
 * Versión demo: en la web real se conecta por SSE al servidor. Aquí escucha los cambios de los datos de
 * ejemplo (en esta pestaña y en las otras pestañas del mismo navegador) y llama a `alCambiar`.
 */
export function useEnVivo(comiteId: string | null, alCambiar: () => void): EstadoConexion {
  const cb = useRef(alCambiar);
  cb.current = alCambiar;
  useEffect(() => {
    if (!comiteId) return;
    return suscribir(() => cb.current());
  }, [comiteId]);
  return "conectado";
}

/** Aviso visible cuando se cae la conexión en vivo (en la demo no hay conexión que se caiga). */
export function AvisoConexion({ estado }: { estado: EstadoConexion }) {
  if (estado !== "sin-conexion") return null;
  return null;
}
