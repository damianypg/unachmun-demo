"use client";

import { estadoDelegado } from "@/lib/f2/delegado";
import { useYo } from "@/demo/hooks";
import { PantallaDelegado } from "@/components/f2/delegado/PantallaDelegado";

export default function Delegado() {
  const { yo } = useYo();
  if (!yo?.delegacion) return null;
  const estado = estadoDelegado(yo);
  if (!estado) return null;
  return <PantallaDelegado key={yo.id} inicial={estado} />;
}
