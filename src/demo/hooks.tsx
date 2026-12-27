"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { suscribir, versionActual } from "./db";
import { conBase, yoActual, type Yo } from "./sesion";
import { Marco } from "@/components/f2/Marco";

/** Número que cambia cada vez que cambian los datos de la demo (en esta pestaña o en otra). */
export function useVersionDatos() {
  return useSyncExternalStore(suscribir, versionActual, () => -1);
}

function useMontado() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/** Cuenta elegida en la pantalla de entrada (null mientras carga o si no eligió ninguna). */
export function useYo(): { listo: boolean; yo: Yo | null } {
  useVersionDatos();
  const montado = useMontado();
  return montado ? { listo: true, yo: yoActual() } : { listo: false, yo: null };
}

export function Cargando() {
  return (
    <div className="p-8 text-center text-[#4C6178]" style={{ fontFamily: "var(--ff-opensans), system-ui, sans-serif" }}>
      <p role="status" className="m-0">Cargando…</p>
      {/* Aparece solo con CSS a los 6 s: sirve aunque el código de la página no haya llegado */}
      <p className="tarda mb-0 mt-4">
        ¿No abre? <a href={conBase("/?r=1")} className="font-bold text-[#00306F]">Vuelve a cargar la página</a>
      </p>
    </div>
  );
}

/**
 * Equivale a requerirActor/requerirPermiso del servidor: sin cuenta vuelve a la pantalla de entrada; sin
 * permiso muestra «No disponible». Vuelve a dibujar el contenido cada vez que cambian los datos.
 */
export function Protegida({ permite, children }: { permite?: (yo: Yo) => boolean; children: (yo: Yo) => React.ReactNode }) {
  const { listo, yo } = useYo();
  const router = useRouter();
  useEffect(() => {
    if (listo && !yo) router.replace("/");
  }, [listo, yo, router]);
  if (!listo || !yo) return <Cargando />;
  if (permite && !permite(yo)) {
    return (
      <Marco>
        <main className="mx-auto flex max-w-[560px] flex-col gap-3 px-6 py-12">
          <h1 className="m-0 text-[24px] font-extrabold">No disponible para esta cuenta</h1>
          <p className="m-0 text-[#4C6178]">La cuenta que elegiste no tiene permiso para ver esta página (igual que en la plataforma real).</p>
          <Link href="/" className="font-bold">Elegir otro rol</Link>
        </main>
      </Marco>
    );
  }
  return <>{children(yo)}</>;
}
