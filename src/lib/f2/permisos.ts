/**
 * Autorización central de la plataforma (FASE2-plataforma.md, «Roles y permisos»).
 *
 * TODA ruta de API y toda página privada llama a `assertPuede(usuario, accion, recurso)` después de
 * resolver el recurso DESDE LA BASE DE DATOS (nunca con el comité o la delegación que mande el cliente).
 *
 * Sin dependencias de Node ni de Next: también la importan las pruebas (`tests/`).
 */

export type Rol = "SUPERADMIN" | "ORGANIZADOR" | "PRESIDENCIA" | "VICEPRESIDENCIA" | "DELEGADO";
export type Area = "SECRETARIA_GENERAL" | "ACADEMICO" | "LOGISTICA" | "COMUNICACION";

/** Lo que el servidor sabe de quien hace la petición (se arma desde la sesión en la base de datos). */
export type Actor = {
  id: string;
  rol: Rol;
  area: Area | null;
  /** Comités en los que es presidencia o vicepresidencia. */
  comitesMesa: string[];
  /** Delegación asignada (solo delegados). */
  delegacion: { id: string; comiteId: string } | null;
};

/** Recurso ya resuelto desde la base de datos. */
export type Recurso = { comiteId?: string; delegacionId?: string };

export type Accion =
  // Lectura
  | "comite.ver" // ver la sala de un comité (estado, pleno, estrado)
  | "comite.verMesa" // vistas internas de la mesa en solo lectura (documentos, notas, puntajes, bitácora del comité)
  | "delegacion.ver" // datos propios de una delegación (perfil, sus documentos, sus notas)
  | "organizacion.ver" // panel general, ranking, bitácora global, exportaciones
  // Mesa
  | "sala.gestionar" // asistencia, oradores, cronómetro, mociones, votaciones, momento, sesiones
  | "plazo.gestionar"
  | "prorroga.otorgar"
  | "nota.moderar"
  | "puntaje.editar"
  | "amonestacion.ver" // la mesa del comité, Secretaría General y Dirección Académica (la persona ve solo las suyas)
  | "documento.descargarTodos"
  // Documentos
  | "documento.subir"
  | "documento.descargar"
  // Delegado
  | "palabra.pedir"
  | "voto.emitir"
  | "nota.enviar"
  // Comité organizador
  | "organizacion.gestionar" // crear comités, cargar países, invitar, asignar delegados
  | "cuentas.organizadores"; // crear o cambiar cuentas del comité organizador (solo superadmin)

export class ErrorPermiso extends Error {
  readonly status: 403 | 404;
  constructor(mensaje = "No tienes permiso para hacer esto.", status: 403 | 404 = 403) {
    super(mensaje);
    this.name = "ErrorPermiso";
    this.status = status;
  }
}

const esOrg = (a: Actor) => a.rol === "ORGANIZADOR" || a.rol === "SUPERADMIN";
const esMesaDe = (a: Actor, comiteId: string | undefined) =>
  !!comiteId && (a.rol === "PRESIDENCIA" || a.rol === "VICEPRESIDENCIA") && a.comitesMesa.includes(comiteId);
const esDelegadoDe = (a: Actor, r: Recurso) =>
  a.rol === "DELEGADO" &&
  !!a.delegacion &&
  !!r.delegacionId &&
  a.delegacion.id === r.delegacionId &&
  // Si el recurso trae comité, también debe coincidir (doble cerrojo).
  (!r.comiteId || a.delegacion.comiteId === r.comiteId);
const esDelegadoDelComite = (a: Actor, comiteId: string | undefined) =>
  a.rol === "DELEGADO" && !!a.delegacion && !!comiteId && a.delegacion.comiteId === comiteId;

/** Devuelve true si el actor puede hacer la acción sobre el recurso. */
export function puede(a: Actor | null, accion: Accion, r: Recurso = {}): boolean {
  if (!a) return false;
  const superadmin = a.rol === "SUPERADMIN";
  switch (accion) {
    case "comite.ver":
      return esOrg(a) || esMesaDe(a, r.comiteId) || esDelegadoDelComite(a, r.comiteId);
    case "comite.verMesa":
      return esOrg(a) || esMesaDe(a, r.comiteId);
    case "delegacion.ver":
      if (!r.delegacionId || !r.comiteId) return false;
      return esOrg(a) || esMesaDe(a, r.comiteId) || esDelegadoDe(a, r);
    case "organizacion.ver":
      return esOrg(a);

    case "sala.gestionar":
    case "plazo.gestionar":
    case "prorroga.otorgar":
    case "nota.moderar":
      // El comité organizador ve el detalle en solo lectura; solo el superadmin puede intervenir.
      return superadmin || esMesaDe(a, r.comiteId);
    case "puntaje.editar":
      return superadmin || esMesaDe(a, r.comiteId) || (a.rol === "ORGANIZADOR" && a.area === "ACADEMICO" && !!r.comiteId);
    case "amonestacion.ver":
      return superadmin || esMesaDe(a, r.comiteId) || (a.rol === "ORGANIZADOR" && (a.area === "SECRETARIA_GENERAL" || a.area === "ACADEMICO"));
    case "documento.descargarTodos":
      return esOrg(a) || esMesaDe(a, r.comiteId);

    case "documento.subir":
    case "palabra.pedir":
    case "voto.emitir":
    case "nota.enviar":
      // Solo el propio delegado, por su delegación.
      return esDelegadoDe(a, r);
    case "documento.descargar":
      if (!r.comiteId || !r.delegacionId) return false;
      return esOrg(a) || esMesaDe(a, r.comiteId) || esDelegadoDe(a, r);

    case "organizacion.gestionar":
      return esOrg(a);
    case "cuentas.organizadores":
      return superadmin;
  }
}

/**
 * Lanza ErrorPermiso si no puede. Un delegado que pide algo de otro comité recibe 404 (no se le confirma
 * que el recurso exista); el resto recibe 403.
 */
export function assertPuede(a: Actor | null, accion: Accion, r: Recurso = {}): asserts a is Actor {
  if (!a) throw new ErrorPermiso("Tu sesión terminó. Vuelve a ingresar.", 403);
  if (puede(a, accion, r)) return;
  const ajeno =
    (r.comiteId && a.rol === "DELEGADO" && a.delegacion?.comiteId !== r.comiteId) ||
    ((a.rol === "PRESIDENCIA" || a.rol === "VICEPRESIDENCIA") && r.comiteId && !a.comitesMesa.includes(r.comiteId));
  throw new ErrorPermiso(ajeno ? "No encontrado." : "No tienes permiso para hacer esto.", ajeno ? 404 : 403);
}

/** Roles que el comité organizador puede invitar (los organizadores solo los crea el superadmin). */
export function rolesQuePuedeInvitar(a: Actor): Rol[] {
  if (a.rol === "SUPERADMIN") return ["ORGANIZADOR", "PRESIDENCIA", "VICEPRESIDENCIA", "DELEGADO"];
  if (a.rol === "ORGANIZADOR") return ["PRESIDENCIA", "VICEPRESIDENCIA", "DELEGADO"];
  return [];
}
