import { leer, MESA } from "@/demo/db";
import { hora } from "./fechas";

/** Datos de la cabecera de un comité (nombre, sesión en curso y contadores de la navegación). */
export function cabeceraComite(comiteId: string) {
  const db = leer();
  const comite = db.comites.find((c) => c.id === comiteId);
  if (!comite) return null;
  const sala = db.salas.find((s) => s.comiteId === comiteId);
  const sesion = sala?.sesionActualId ? db.sesiones.find((s) => s.id === sala.sesionActualId) : null;
  const ahora = new Date().toISOString();
  const plazo = db.plazos.filter((p) => p.comiteId === comiteId && p.cierre > ahora).sort((a, b) => a.cierre.localeCompare(b.cierre))[0];
  const documentos = plazo
    ? db.delegaciones.filter((d) => d.comiteId === comiteId && d.delegadoId && !db.documentos.some((x) => x.plazoId === plazo.id && x.delegacionId === d.id)).length
    : 0;
  const enmiendas = sala?.momento === "ANTEPROYECTOS" ? db.enmiendas.filter((x) => x.comiteId === comiteId && x.estado === "PENDIENTE").length : 0;
  const mensajes = enmiendas + db.notas.filter((n) => n.comiteId === comiteId && (n.estado === "PENDIENTE" || (n.paraId === MESA && !n.respondidaEn))).length;
  const sesionTexto = sesion
    ? sesion.fin
      ? `Sesión ${sesion.numero} de ${comite.totalSesiones}, terminó a las ${hora(sesion.fin)}`
      : `Sesión ${sesion.numero} de ${comite.totalSesiones}, empezó a las ${hora(sesion.inicio)}`
    : "Sin sesión en curso";
  return { comite, sesionTexto, presentando: !!sala?.presentando, contadores: { documentos, mensajes } };
}

export const inicialesPersona = (nombre: string) =>
  nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase("es"))
    .join("");
