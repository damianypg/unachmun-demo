"use client";

import { puede } from "@/lib/f2/permisos";
import { estadoSala } from "@/lib/f2/sala";
import { useYo } from "@/demo/hooks";
import { SalaMesa } from "@/components/f2/mesa/SalaMesa";

/** Sesión en vivo de la mesa. SalaMesa se mantiene al día sola con useEnVivo. */
export function Vista({ id }: { id: string }) {
  const { yo } = useYo();
  if (!yo) return null;
  const estado = estadoSala(id, "mesa");
  if (!estado) return null;
  return <SalaMesa key={`${id}-${yo.id}`} inicial={estado} gestiona={puede(yo, "sala.gestionar", { comiteId: id })} />;
}
