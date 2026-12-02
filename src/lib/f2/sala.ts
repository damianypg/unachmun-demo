/**
 * Estado de la sala (versión demo de src/lib/f2/sala.ts): misma forma de datos que arma el servidor real,
 * pero calculada en el navegador sobre los datos de ejemplo.
 */
import { leer, type DB, type Momento } from "@/demo/db";
import { resultadoVotacion, resumenAsistencia, votosNecesarios, type EstadoAsis } from "./calculos";

export const DURACION_GENERAL_SEG = 90;

/** Delegaciones con su asistencia en la sesión actual (sin registro = ausente). */
export function asistenciaActual(db: DB, comiteId: string, sesionId: string | null) {
  const delegaciones = db.delegaciones.filter((d) => d.comiteId === comiteId).sort((a, b) => a.orden - b.orden);
  const estado = new Map(sesionId ? db.asistencias.filter((a) => a.sesionId === sesionId).map((a) => [a.delegacionId, a.estado as EstadoAsis]) : []);
  return delegaciones.map((d) => ({
    ...d,
    delegado: d.delegadoId ? { nombre: db.usuarios.find((u) => u.id === d.delegadoId)?.nombre ?? "" } : null,
    estado: estado.get(d.id) ?? ("A" as EstadoAsis),
  }));
}

export function estadoDe(db: DB, sesionId: string | null, delegacionId: string): EstadoAsis | null {
  if (!sesionId) return null;
  return (db.asistencias.find((a) => a.sesionId === sesionId && a.delegacionId === delegacionId)?.estado as EstadoAsis | undefined) ?? "A";
}

const DESCR_MOCION: Record<string, string> = {
  CAUCUS_MODERADO: "Caucus moderado",
  CAUCUS_SIMPLE: "Caucus simple",
  CIERRE_DEBATE: "Cierre del debate",
  SUSPENSION: "Suspensión de la sesión",
  APLAZAMIENTO: "Aplazamiento del debate",
  VOTACION_RESOLUCION: "Votación de la resolución",
  OTRA: "Moción",
};
export const nombreMocion = (tipo: string) => DESCR_MOCION[tipo] ?? "Moción";

/** "10 minutos en total, 60 segundos por orador" */
export function detalleTiempos(duracionSeg: number | null, porOradorSeg: number | null) {
  const p: string[] = [];
  if (duracionSeg) p.push(`${Math.round(duracionSeg / 60)} minutos en total`);
  if (porOradorSeg) p.push(`${porOradorSeg} segundos por orador`);
  return p.join(", ");
}

export type Vista = "mesa" | "delegado" | "proyeccion";

