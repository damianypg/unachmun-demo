/**
 * "Base de datos" de la demo: un objeto en memoria que se guarda en localStorage del navegador.
 * Reemplaza a PostgreSQL + Prisma. No sale nada del navegador.
 *
 * - `leer()` devuelve el estado actual (solo lectura).
 * - `mutar(fn)` trabaja sobre una copia: si `fn` lanza un error, no se guarda nada (como una transacción).
 * - Los cambios se avisan a las pantallas abiertas en esta pestaña y en las demás (evento `storage`).
 */
import { sembrar } from "./semilla";

export type Rol = "SUPERADMIN" | "ORGANIZADOR" | "PRESIDENCIA" | "VICEPRESIDENCIA" | "DELEGADO";
export type Area = "SECRETARIA_GENERAL" | "ACADEMICO" | "LOGISTICA" | "COMUNICACION";
export type Momento = "ASISTENCIA" | "DEBATE_GENERAL" | "CAUCUS_MODERADO" | "CAUCUS_SIMPLE" | "ANTEPROYECTOS" | "VOTACION";
export type EstadoAsistencia = "P" | "PV" | "A";
export type Sentido = "FAVOR" | "CONTRA" | "ABSTENCION";
export type Mayoria = "SIMPLE" | "DOS_TERCIOS";
export type TipoMocion = "CAUCUS_MODERADO" | "CAUCUS_SIMPLE" | "CIERRE_DEBATE" | "SUSPENSION" | "APLAZAMIENTO" | "VOTACION_RESOLUCION" | "ENMIENDA" | "OTRA";
/** Lo que ve la pantalla de la sala. EN_VIVO sigue la sesión sola: asistencia, orador o votación. */
export type Escena = "EN_VIVO" | "QR" | "AVISO" | "RECESO";

