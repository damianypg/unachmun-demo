/**
 * Fechas de la plataforma: en la base de datos todo es UTC (timestamptz); se muestra en America/Guayaquil.
 * Ecuador continental está en UTC-5 todo el año (sin horario de verano).
 * Sin dependencias: se usa en el servidor y en componentes cliente.
 */
export const ZONA = "America/Guayaquil";
const OFFSET_MS = -5 * 3600_000;

const partes = (d: Date) => {
  const f = new Intl.DateTimeFormat("es-EC", {
    timeZone: ZONA, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(d);
  const v = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  return { diaSemana: v("weekday"), dia: v("day"), mes: v("month"), anio: v("year"), hora: v("hour").replace(/^24$/, "00"), minuto: v("minute"), segundo: v("second") };
};
const mayus = (s: string) => s.charAt(0).toLocaleUpperCase("es") + s.slice(1);

/** "08:30" */
export function hora(d: Date | string) {
  const p = partes(new Date(d));
  return `${p.hora}:${p.minuto}`;
}

/** "00:00:07" */
export function horaSegundos(d: Date | string) {
  const p = partes(new Date(d));
  return `${p.hora}:${p.minuto}:${p.segundo}`;
}

/** "Sábado 6 de marzo a las 23:59" */
export function fechaLarga(d: Date | string) {
  const p = partes(new Date(d));
  return `${mayus(p.diaSemana)} ${p.dia} de ${p.mes} a las ${p.hora}:${p.minuto}`;
}

/** Clave del día en Ecuador ("2026-12-02") para comparar días. */
export function diaClave(d: Date | string) {
  return new Date(new Date(d).getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** "Hoy, 09:40" · "Ayer, 18:02" · "Jue 4 mar, 21:14" */
export function fechaCorta(d: Date | string, ahora: Date = new Date()) {
  const fecha = new Date(d);
  const hoy = diaClave(ahora);
  const ayer = diaClave(new Date(ahora.getTime() - 86400_000));
  const dia = diaClave(fecha);
  if (dia === hoy) return `Hoy, ${hora(fecha)}`;
  if (dia === ayer) return `Ayer, ${hora(fecha)}`;
  const f = new Intl.DateTimeFormat("es-EC", { timeZone: ZONA, weekday: "short", day: "numeric", month: "short" }).formatToParts(fecha);
  const v = (t: string) => (f.find((p) => p.type === t)?.value ?? "").replace(".", "");
  return `${mayus(v("weekday"))} ${v("day")} ${v("month")}, ${hora(fecha)}`;
}

/** Tiempo que falta: "5 h 12 min", "12 min", "40 s", "2 d 3 h". */
export function restante(ms: number) {
  if (ms <= 0) return "Cerrado";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min`;
  return `${s} s`;
}

/** "2026-12-02T23:59" o "2026-12-02T23:59:59" (hora de Ecuador, de un input) → instante UTC. */
export function desdeLocal(texto: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(texto.trim());
  if (!m) return null;
  const [, a, me, d, h, mi, s] = m.map(Number) as number[];
  const utc = Date.UTC(a!, me! - 1, d!, h!, mi!, Number.isNaN(s) ? 0 : s ?? 0) - OFFSET_MS;
  const r = new Date(utc);
  return Number.isNaN(r.getTime()) ? null : r;
}

/** Instante UTC → "2026-12-02T23:59:59" (para un input datetime-local en hora de Ecuador). */
export function aLocal(d: Date | string) {
  return new Date(new Date(d).getTime() + OFFSET_MS).toISOString().slice(0, 19);
}
