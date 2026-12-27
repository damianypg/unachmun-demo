"use client";

import { puede } from "@/lib/f2/permisos";
import { estadoSala } from "@/lib/f2/sala";
import { useYo } from "@/demo/hooks";
import { Presentar } from "@/components/f2/mesa/Presentar";

export function Vista({ id }: { id: string }) {
  const { yo } = useYo();
  if (!yo) return null;
  const estado = estadoSala(id, "mesa");
  if (!estado) return null;
  return <Presentar key={`${id}-${yo.id}`} inicial={estado} gestiona={puede(yo, "sala.gestionar", { comiteId: id })} />;
}
