import { leer } from "@/demo/db";
import { resumenAsistencia, type EstadoAsis } from "./calculos";
import { diaClave, hora } from "./fechas";

const MOMENTO = { ASISTENCIA: "Asistencia", DEBATE_GENERAL: "Debate general", CAUCUS_MODERADO: "Caucus moderado", CAUCUS_SIMPLE: "Caucus simple", ANTEPROYECTOS: "Anteproyectos", VOTACION: "Votando" } as const;

/** "DISEC, mixto" → "DISEC" */
export const nombreCorto = (n: string) => n.split(",")[0]!;

/** Datos del panel general del comité organizador: estado de cada comité y alertas. */
export function panelGeneral() {
  const db = leer();
  const ahora = new Date();
  const ahoraIso = ahora.toISOString();
  const filas = [];
  const alertas: { tipo: "quorum" | "documentos" | "invitaciones" | "amonestacion"; titulo: string; detalle: string; comiteId?: string; plazoId?: string; grave: boolean }[] = [];
  for (const c of [...db.comites].sort((a, b) => a.numero - b.numero)) {
    const sala = db.salas.find((s) => s.comiteId === c.id)!;
    const dels = db.delegaciones.filter((d) => d.comiteId === c.id && !d.sinVoto);
    const sesion = sala.sesionActualId ? db.sesiones.find((s) => s.id === sala.sesionActualId) : null;
    const abierta = sesion && !sesion.fin ? sesion : null;
    const asis = abierta ? db.asistencias.filter((a) => a.sesionId === abierta.id) : [];
    const estados = dels.map((d) => (asis.find((a) => a.delegacionId === d.id)?.estado as EstadoAsis | undefined) ?? "A");
    const res = resumenAsistencia(dels.length, estados);
    const votando = db.votaciones.some((v) => v.comiteId === c.id && v.estado === "ABIERTA");
    const votaciones = db.votaciones.filter((v) => v.comiteId === c.id && v.estado === "CERRADA").length;
    const plazosC = db.plazos.filter((p) => p.comiteId === c.id);
    const plazo =
      plazosC.filter((p) => p.cierre > ahoraIso).sort((a, b) => a.cierre.localeCompare(b.cierre))[0] ??
      [...plazosC].sort((a, b) => b.cierre.localeCompare(a.cierre))[0];
    const entregados = plazo ? new Set(db.documentos.filter((x) => x.plazoId === plazo.id).map((x) => x.delegacionId)).size : 0;

    let estado: { texto: string; tipo: "ok" | "voto" | "alerta" | "pausa" };
    if (!abierta) estado = { texto: "En receso", tipo: "pausa" };
    else if (votando) estado = { texto: "Votando", tipo: "voto" };
    else if (sala.momento !== "ASISTENCIA" && !res.quorum) estado = { texto: "Sin quórum", tipo: "alerta" };
    else estado = { texto: MOMENTO[sala.momento], tipo: "ok" };

    if (abierta && sala.momento !== "ASISTENCIA" && !res.quorum) {
      const ultimaBaja = asis.filter((a) => a.estado === "A").sort((a, b) => b.hora.localeCompare(a.hora))[0];
      alertas.push({ tipo: "quorum", grave: true, comiteId: c.id, titulo: `${nombreCorto(c.nombre)} perdió el quórum`, detalle: `${res.presentes} de ${res.total} presentes${ultimaBaja ? ` desde las ${hora(ultimaBaja.hora)}` : ""}` });
    }
    const faltan = dels.filter((d) => d.delegadoId).length - entregados;
    const cierreMs = plazo ? new Date(plazo.cierre).getTime() : 0;
    if (plazo && cierreMs > ahora.getTime() && cierreMs - ahora.getTime() < 24 * 3600_000 && faltan > 0) {
      const dia = diaClave(plazo.cierre) === diaClave(ahora) ? "hoy" : "mañana";
      alertas.push({ tipo: "documentos", grave: true, comiteId: c.id, plazoId: plazo.id, titulo: `${nombreCorto(c.nombre)}, ${faltan} ${plazo.titulo.toLowerCase()}${faltan === 1 ? "" : "s"} sin subir`, detalle: `El plazo cierra ${dia} a las ${hora(plazo.cierre)}` });
    }
    const mesa = db.mesa.filter((m) => m.comiteId === c.id).sort((a, b) => a.cargo.localeCompare(b.cargo)).map((m) => db.usuarios.find((u) => u.id === m.usuarioId)?.nombre).filter(Boolean);
    filas.push({
      id: c.id, romano: c.romano, nombre: c.nombre, color: c.color, estado,
      asistencia: dels.length ? Math.round((res.presentes / dels.length) * 100) : 0,
      entregados, total: dels.length, plazo: plazo?.titulo ?? null, votaciones,
      mesa: mesa.join(", ") || "Sin asignar",
      sesion: abierta?.numero ?? null,
    });
  }
  // Aviso para Secretaría General y Dirección Académica (la página lo filtra por permiso)
  const hace24h = new Date(ahora.getTime() - 24 * 3600_000).toISOString();
  for (const a of db.amonestaciones.filter((x) => x.tipo === "ESCRITA" && x.creadaEn > hace24h).sort((x, y) => y.creadaEn.localeCompare(x.creadaEn))) {
    const c = db.comites.find((x) => x.id === a.comiteId)!;
    alertas.unshift({ tipo: "amonestacion", grave: true, comiteId: c.id, titulo: `${nombreCorto(c.nombre)}, amonestación escrita a ${a.pais}`, detalle: `${a.persona !== a.pais ? `${a.persona}. ` : ""}${a.motivo}. Queda fuera de premios.` });
  }
  const delegados = db.usuarios.filter((u) => u.rol === "DELEGADO" && u.activo && !u.adhoc);
  const sinActivar = db.usuarios.filter((u) => u.activo && !u.activada).length;
  if (sinActivar > 0) {
    alertas.push({ tipo: "invitaciones", grave: false, titulo: `${sinActivar} ${sinActivar === 1 ? "invitación" : "invitaciones"} sin activar`, detalle: `${delegados.filter((u) => u.activada).length} de ${delegados.length} delegados ya entraron` });
  }
  const enSesion = filas.filter((f) => f.sesion);
  const numeros = new Set(enSesion.map((f) => f.sesion));
  const resumen =
    enSesion.length === 0
      ? "Ningún comité está sesionando ahora."
      : numeros.size === 1
        ? `La sesión ${[...numeros][0]} está en curso en ${enSesion.length} de los ${filas.length} comités.`
        : `${enSesion.length} de los ${filas.length} comités están sesionando.`;
  return { filas, alertas, resumen };
}
