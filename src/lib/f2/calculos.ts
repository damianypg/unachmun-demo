/**
 * Cálculos de la sesión (quórum, mayorías, resultado de votaciones, cronómetro).
 * El servidor es la fuente de verdad: estas funciones se ejecutan en el servidor al armar el estado
 * y al cerrar votaciones. Sin dependencias: también las usan las pruebas y los componentes cliente.
 */

export type EstadoAsis = "P" | "PV" | "A";
export type SentidoVoto = "FAVOR" | "CONTRA" | "ABSTENCION";
export type TipoMayoria = "SIMPLE" | "DOS_TERCIOS";

/** Quórum: un tercio de los miembros del comité (redondeado hacia arriba). */
export function quorumMinimo(total: number) {
  return Math.ceil(total / 3);
}

export function mayoriaSimple(presentes: number) {
  return Math.floor(presentes / 2) + 1;
}

export function dosTercios(presentes: number) {
  return Math.ceil((presentes * 2) / 3);
}

export function resumenAsistencia(total: number, estados: EstadoAsis[]) {
  const presentes = estados.filter((e) => e !== "A").length;
  const minimo = quorumMinimo(total);
  return {
    total,
    presentes,
    quorum: presentes >= minimo,
    quorumMinimo: minimo,
    simple: mayoriaSimple(presentes),
    dosTercios: dosTercios(presentes),
  };
}

export function votosNecesarios(mayoria: TipoMayoria, presentes: number) {
  return mayoria === "DOS_TERCIOS" ? dosTercios(presentes) : mayoriaSimple(presentes);
}

/**
 * Resultado de una votación. Las mayorías se calculan sobre los presentes (P y PV) de la sesión.
 * La moción pasa si los votos a favor alcanzan la mayoría requerida.
 */
export function resultadoVotacion(mayoria: TipoMayoria, presentes: number, votos: SentidoVoto[]) {
  const favor = votos.filter((v) => v === "FAVOR").length;
  const contra = votos.filter((v) => v === "CONTRA").length;
  const abstencion = votos.filter((v) => v === "ABSTENCION").length;
  const necesarios = votosNecesarios(mayoria, presentes);
  return { favor, contra, abstencion, presentes, necesarios, sinVotar: Math.max(0, presentes - votos.length), aprobada: favor >= necesarios };
}

/** Regla de voto: solo votan los presentes; una delegación PV no se abstiene en votaciones de fondo. */
export function validarVoto(estado: EstadoAsis | null, sentido: SentidoVoto, deFondo: boolean): string | null {
  if (!estado || estado === "A") return "Solo pueden votar las delegaciones presentes.";
  if (deFondo && estado === "PV" && sentido === "ABSTENCION") {
    return "Tu delegación está presente y votando: en esta votación no puede abstenerse.";
  }
  return null;
}

/** Cronómetro guardado en el servidor: inicio (si corre), consumido antes de la última pausa y duración. */
export type Crono = { inicio: string | null; consumidoMs: number; duracionSeg: number };

/** Milisegundos que quedan, calculados con la hora del servidor (ahoraMs ya corregido por el desfase). */
export function restanteMs(c: Crono, ahoraMs: number) {
  const corriendo = c.inicio ? Math.max(0, ahoraMs - new Date(c.inicio).getTime()) : 0;
  return Math.max(0, c.duracionSeg * 1000 - c.consumidoMs - corriendo);
}

/** 75 000 ms → "1:15" (redondea hacia arriba para que "0:00" aparezca solo al terminar). */
export function formatoReloj(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const ORDINALES = ["primera", "segunda", "tercera", "cuarta", "quinta", "sexta", "séptima", "octava", "novena", "décima"];
/** Posición en la lista de oradores («Estás tercera en la lista»; se refiere a la delegación). */
export function textoPosicion(n: number) {
  return n >= 1 && n <= ORDINALES.length ? `Estás ${ORDINALES[n - 1]} en la lista` : `Estás en el lugar ${n} de la lista`;
}

/** "Panamá" → "PA"; "Ministerio del Amor" → "MA" (delegaciones sin bandera). */
export function iniciales(nombre: string) {
  const palabras = nombre
    .normalize("NFC")
    .split(/\s+/)
    .filter((p) => !/^(de|del|la|las|los|el|y|of|the)$/i.test(p) && (p.length > 1 || /^\d+$/.test(p)));
  const base = palabras.length ? palabras : nombre.split(/\s+/);
  return base
    .slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase("es"))
    .join("");
}
