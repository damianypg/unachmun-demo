"use client";

import { estadoSala } from "@/lib/f2/sala";
import { Cargando, useYo } from "@/demo/hooks";
import { Marco } from "@/components/f2/Marco";
import { Proyeccion } from "@/components/f2/mesa/Proyeccion";

/** Pantalla para el proyector. En la demo se abre en otra pestaña sin pedir cuenta. */
export function Vista({ id }: { id: string }) {
  const { listo } = useYo();
  if (!listo) return <Cargando />;
  const estado = estadoSala(id, "proyeccion");
  if (!estado) return <p className="p-8">No encontrado.</p>;
  return (
    <Marco>
      <Proyeccion inicial={estado} />
    </Marco>
  );
}