/** Todas las fechas se guardan como texto ISO (UTC). */
export type Usuario = { id: string; nombre: string; correo: string; rol: Rol; area: Area | null; activo: boolean; activada: boolean; creadoEn: string; /** Persona adhoc: sin país fijo, la mesa la asigna durante el evento. */ adhoc?: boolean };
export type Invitacion = { id: string; usuarioId: string; creadaEn: string; expiraEn: string };
export type Comite = { id: string; numero: number; romano: string; nombre: string; color: string; nivel: "COLEGIO" | "UNIVERSIDAD" | "MIXTO"; tipo: "CONSEJO" | "CORTE" | "CRISIS" | "ORGANISMO"; totalSesiones: number; /** Código para sumarse a la sesión (QR). */ codigo: string };
export type Delegacion = {
  id: string; comiteId: string; nombre: string; codigoIso: string | null; orden: number; delegadoId: string | null;
  /** Cargo cuando la delegación es una persona (jueces y abogados de la CIJ). */
  cargo?: string | null;
  /** No cuenta para el quórum ni vota (adhoc que solo interviene, abogados de la CIJ). */
  sinVoto?: boolean;
  /** País que ocupa un adhoc y que no era parte del comité. */
  adhoc?: boolean;
  /** Si un adhoc reemplaza al titular: a quién reemplaza (null dentro del objeto si el país no tenía delegado). */
  reemplaza?: { titularId: string | null } | null;
  /** Última vez que el delegado entró a la sesión con su cuenta. */
  conectadaEn?: string | null;
};
export type MiembroMesa = { id: string; usuarioId: string; comiteId: string; cargo: "PRESIDENCIA" | "VICEPRESIDENCIA" };
export type SesionComite = { id: string; comiteId: string; numero: number; inicio: string; fin: string | null };
export type Sala = {
  comiteId: string; momento: Momento; sesionActualId: string | null; mocionActivaId: string | null; turnoActualId: string | null;
  cronoInicio: string | null; cronoConsumidoMs: number; cronoDuracionSeg: number;
  caucusInicio: string | null; caucusConsumidoMs: number; caucusDuracionSeg: number | null;
  /** Momento al que se vuelve cuando termina una votación. */
  momentoPrevio?: Momento | null;
  /** Pantalla de la sala. `notas` es privado de la mesa: nunca sale en la vista de proyección ni del delegado. */
  presentando: boolean; escena: Escena; aviso: string; notas: string;
};
export type Asistencia = { id: string; sesionId: string; delegacionId: string; estado: EstadoAsistencia; hora: string };
export type ListaOradores = { id: string; comiteId: string; momento: Momento; activa: boolean; creadaEn: string };
export type TurnoOrador = {
  id: string; listaId: string; delegacionId: string; orden: number; estado: "EN_ESPERA" | "HABLANDO" | "TERMINADO" | "QUITADO";
  cesion: "MESA" | "PREGUNTAS" | "DELEGACION" | null; cedidoAId: string | null; inicio: string | null; fin: string | null; replica?: boolean;
};
export type SolicitudPalabra = { id: string; comiteId: string; delegacionId: string; estado: "PENDIENTE" | "APROBADA" | "RECHAZADA" | "RETIRADA"; creadaEn: string };
export type Mocion = {
  id: string; comiteId: string; tipo: TipoMocion; tema: string | null; propuestaPorId: string | null; duracionSeg: number | null;
  tiempoPorOradorSeg: number | null; mayoria: Mayoria; estado: "PROPUESTA" | "EN_VOTACION" | "APROBADA" | "RECHAZADA" | "RETIRADA"; creadaEn: string;
};
export type Votacion = {
  id: string; comiteId: string; mocionId: string | null; titulo: string; detalle: string | null; deFondo: boolean; nominal: boolean; mayoria: Mayoria;
  estado: "ABIERTA" | "CERRADA" | "ANULADA"; abiertaEn: string; cerradaEn: string | null;
  aprobada: boolean | null; favor: number | null; contra: number | null; abstencion: number | null; presentes: number | null;
};
export type Voto = { id: string; votacionId: string; delegacionId: string; sentido: Sentido; actualizadoEn: string };
export type PlazoDocumento = { id: string; comiteId: string; titulo: string; cierre: string; maxBytes: number };
export type Prorroga = { id: string; plazoId: string; delegacionId: string; nuevoCierre: string; motivo: string; creadaEn: string };
export type Documento = { id: string; plazoId: string; delegacionId: string; version: number; nombreOriginal: string; tamano: number; subidoEn: string };
export type IntentoFueraPlazo = { id: string; plazoId: string; delegacionId: string; intentadoEn: string };
/** Para escribir a la mesa o recibir de ella, `paraId` o `deId` valen MESA. */
export const MESA = "MESA";
export type NotaDiplomatica = {
  id: string; comiteId: string; deId: string; paraId: string; texto: string; estado: "PENDIENTE" | "ENTREGADA" | "RECHAZADA";
  creadaEn: string; moderadaEn: string | null; leidaEn: string | null;
  /** Motivo del rechazo: solo lo ven la mesa y quien escribió. */
  motivo?: string | null;
  /** En un mensaje a la mesa, la hora en que la mesa respondió. */
  respondidaEn?: string | null;
};
export type Enmienda = {
  id: string; comiteId: string; deId: string; tipo: "AGREGAR" | "MODIFICAR" | "ELIMINAR"; clausula: string; texto: string;
  estado: "PENDIENTE" | "ADMITIDA" | "DEVUELTA"; motivo: string | null; creadaEn: string; revisadaEn: string | null;
};
/** Se guarda a nombre de la persona (no del país) para que siga a quien la recibió aunque cambie de puesto. */
export type Amonestacion = {
  id: string; comiteId: string; delegacionId: string; pais: string; codigoIso: string | null; usuarioId: string | null; persona: string;
  tipo: "VERBAL" | "ESCRITA"; motivo: string; detalle: string | null; automatica: boolean; sesion: number | null; creadaEn: string;
};
export type Puntaje = { id: string; comiteId: string; delegacionId: string; criterio: string; valor: number; actualizadoEn: string };
export type Bitacora = { id: number; creadaEn: string; usuarioId: string | null; comiteId: string | null; accion: string; detalle: Record<string, unknown> | null };

