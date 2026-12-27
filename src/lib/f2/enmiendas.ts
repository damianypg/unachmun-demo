import type { Enmienda } from "@/demo/db";

const VERBO = { AGREGAR: "Agregar", MODIFICAR: "Modificar", ELIMINAR: "Eliminar" } as const;
/** «Modificar, cláusula 3» */
export const accionEnmienda = (x: Pick<Enmienda, "tipo" | "clausula">) => `${VERBO[x.tipo]}, ${x.clausula.charAt(0).toLocaleLowerCase("es")}${x.clausula.slice(1)}`;