/** Estado completo de la sala (quórum y mayorías incluidas). La vista del delegado no incluye votos ajenos. */
export function estadoSala(comiteId: string, vista: Vista, delegacionPropia?: string) {
  const db = leer();
  const comite = db.comites.find((c) => c.id === comiteId);
  if (!comite) return null;
  const sala = db.salas.find((s) => s.comiteId === comiteId)!;
  const sesion = sala.sesionActualId ? (db.sesiones.find((s) => s.id === sala.sesionActualId) ?? null) : null;
  const sesionAbierta = sesion && !sesion.fin ? sesion : null;
  const dels = asistenciaActual(db, comiteId, sesionAbierta?.id ?? null);
  const porId = new Map(dels.map((d) => [d.id, d]));
  const resumen = resumenAsistencia(dels.length, dels.map((d) => d.estado));
  const breve = (id: string | null | undefined) => {
    const d = id ? porId.get(id) : undefined;
    return d ? { delegacionId: d.id, nombre: d.nombre, iso: d.codigoIso, delegado: d.delegado?.nombre ?? null } : null;
  };

  const turno = sala.turnoActualId ? db.turnos.find((t) => t.id === sala.turnoActualId) : null;
  const turnoVivo = turno && turno.estado === "HABLANDO" ? turno : null;
  const listaMomento: Momento | null = sala.momento === "DEBATE_GENERAL" || sala.momento === "CAUCUS_MODERADO" ? sala.momento : null;
  const lista = listaMomento ? db.listas.filter((l) => l.comiteId === comiteId && l.activa && l.momento === listaMomento).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn))[0] : null;
  const espera = lista ? db.turnos.filter((t) => t.listaId === lista.id && t.estado === "EN_ESPERA").sort((a, b) => a.orden - b.orden) : [];
  const pedidos = db.solicitudes.filter((p) => p.comiteId === comiteId && p.estado === "PENDIENTE").sort((a, b) => a.creadaEn.localeCompare(b.creadaEn));
  const mocionActiva = sala.mocionActivaId ? db.mociones.find((m) => m.id === sala.mocionActivaId) : null;

  const votacion = db.votaciones.filter((v) => v.comiteId === comiteId && v.estado === "ABIERTA").sort((a, b) => b.abiertaEn.localeCompare(a.abiertaEn))[0] ?? null;
  const votosAbiertos = votacion ? db.votos.filter((v) => v.votacionId === votacion.id) : [];
  const mocionVotacion = votacion?.mocionId ? db.mociones.find((m) => m.id === votacion.mocionId) : null;
  const hace5 = new Date(Date.now() - 5 * 60_000).toISOString();
  const ultima = votacion
    ? null
    : (db.votaciones.filter((v) => v.comiteId === comiteId && v.estado === "CERRADA" && (v.cerradaEn ?? "") > hace5).sort((a, b) => (b.cerradaEn ?? "").localeCompare(a.cerradaEn ?? ""))[0] ?? null);
  const votoDe = new Map(votosAbiertos.map((v) => [v.delegacionId, v.sentido]));
  const presentesIds = new Set(dels.filter((d) => d.estado !== "A").map((d) => d.id));
  const votosValidos = votosAbiertos.filter((v) => presentesIds.has(v.delegacionId)).map((v) => v.sentido);
  const conteo = votacion ? resultadoVotacion(votacion.mayoria, resumen.presentes, votosValidos) : null;

  const mociones = vista === "mesa" ? db.mociones.filter((m) => m.comiteId === comiteId && m.estado === "PROPUESTA").sort((a, b) => a.creadaEn.localeCompare(b.creadaEn)) : [];

  const enLista = new Set(espera.map((t) => t.delegacionId));
  const pide = new Set(pedidos.map((p) => p.delegacionId));
  return {
    ahora: new Date().toISOString(),
    comite: { id: comite.id, romano: comite.romano, nombre: comite.nombre, color: comite.color, totalSesiones: comite.totalSesiones },
    momento: sala.momento,
    sesion: sesion ? { id: sesion.id, numero: sesion.numero, inicio: sesion.inicio, fin: sesion.fin } : null,
    resumen,
    delegaciones: dels.map((d) => ({
      id: d.id,
      nombre: d.nombre,
      iso: d.codigoIso,
      delegado: d.delegado?.nombre ?? null,
      estado: d.estado,
      enLista: enLista.has(d.id),
      pide: pide.has(d.id),
      hablando: turnoVivo?.delegacionId === d.id,
      voto:
        votacion && (vista === "mesa" || (vista === "proyeccion" && votacion.nominal) || (vista === "delegado" && d.id === delegacionPropia))
          ? (votoDe.get(d.id) ?? null)
          : null,
    })),
    estrado: {
      turno: turnoVivo ? { id: turnoVivo.id, ...breve(turnoVivo.delegacionId)!, cesion: turnoVivo.cesion } : null,
      crono: { inicio: sala.cronoInicio, consumidoMs: sala.cronoConsumidoMs, duracionSeg: sala.cronoDuracionSeg },
      caucus:
        sala.caucusDuracionSeg && (sala.momento === "CAUCUS_MODERADO" || sala.momento === "CAUCUS_SIMPLE")
          ? { inicio: sala.caucusInicio, consumidoMs: sala.caucusConsumidoMs, duracionSeg: sala.caucusDuracionSeg }
          : null,
      mocion: mocionActiva
        ? { tipo: mocionActiva.tipo, nombre: nombreMocion(mocionActiva.tipo), tema: mocionActiva.tema, propone: breve(mocionActiva.propuestaPorId), duracionSeg: mocionActiva.duracionSeg, porOradorSeg: mocionActiva.tiempoPorOradorSeg }
        : null,
    },
    lista: espera.map((t) => ({ turnoId: t.id, ...breve(t.delegacionId)! })).filter((t) => t.delegacionId),
    pedidos: vista === "mesa" ? pedidos.map((p) => ({ solicitudId: p.id, ...breve(p.delegacionId)! })).filter((p) => p.delegacionId) : [],
    votacion:
      votacion && conteo
        ? {
            id: votacion.id,
            titulo: votacion.titulo,
            detalle: votacion.detalle,
            mayoria: votacion.mayoria,
            deFondo: votacion.deFondo,
            nominal: votacion.nominal,
            propone: breve(mocionVotacion?.propuestaPorId),
            favor: conteo.favor,
            contra: conteo.contra,
            abstencion: conteo.abstencion,
            votaron: votosValidos.length,
            sinVotar: conteo.sinVotar,
            necesarios: votosNecesarios(votacion.mayoria, resumen.presentes),
          }
        : null,
    ultimaVotacion: ultima ? { titulo: ultima.titulo, aprobada: !!ultima.aprobada, favor: ultima.favor ?? 0, contra: ultima.contra ?? 0, abstencion: ultima.abstencion ?? 0 } : null,
    mociones: mociones.map((m) => ({
      id: m.id, tipo: m.tipo, nombre: nombreMocion(m.tipo), tema: m.tema, propone: breve(m.propuestaPorId), mayoria: m.mayoria,
      detalle: detalleTiempos(m.duracionSeg, m.tiempoPorOradorSeg),
    })),
  };
}

export type EstadoSala = NonNullable<ReturnType<typeof estadoSala>>;