export type DB = {
  esquema: number;
  /** Día (Ecuador) en que se cargaron los datos: al cambiar de día se vuelven a cargar, para que los plazos sigan teniendo sentido. */
  dia: string;
  seq: number;
  usuarios: Usuario[];
  invitaciones: Invitacion[];
  comites: Comite[];
  delegaciones: Delegacion[];
  mesa: MiembroMesa[];
  sesiones: SesionComite[];
  salas: Sala[];
  asistencias: Asistencia[];
  listas: ListaOradores[];
  turnos: TurnoOrador[];
  solicitudes: SolicitudPalabra[];
  mociones: Mocion[];
  votaciones: Votacion[];
  votos: Voto[];
  plazos: PlazoDocumento[];
  prorrogas: Prorroga[];
  documentos: Documento[];
  intentos: IntentoFueraPlazo[];
  notas: NotaDiplomatica[];
  enmiendas: Enmienda[];
  amonestaciones: Amonestacion[];
  puntajes: Puntaje[];
  bitacora: Bitacora[];
};

export const ESQUEMA = 2;
/** Lleva el esquema: así una pestaña abierta con una versión anterior no pisa los datos de esta (ni al revés). */
const CLAVE = `unachmun-demo:db:${ESQUEMA}`;

/** "2026-12-02" en hora de Ecuador (UTC-5). */
export const diaEcuador = (ms = Date.now()) => new Date(ms - 5 * 3600_000).toISOString().slice(0, 10);

let db: DB | null = null;
let version = 0;
const oyentes = new Set<() => void>();

function cargar(): DB {
  if (typeof window !== "undefined") {
    try {
      const texto = window.localStorage.getItem(CLAVE);
      if (texto) {
        const d = JSON.parse(texto) as DB;
        if (d.esquema === ESQUEMA && d.dia === diaEcuador()) return d;
      }
    } catch {
      /* datos dañados: se vuelven a sembrar */
    }
  }
  const nuevo = sembrar();
  guardar(nuevo);
  return nuevo;
}

function guardar(d: DB) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch {
    /* sin localStorage (modo privado estricto): la demo funciona solo en memoria */
  }
}

function avisar() {
  version++;
  for (const f of oyentes) f();
}

export function leer(): DB {
  db ??= cargar();
  return db;
}

/** Aplica un cambio como una transacción: todo o nada. */
export function mutar<T>(fn: (d: DB) => T): T {
  const copia = structuredClone(leer());
  const r = fn(copia);
  db = copia;
  guardar(db);
  avisar();
  return r;
}

/** Vuelve a los datos de ejemplo iniciales. */
export function reiniciar() {
  db = sembrar();
  guardar(db);
  avisar();
}

export function suscribir(fn: () => void) {
  oyentes.add(fn);
  return () => {
    oyentes.delete(fn);
  };
}
export const versionActual = () => version;

// Otra pestaña cambió los datos (p. ej. la mesa en una pestaña y el delegado en otra).
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== CLAVE) return;
    db = null;
    avisar();
  });
}

/** Identificador nuevo y único dentro de la demo. */
export function nuevoId(d: DB, prefijo: string) {
  d.seq++;
  return `${prefijo}${d.seq.toString(36)}`;
}

export const ahoraIso = () => new Date().toISOString();

export function registrar(d: DB, e: { usuarioId?: string | null; comiteId?: string | null; accion: string; detalle?: Record<string, unknown> | null }) {
  const id = (d.bitacora.at(-1)?.id ?? 0) + 1;
  d.bitacora.push({ id, creadaEn: ahoraIso(), usuarioId: e.usuarioId ?? null, comiteId: e.comiteId ?? null, accion: e.accion, detalle: e.detalle ?? null });
}
