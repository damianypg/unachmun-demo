/**
 * "Sesión" de la demo: no hay contraseñas. Se guarda qué cuenta eligió la persona en la pantalla de entrada.
 * Cada pestaña recuerda la suya (sessionStorage), así se puede tener la mesa en una pestaña y un delegado en otra.
 * Una pestaña nueva (por ejemplo la pantalla de la sala) usa la última cuenta elegida.
 */
import { leer, mutar } from "./db";
import type { Actor } from "@/lib/f2/permisos";

export type Yo = Actor & { nombre: string; correo: string; sesionId: string };

const CLAVE = "unachmun-demo:cuenta";

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Ruta interna con el basePath de GitHub Pages (para window.location y <img>). */
export const conBase = (ruta: string) => `${BASE}${ruta}`;

export function cuentaElegida(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(CLAVE) ?? window.localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

export function elegirCuenta(usuarioId: string | null) {
  try {
    if (usuarioId) {
      window.sessionStorage.setItem(CLAVE, usuarioId);
      window.localStorage.setItem(CLAVE, usuarioId);
    } else {
      window.sessionStorage.removeItem(CLAVE);
      window.localStorage.removeItem(CLAVE);
    }
  } catch {
    /* sin almacenamiento */
  }
}

/** Arma el actor igual que obtenerActor() del servidor real, desde los datos de la demo. */
export function actorDe(usuarioId: string | null): Yo | null {
  if (!usuarioId) return null;
  const db = leer();
  const u = db.usuarios.find((x) => x.id === usuarioId);
  if (!u || !u.activo) return null;
  const del = db.delegaciones.find((x) => x.delegadoId === u.id);
  return {
    id: u.id,
    nombre: u.nombre,
    correo: u.correo,
    rol: u.rol,
    area: u.area,
    comitesMesa: u.rol === "PRESIDENCIA" || u.rol === "VICEPRESIDENCIA" ? db.mesa.filter((m) => m.usuarioId === u.id).map((m) => m.comiteId) : [],
    delegacion: u.rol === "DELEGADO" && del ? { id: del.id, comiteId: del.comiteId } : null,
    sesionId: "demo",
  };
}

export const yoActual = () => actorDe(cuentaElegida());

/** El delegado entró a la sesión con su cuenta: la mesa lo ve «En línea» (la asistencia la marca la mesa). */
export function marcarConexion(usuarioId: string) {
  mutar((db) => {
    const d = db.delegaciones.find((x) => x.delegadoId === usuarioId);
    if (d) d.conectadaEn = new Date().toISOString();
  });
}

/** Página de inicio según el rol (igual que inicioPara del servidor). */
export function inicioPara(a: Actor) {
  if (a.rol === "SUPERADMIN" || a.rol === "ORGANIZADOR") return "/plataforma/organizador";
  if (a.rol === "DELEGADO") return "/plataforma/delegado";
  const comite = a.comitesMesa[0];
  return comite ? `/plataforma/comite/${comite}` : "/";
}
