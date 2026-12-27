import { leer } from "@/demo/db";
import { cuentaDe } from "./amonestaciones";

export const CRITERIOS = ["Oratoria", "Negociación", "Documentos", "Conocimiento del tema", "Diplomacia"] as const;
export const MAX_PUNTAJE = 10;

/** Ranking de un comité (o de todos): total por delegación, de mayor a menor. */
export function ranking(comiteId?: string) {
  const db = leer();
  return db.delegaciones
    .filter((d) => !comiteId || d.comiteId === comiteId)
    .map((d) => {
      const puntajes = db.puntajes.filter((p) => p.delegacionId === d.id);
      const c = db.comites.find((x) => x.id === d.comiteId)!;
      return {
        id: d.id, nombre: d.nombre, iso: d.codigoIso, orden: d.orden,
        delegado: d.delegadoId ? (db.usuarios.find((u) => u.id === d.delegadoId)?.nombre ?? null) : null,
        comite: { id: c.id, romano: c.romano, nombre: c.nombre, color: c.color },
        /** Una amonestación escrita deja a la persona fuera de premios. */
        fuera: cuentaDe(db.amonestaciones, d.comiteId, d.delegadoId ?? d.id).escritas > 0,
        total: puntajes.reduce((s, p) => s + p.valor, 0),
        porCriterio: Object.fromEntries(puntajes.map((p) => [p.criterio, p.valor])) as Record<string, number>,
      };
    })
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, "es"));
}
