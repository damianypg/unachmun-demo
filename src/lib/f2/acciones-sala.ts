/**
 * Acciones de la sala (versión demo de src/lib/f2/acciones-sala.ts). Mismas reglas que el servidor real,
 * aplicadas en el navegador sobre los datos de ejemplo. Cada acción es "todo o nada" (ver mutar()).
 */
import { mutar, nuevoId, registrar, type DB, type Escena, type Momento, type Mocion, type Sala, type Sentido, type TipoMocion, type Mayoria } from "@/demo/db";
import { ErrorUso } from "@/demo/errores";
import type { Yo } from "@/demo/sesion";
import { assertPuede } from "./permisos";
import { resultadoVotacion, validarVoto } from "./calculos";
import { DURACION_GENERAL_SEG, detalleTiempos, estadoDe, nombreMocion, usaLista } from "./sala";
import { plano } from "./paises";

export type AccionSala =
  | { accion: "momento"; momento: Momento }
  | { accion: "sesion.iniciar" }
  | { accion: "sesion.terminar" }
  | { accion: "sesion.abrirDebate" }
  | { accion: "asistencia.todos"; estado: "P" | "PV" | null }
  | { accion: "adhoc.intervenir"; usuarioId: string; nombre: string; iso: string }
  | { accion: "adhoc.reemplazar"; usuarioId: string; delegacionId: string }
  | { accion: "adhoc.retirar"; delegacionId: string }
  | { accion: "orador.subir"; turnoId: string }
  | { accion: "orador.replica"; delegacionId: string }
  | { accion: "crono.sumar"; segundos: number }
  | { accion: "pantalla"; presentando?: boolean; escena?: Escena; aviso?: string; notas?: string }
  | { accion: "asistencia"; delegacionId: string; estado: "P" | "PV" | "A" }
  | { accion: "orador.agregar"; delegacionId: string }
  | { accion: "orador.quitar"; turnoId: string }
  | { accion: "orador.siguiente" }
  | { accion: "crono.iniciar" }
  | { accion: "crono.pausar" }
  | { accion: "crono.reiniciar" }
  | { accion: "crono.duracion"; segundos: number }
  | { accion: "ceder"; destino: "MESA" | "PREGUNTAS" | "DELEGACION"; delegacionId?: string }
  | { accion: "solicitud.aprobar"; solicitudId: string }
  | { accion: "solicitud.rechazar"; solicitudId: string }
  | { accion: "mocion.crear"; tipo: TipoMocion; tema?: string | null; propuestaPorId?: string | null; duracionSeg?: number | null; tiempoPorOradorSeg?: number | null; mayoria: Mayoria }
  | { accion: "mocion.votar"; mocionId: string; deFondo?: boolean; nominal?: boolean }
  | { accion: "mocion.retirar"; mocionId: string }
  | { accion: "votacion.abrir"; titulo: string; mayoria: Mayoria; deFondo: boolean; nominal: boolean }
  | { accion: "votacion.cerrar"; votacionId: string }
  | { accion: "votacion.anular"; votacionId: string }
  | { accion: "voto.manual"; delegacionId: string; sentido: Sentido | null };

const ms = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);

// ── Cronómetros ────────────────────────────────────────────────────────────────────────────────
function pausado(s: Sala, ahora: number) {
  return {
    cronoInicio: null,
    cronoConsumidoMs: s.cronoInicio ? s.cronoConsumidoMs + (ahora - ms(s.cronoInicio)) : s.cronoConsumidoMs,
    caucusInicio: null,
    caucusConsumidoMs: s.caucusInicio ? s.caucusConsumidoMs + (ahora - ms(s.caucusInicio)) : s.caucusConsumidoMs,
  };
}

function cerrarTurno(db: DB, s: Sala, ahora: number) {
  const t = s.turnoActualId ? db.turnos.find((x) => x.id === s.turnoActualId && x.estado === "HABLANDO") : null;
  if (t) Object.assign(t, { estado: "TERMINADO", fin: new Date(ahora).toISOString() });
  return { turnoActualId: null, cronoInicio: null, cronoConsumidoMs: 0, caucusInicio: null, caucusConsumidoMs: pausado(s, ahora).caucusConsumidoMs };
}

function listaActiva(db: DB, comiteId: string, momento: Momento) {
  const l = db.listas.filter((x) => x.comiteId === comiteId && x.activa && x.momento === momento).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn))[0];
  if (l) return l;
  const nueva = { id: nuevoId(db, "l"), comiteId, momento, activa: true, creadaEn: new Date().toISOString() };
  db.listas.push(nueva);
  return nueva;
}

function aplicarMomento(db: DB, s: Sala, momento: Momento, ahora: number, mocion?: Mocion | null): Partial<Sala> {
  const base: Partial<Sala> = { ...cerrarTurno(db, s, ahora), momento };
  if (momento === "VOTACION" && s.momento !== "VOTACION") base.momentoPrevio = s.momento;
  if (momento === "DEBATE_GENERAL" || momento === "ANTEPROYECTOS") return { ...base, mocionActivaId: null, caucusDuracionSeg: null, caucusConsumidoMs: 0, cronoDuracionSeg: s.momento === "DEBATE_GENERAL" || s.momento === "ANTEPROYECTOS" ? s.cronoDuracionSeg : DURACION_GENERAL_SEG };
  if (momento === "CAUCUS_MODERADO") {
    for (const l of db.listas) if (l.comiteId === s.comiteId && l.momento === "CAUCUS_MODERADO" && l.activa) l.activa = false;
    db.listas.push({ id: nuevoId(db, "l"), comiteId: s.comiteId, momento: "CAUCUS_MODERADO", activa: true, creadaEn: new Date(ahora).toISOString() });
    return { ...base, mocionActivaId: mocion?.id ?? null, caucusDuracionSeg: mocion?.duracionSeg ?? 600, caucusConsumidoMs: 0, cronoDuracionSeg: mocion?.tiempoPorOradorSeg ?? 60 };
  }
  if (momento === "CAUCUS_SIMPLE") {
    return { ...base, mocionActivaId: mocion?.id ?? null, caucusDuracionSeg: null, caucusConsumidoMs: 0, cronoDuracionSeg: mocion?.duracionSeg ?? 600 };
  }
  return { ...base, caucusDuracionSeg: null, caucusConsumidoMs: 0 };
}

const hayAbierta = (db: DB, comiteId: string) => db.votaciones.some((v) => v.comiteId === comiteId && v.estado === "ABIERTA");

/** Ejecuta una acción de la mesa. Permisos, pertenencia al comité y reglas, igual que en el servidor. */
export function ejecutarAccion(yo: Yo, comiteId: string, a: AccionSala) {
  assertPuede(yo, "sala.gestionar", { comiteId });
  mutar((db) => {
    const s = db.salas.find((x) => x.comiteId === comiteId)!;
    const ahora = Date.now();
    const ahoraIso = new Date(ahora).toISOString();
    const sesion = s.sesionActualId ? db.sesiones.find((x) => x.id === s.sesionActualId) : null;
    const sesionAbierta = sesion && !sesion.fin ? sesion : null;
    const log = (accion: string, detalle?: Record<string, unknown>) => registrar(db, { usuarioId: yo.id, comiteId, accion, detalle });
    const delegacionDelComite = (id: string | null | undefined) => {
      const d = db.delegaciones.find((x) => x.id === id);
      if (!d || d.comiteId !== comiteId) throw new ErrorUso("No encontrado.", 404);
      return d;
    };
    const actualizar = (data: Partial<Sala>) => Object.assign(s, data);

    switch (a.accion) {
      case "momento": {
        if (s.momento === "VOTACION" && a.momento !== "VOTACION" && hayAbierta(db, comiteId)) {
          throw new ErrorUso("Hay una votación abierta: ciérrala o anúlala antes de cambiar de momento.", 409);
        }
        if (a.momento === s.momento) return;
        if (!sesionAbierta && a.momento !== "ASISTENCIA") throw new ErrorUso("Inicia una sesión para empezar.", 409);
        const de = s.momento;
        actualizar(aplicarMomento(db, s, a.momento, ahora));
        log("sala.momento", { de, a: a.momento });
        return;
      }
      case "sesion.iniciar": {
        if (sesionAbierta) throw new ErrorUso(`La sesión ${sesionAbierta.numero} sigue en curso.`, 409);
        const numero = Math.max(0, ...db.sesiones.filter((x) => x.comiteId === comiteId).map((x) => x.numero)) + 1;
        const nueva = { id: nuevoId(db, "s"), comiteId, numero, inicio: ahoraIso, fin: null };
        db.sesiones.push(nueva);
        actualizar({ ...aplicarMomento(db, s, "ASISTENCIA", ahora), sesionActualId: nueva.id });
        log("sesion.iniciada", { numero });
        return;
      }
      case "sesion.terminar": {
        if (!sesionAbierta) throw new ErrorUso("No hay una sesión en curso.", 409);
        if (hayAbierta(db, comiteId)) throw new ErrorUso("Cierra la votación abierta antes de terminar la sesión.", 409);
        sesionAbierta.fin = ahoraIso;
        actualizar(aplicarMomento(db, s, "ASISTENCIA", ahora));
        for (const p of db.solicitudes) if (p.comiteId === comiteId && p.estado === "PENDIENTE") p.estado = "RETIRADA";
        log("sesion.terminada", { numero: sesionAbierta.numero });
        return;
      }
      case "sesion.abrirDebate": {
        if (!sesionAbierta) throw new ErrorUso("Inicia una sesión para empezar.", 409);
        const filas = db.asistencias.filter((x) => x.sesionId === sesionAbierta.id);
        const cuentan = new Set(db.delegaciones.filter((d) => d.comiteId === comiteId && !d.sinVoto).map((d) => d.id));
        const presentes = filas.filter((x) => x.estado !== "A" && cuentan.has(x.delegacionId)).length;
        if (!presentes) throw new ErrorUso("Marca al menos a una persona presente.", 409);
        for (const d of db.delegaciones) {
          if (d.comiteId === comiteId && !filas.some((x) => x.delegacionId === d.id)) db.asistencias.push({ id: nuevoId(db, "a"), sesionId: sesionAbierta.id, delegacionId: d.id, estado: "A", hora: ahoraIso });
        }
        actualizar(aplicarMomento(db, s, "DEBATE_GENERAL", ahora));
        log("sala.debate_abierto", { sesion: sesionAbierta.numero, presentes });
        return;
      }
      case "asistencia.todos": {
        if (!sesionAbierta) throw new ErrorUso("Inicia una sesión para tomar asistencia.", 409);
        db.asistencias = db.asistencias.filter((x) => x.sesionId !== sesionAbierta.id);
        if (a.estado) {
          for (const d of db.delegaciones) {
            if (d.comiteId === comiteId) db.asistencias.push({ id: nuevoId(db, "a"), sesionId: sesionAbierta.id, delegacionId: d.id, estado: d.sinVoto ? "P" : a.estado, hora: ahoraIso });
          }
        }
        log("asistencia", { delegacion: "Todas", estado: a.estado ?? "sin marcar", sesion: sesionAbierta.numero });
        return;
      }
      case "adhoc.intervenir":
      case "adhoc.reemplazar": {
        if (!sesionAbierta) throw new ErrorUso("Inicia una sesión antes de sumar un adhoc.", 409);
        const u = db.usuarios.find((x) => x.id === a.usuarioId && x.adhoc && x.activo);
        if (!u) throw new ErrorUso("Elige a un adhoc.");
        if (db.delegaciones.some((x) => x.delegadoId === u.id)) throw new ErrorUso(`${u.nombre} ya está en un comité.`, 409);
        const presente = (delegacionId: string) => {
          const fila = db.asistencias.find((x) => x.sesionId === sesionAbierta.id && x.delegacionId === delegacionId);
          if (fila) Object.assign(fila, { estado: "P", hora: ahoraIso });
          else db.asistencias.push({ id: nuevoId(db, "a"), sesionId: sesionAbierta.id, delegacionId, estado: "P", hora: ahoraIso });
        };
        if (a.accion === "adhoc.reemplazar") {
          const d = delegacionDelComite(a.delegacionId);
          if (d.adhoc || d.reemplaza) throw new ErrorUso(`${d.nombre} ya tiene un adhoc.`, 409);
          if (estadoDe(db, sesionAbierta.id, d.id) !== "A") throw new ErrorUso(`${d.nombre} está presente: solo se reemplaza a quien no vino.`, 409);
          Object.assign(d, { reemplaza: { titularId: d.delegadoId }, delegadoId: u.id, conectadaEn: null });
          presente(d.id);
          log("adhoc.reemplaza", { adhoc: u.nombre, delegacion: d.nombre });
          return;
        }
        const nombre = a.nombre.trim();
        if (nombre.length < 2) throw new ErrorUso("Elige un país.");
        const suyas = db.delegaciones.filter((x) => x.comiteId === comiteId);
        if (suyas.some((x) => (a.iso && x.codigoIso === a.iso) || plano(x.nombre) === plano(nombre))) throw new ErrorUso(`${nombre} ya está en este comité.`, 409);
        const nueva = { id: `${comiteId}-${nuevoId(db, "x")}`, comiteId, nombre, codigoIso: a.iso || null, orden: Math.max(0, ...suyas.map((x) => x.orden)) + 1, delegadoId: u.id, adhoc: true, sinVoto: true };
        db.delegaciones.push(nueva);
        presente(nueva.id);
        log("adhoc.interviene", { adhoc: u.nombre, delegacion: nombre });
        return;
      }
      case "adhoc.retirar": {
        const d = delegacionDelComite(a.delegacionId);
        const adhoc = db.usuarios.find((x) => x.id === d.delegadoId)?.nombre;
        if (d.reemplaza) {
          Object.assign(d, { delegadoId: d.reemplaza.titularId, reemplaza: null, conectadaEn: null });
          log("adhoc.retirado", { adhoc, delegacion: d.nombre });
          return;
        }
        if (!d.adhoc) throw new ErrorUso("Esa delegación no es de un adhoc.", 409);
        const turno = s.turnoActualId ? db.turnos.find((x) => x.id === s.turnoActualId) : null;
        if (turno?.delegacionId === d.id) actualizar(cerrarTurno(db, s, ahora));
        for (const t of db.turnos) if (t.delegacionId === d.id && t.estado === "EN_ESPERA") Object.assign(t, { estado: "QUITADO", fin: ahoraIso });
        for (const n of db.notas) if ((n.deId === d.id || n.paraId === d.id) && n.estado === "PENDIENTE") Object.assign(n, { estado: "RECHAZADA", motivo: "El adhoc se retiró", moderadaEn: ahoraIso });
        db.asistencias = db.asistencias.filter((x) => x.delegacionId !== d.id);
        db.solicitudes = db.solicitudes.filter((x) => x.delegacionId !== d.id);
        db.puntajes = db.puntajes.filter((x) => x.delegacionId !== d.id);
        db.mociones.forEach((m) => { if (m.propuestaPorId === d.id) m.propuestaPorId = null; });
        db.delegaciones = db.delegaciones.filter((x) => x.id !== d.id);
        log("adhoc.retirado", { adhoc, delegacion: d.nombre });
        return;
      }
      case "asistencia": {
        if (!sesionAbierta) throw new ErrorUso("Inicia una sesión para tomar asistencia.", 409);
        const d = delegacionDelComite(a.delegacionId);
        if (d.sinVoto && a.estado === "PV") throw new ErrorUso(`${d.nombre} no vota: márcala presente.`, 409);
        const fila = db.asistencias.find((x) => x.sesionId === sesionAbierta.id && x.delegacionId === d.id);
        if (fila) Object.assign(fila, { estado: a.estado, hora: ahoraIso });
        else db.asistencias.push({ id: nuevoId(db, "a"), sesionId: sesionAbierta.id, delegacionId: d.id, estado: a.estado, hora: ahoraIso });
        log("asistencia", { delegacion: d.nombre, estado: a.estado, sesion: sesionAbierta.numero });
        return;
      }
      case "orador.agregar": {
        if (!usaLista(s.momento)) throw new ErrorUso("Ahora no hay lista de oradores.", 409);
        const d = delegacionDelComite(a.delegacionId);
        if (estadoDe(db, sesionAbierta?.id ?? null, d.id) === "A") throw new ErrorUso(`${d.nombre} está ausente.`, 409);
        const lista = listaActiva(db, comiteId, s.momento);
        if (db.turnos.some((t) => t.listaId === lista.id && t.delegacionId === d.id && (t.estado === "EN_ESPERA" || t.estado === "HABLANDO"))) {
          throw new ErrorUso(`${d.nombre} ya está en la lista.`, 409);
        }
        const max = Math.max(0, ...db.turnos.filter((t) => t.listaId === lista.id).map((t) => t.orden));
        db.turnos.push({ id: nuevoId(db, "t"), listaId: lista.id, delegacionId: d.id, orden: max + 1, estado: "EN_ESPERA", cesion: null, cedidoAId: null, inicio: null, fin: null });
        for (const p of db.solicitudes) if (p.comiteId === comiteId && p.delegacionId === d.id && p.estado === "PENDIENTE") p.estado = "APROBADA";
        return;
      }
      case "orador.quitar": {
        const t = db.turnos.find((x) => x.id === a.turnoId);
        const l = t ? db.listas.find((x) => x.id === t.listaId) : null;
        if (!t || l?.comiteId !== comiteId) throw new ErrorUso("No encontrado.", 404);
        Object.assign(t, { estado: "QUITADO", fin: ahoraIso });
        return;
      }
      case "orador.subir": {
        const t = db.turnos.find((x) => x.id === a.turnoId && x.estado === "EN_ESPERA");
        const l = t ? db.listas.find((x) => x.id === t.listaId) : null;
        if (!t || l?.comiteId !== comiteId) throw new ErrorUso("No encontrado.", 404);
        const antes = db.turnos.filter((x) => x.listaId === t.listaId && x.estado === "EN_ESPERA" && x.orden < t.orden).sort((x, y) => y.orden - x.orden)[0];
        if (antes) [antes.orden, t.orden] = [t.orden, antes.orden];
        return;
      }
      case "orador.replica": {
        if (!usaLista(s.momento)) throw new ErrorUso("Ahora no hay lista de oradores.", 409);
        const d = delegacionDelComite(a.delegacionId);
        if (estadoDe(db, sesionAbierta?.id ?? null, d.id) === "A") throw new ErrorUso(`${d.nombre} está ausente.`, 409);
        const lista = listaActiva(db, comiteId, s.momento);
        const espera = db.turnos.filter((t) => t.listaId === lista.id && t.estado === "EN_ESPERA");
        const primero = Math.min(1, ...espera.map((t) => t.orden)) - 1;
        db.turnos.push({ id: nuevoId(db, "t"), listaId: lista.id, delegacionId: d.id, orden: primero, estado: "EN_ESPERA", cesion: null, cedidoAId: null, inicio: null, fin: null, replica: true });
        log("orador.replica", { delegacion: d.nombre });
        return;
      }
      case "orador.siguiente": {
        if (!usaLista(s.momento)) throw new ErrorUso("No hay lista de oradores en este momento.", 409);
        const lista = listaActiva(db, comiteId, s.momento);
        const sig = db.turnos.filter((t) => t.listaId === lista.id && t.estado === "EN_ESPERA").sort((x, y) => x.orden - y.orden)[0];
        const cierre = cerrarTurno(db, s, ahora);
        if (!sig) throw new ErrorUso("La lista de oradores está vacía.", 409);
        Object.assign(sig, { estado: "HABLANDO", inicio: ahoraIso });
        actualizar({ ...cierre, turnoActualId: sig.id });
        return;
      }
      case "crono.iniciar": {
        if (s.cronoInicio) return;
        if (s.momento === "ASISTENCIA" || s.momento === "VOTACION") throw new ErrorUso("El cronómetro se usa durante el debate.", 409);
        if (s.momento !== "CAUCUS_SIMPLE" && !s.turnoActualId) throw new ErrorUso("Primero llama al siguiente orador.", 409);
        actualizar({ cronoInicio: ahoraIso, caucusInicio: s.caucusDuracionSeg ? ahoraIso : null });
        return;
      }
      case "crono.pausar":
        actualizar(pausado(s, ahora));
        return;
      case "crono.reiniciar":
        actualizar({ cronoInicio: null, cronoConsumidoMs: 0, caucusInicio: null, caucusConsumidoMs: pausado(s, ahora).caucusConsumidoMs });
        return;
      case "crono.sumar":
        if (!Number.isInteger(a.segundos) || a.segundos < 5 || a.segundos > 120) throw new ErrorUso("Datos no válidos.");
        if (!s.turnoActualId && s.momento !== "CAUCUS_SIMPLE") throw new ErrorUso("No hay nadie con la palabra.", 409);
        // Se descuenta de lo consumido: así no cambia el tiempo por orador de los siguientes.
        actualizar({
          cronoConsumidoMs: Math.min(pausado(s, ahora).cronoConsumidoMs, s.cronoDuracionSeg * 1000) - a.segundos * 1000,
          cronoInicio: s.cronoInicio ? ahoraIso : null,
        });
        return;
      case "pantalla": {
        if (a.escena && !["EN_VIVO", "QR", "AVISO", "RECESO"].includes(a.escena)) throw new ErrorUso("Datos no válidos.");
        if (a.aviso !== undefined) s.aviso = a.aviso.slice(0, 400);
        if (a.notas !== undefined) s.notas = a.notas.slice(0, 5000);
        if (a.escena) s.escena = a.escena;
        if (a.presentando !== undefined && a.presentando !== s.presentando) {
          s.presentando = a.presentando;
          log(a.presentando ? "pantalla.abierta" : "pantalla.cerrada");
        }
        return;
      }
      case "crono.duracion":
        if (s.momento !== "DEBATE_GENERAL" && s.momento !== "ANTEPROYECTOS") throw new ErrorUso("El tiempo por orador del caucus lo fija la moción.", 409);
        if (!Number.isInteger(a.segundos) || a.segundos < 10 || a.segundos > 900) throw new ErrorUso("Datos no válidos.");
        actualizar({ cronoDuracionSeg: a.segundos });
        log("sala.tiempo_orador", { segundos: a.segundos });
        return;
      case "ceder": {
        const t = s.turnoActualId ? db.turnos.find((x) => x.id === s.turnoActualId) : null;
        if (!t || t.estado !== "HABLANDO") throw new ErrorUso("No hay nadie en el estrado.", 409);
        if (a.destino === "PREGUNTAS") {
          t.cesion = "PREGUNTAS";
          return;
        }
        if (a.destino === "MESA") {
          t.cesion = "MESA";
          actualizar(cerrarTurno(db, s, ahora));
          return;
        }
        if (!a.delegacionId) throw new ErrorUso("Elige la delegación que recibe el tiempo.");
        const d = delegacionDelComite(a.delegacionId);
        if (d.id === t.delegacionId) throw new ErrorUso("No puede cederse el tiempo a sí misma.");
        if (estadoDe(db, sesionAbierta?.id ?? null, d.id) === "A") throw new ErrorUso(`${d.nombre} está ausente.`, 409);
        const p = pausado(s, ahora);
        const quedaSeg = Math.max(5, Math.ceil((s.cronoDuracionSeg * 1000 - p.cronoConsumidoMs) / 1000));
        Object.assign(t, { estado: "TERMINADO", fin: ahoraIso, cesion: "DELEGACION", cedidoAId: d.id });
        const nuevo = { id: nuevoId(db, "t"), listaId: t.listaId, delegacionId: d.id, orden: t.orden, estado: "HABLANDO" as const, cesion: null, cedidoAId: null, inicio: ahoraIso, fin: null };
        db.turnos.push(nuevo);
        actualizar({ ...p, turnoActualId: nuevo.id, cronoConsumidoMs: 0, cronoDuracionSeg: quedaSeg });
        log("orador.cesion", { a: d.nombre, segundos: quedaSeg });
        return;
      }
      case "solicitud.aprobar":
      case "solicitud.rechazar": {
        const sol = db.solicitudes.find((x) => x.id === a.solicitudId);
        if (!sol || sol.comiteId !== comiteId) throw new ErrorUso("No encontrado.", 404);
        if (sol.estado !== "PENDIENTE") return;
        if (a.accion === "solicitud.aprobar") {
          if (!usaLista(s.momento)) throw new ErrorUso("Ahora no hay lista de oradores.", 409);
          const lista = listaActiva(db, comiteId, s.momento);
          const ya = db.turnos.some((t) => t.listaId === lista.id && t.delegacionId === sol.delegacionId && (t.estado === "EN_ESPERA" || t.estado === "HABLANDO"));
          if (!ya) {
            const max = Math.max(0, ...db.turnos.filter((t) => t.listaId === lista.id).map((t) => t.orden));
            db.turnos.push({ id: nuevoId(db, "t"), listaId: lista.id, delegacionId: sol.delegacionId, orden: max + 1, estado: "EN_ESPERA", cesion: null, cedidoAId: null, inicio: null, fin: null });
          }
        }
        sol.estado = a.accion === "solicitud.aprobar" ? "APROBADA" : "RECHAZADA";
        return;
      }
      case "mocion.crear": {
        if (a.propuestaPorId) delegacionDelComite(a.propuestaPorId);
        if (a.tipo === "CAUCUS_MODERADO" && (!a.duracionSeg || !a.tiempoPorOradorSeg)) throw new ErrorUso("Un caucus moderado necesita duración total y tiempo por orador.");
        if (a.tipo === "CAUCUS_SIMPLE" && !a.duracionSeg) throw new ErrorUso("Un caucus simple necesita duración total.");
        const m: Mocion = {
          id: nuevoId(db, "mo"), comiteId, tipo: a.tipo, tema: a.tema?.trim() || null, propuestaPorId: a.propuestaPorId ?? null,
          duracionSeg: a.duracionSeg ?? null, tiempoPorOradorSeg: a.tiempoPorOradorSeg ?? null, mayoria: a.mayoria, estado: "PROPUESTA", creadaEn: ahoraIso,
        };
        db.mociones.push(m);
        log("mocion.propuesta", { id: m.id, tipo: a.tipo, tema: m.tema });
        return;
      }
      case "mocion.retirar": {
        const m = db.mociones.find((x) => x.id === a.mocionId);
        if (!m || m.comiteId !== comiteId) throw new ErrorUso("No encontrado.", 404);
        m.estado = "RETIRADA";
        log("mocion.retirada", { id: m.id });
        return;
      }
      case "mocion.votar":
      case "votacion.abrir": {
        if (!sesionAbierta) throw new ErrorUso("Inicia una sesión antes de votar.", 409);
        if (hayAbierta(db, comiteId)) throw new ErrorUso("Ya hay una votación abierta.", 409);
        const base = { id: nuevoId(db, "v"), comiteId, estado: "ABIERTA" as const, abiertaEn: ahoraIso, cerradaEn: null, aprobada: null, favor: null, contra: null, abstencion: null, presentes: null };
        if (a.accion === "mocion.votar") {
          const m = db.mociones.find((x) => x.id === a.mocionId);
          if (!m || m.comiteId !== comiteId) throw new ErrorUso("No encontrado.", 404);
          if (m.estado !== "PROPUESTA") throw new ErrorUso("Esa moción ya se votó o se retiró.", 409);
          const propone = m.propuestaPorId ? db.delegaciones.find((x) => x.id === m.propuestaPorId) : null;
          m.estado = "EN_VOTACION";
          db.votaciones.push({
            ...base, mocionId: m.id, mayoria: m.mayoria, deFondo: a.deFondo ?? (m.tipo === "VOTACION_RESOLUCION" || m.tipo === "ENMIENDA"), nominal: a.nominal ?? false,
            titulo: `${nombreMocion(m.tipo)}${propone ? ` de ${propone.nombre}` : ""}${m.tema ? ` sobre ${m.tema.charAt(0).toLocaleLowerCase("es")}${m.tema.slice(1)}` : ""}`,
            detalle: detalleTiempos(m.duracionSeg, m.tiempoPorOradorSeg) || null,
          });
        } else {
          const titulo = a.titulo.trim();
          if (titulo.length < 3) throw new ErrorUso("Datos no válidos.");
          db.votaciones.push({ ...base, mocionId: null, titulo, detalle: null, mayoria: a.mayoria, deFondo: a.deFondo, nominal: a.nominal });
        }
        actualizar(aplicarMomento(db, s, "VOTACION", ahora));
        log("votacion.abierta", { titulo: db.votaciones.at(-1)!.titulo });
        return;
      }
      case "votacion.cerrar":
      case "votacion.anular": {
        const v = db.votaciones.find((x) => x.id === a.votacionId);
        if (!v || v.comiteId !== comiteId) throw new ErrorUso("No encontrado.", 404);
        if (v.estado !== "ABIERTA") throw new ErrorUso("La votación ya está cerrada.", 409);
        const m = v.mocionId ? db.mociones.find((x) => x.id === v.mocionId) : null;
        if (a.accion === "votacion.anular") {
          Object.assign(v, { estado: "ANULADA", cerradaEn: ahoraIso });
          if (m) m.estado = "PROPUESTA";
          log("votacion.anulada", { titulo: v.titulo });
          return;
        }
        const asis = sesionAbierta ? db.asistencias.filter((x) => x.sesionId === sesionAbierta.id) : [];
        const sinVoto = new Set(db.delegaciones.filter((x) => x.comiteId === comiteId && x.sinVoto).map((x) => x.id));
        const presentes = new Set(asis.filter((x) => x.estado !== "A" && !sinVoto.has(x.delegacionId)).map((x) => x.delegacionId));
        const votos = db.votos.filter((x) => x.votacionId === v.id && presentes.has(x.delegacionId)).map((x) => x.sentido);
        const r = resultadoVotacion(v.mayoria, presentes.size, votos);
        Object.assign(v, { estado: "CERRADA", cerradaEn: ahoraIso, aprobada: r.aprobada, favor: r.favor, contra: r.contra, abstencion: r.abstencion, presentes: presentes.size });
        log("votacion.cerrada", { titulo: v.titulo, aprobada: r.aprobada, favor: r.favor, contra: r.contra, abstencion: r.abstencion, presentes: presentes.size });
        if (m) m.estado = r.aprobada ? "APROBADA" : "RECHAZADA";
        if (m && r.aprobada && (m.tipo === "CAUCUS_MODERADO" || m.tipo === "CAUCUS_SIMPLE")) {
          actualizar(aplicarMomento(db, s, m.tipo, ahora, m));
        } else if (m && r.aprobada && m.tipo === "SUSPENSION" && sesionAbierta) {
          sesionAbierta.fin = ahoraIso;
          actualizar(aplicarMomento(db, s, "ASISTENCIA", ahora));
        } else if (!(m && r.aprobada && m.tipo === "CIERRE_DEBATE")) {
          actualizar(aplicarMomento(db, s, s.momentoPrevio === "ANTEPROYECTOS" ? "ANTEPROYECTOS" : "DEBATE_GENERAL", ahora));
        }
        return;
      }
      case "voto.manual": {
        const v = db.votaciones.find((x) => x.comiteId === comiteId && x.estado === "ABIERTA");
        if (!v) throw new ErrorUso("No hay una votación abierta.", 409);
        const d = delegacionDelComite(a.delegacionId);
        if (d.sinVoto) throw new ErrorUso(`${d.nombre} no vota.`, 409);
        if (a.sentido === null) {
          db.votos = db.votos.filter((x) => !(x.votacionId === v.id && x.delegacionId === d.id));
          return;
        }
        const err = validarVoto(estadoDe(db, sesionAbierta?.id ?? null, d.id), a.sentido, v.deFondo);
        if (err) throw new ErrorUso(err.replace("Tu delegación", d.nombre), 409);
        const voto = db.votos.find((x) => x.votacionId === v.id && x.delegacionId === d.id);
        if (voto) Object.assign(voto, { sentido: a.sentido, actualizadoEn: ahoraIso });
        else db.votos.push({ id: nuevoId(db, "vt"), votacionId: v.id, delegacionId: d.id, sentido: a.sentido, actualizadoEn: ahoraIso });
        log("voto.manual", { votacion: v.titulo, delegacion: d.nombre, sentido: a.sentido });
        return;
      }
    }
  });
}

// ── Acciones del delegado ──────────────────────────────────────────────────────────────────────

/** Levantar o bajar el cartel (pedir la palabra) y salir de la lista. Solo por su propia delegación. */
export function accionPalabra(yo: Yo, accion: "levantar" | "bajar" | "salir") {
  const del = yo.delegacion;
  assertPuede(yo, "palabra.pedir", { comiteId: del?.comiteId, delegacionId: del?.id });
  const { id: delegacionId, comiteId } = del!;
  mutar((db) => {
    const s = db.salas.find((x) => x.comiteId === comiteId);
    const sesion = s?.sesionActualId ? db.sesiones.find((x) => x.id === s.sesionActualId) : null;
    if (accion === "levantar") {
      if (!s || !sesion || sesion.fin) throw new ErrorUso("No hay una sesión en curso.", 409);
      if (!usaLista(s.momento)) throw new ErrorUso("Ahora no se está armando la lista de oradores.", 409);
      if (estadoDe(db, sesion.id, delegacionId) === "A") throw new ErrorUso("Tu delegación figura como ausente. Avísale a la mesa.", 409);
      if (db.solicitudes.some((p) => p.comiteId === comiteId && p.delegacionId === delegacionId && p.estado === "PENDIENTE")) return;
      const lista = db.listas.filter((l) => l.comiteId === comiteId && l.activa && l.momento === s.momento).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn))[0];
      if (lista && db.turnos.some((t) => t.listaId === lista.id && t.delegacionId === delegacionId && (t.estado === "EN_ESPERA" || t.estado === "HABLANDO"))) {
        throw new ErrorUso("Ya estás en la lista de oradores.", 409);
      }
      db.solicitudes.push({ id: nuevoId(db, "p"), comiteId, delegacionId, estado: "PENDIENTE", creadaEn: new Date().toISOString() });
    } else if (accion === "bajar") {
      for (const p of db.solicitudes) if (p.comiteId === comiteId && p.delegacionId === delegacionId && p.estado === "PENDIENTE") p.estado = "RETIRADA";
    } else {
      const listas = new Set(db.listas.filter((l) => l.comiteId === comiteId && l.activa).map((l) => l.id));
      for (const t of db.turnos) if (listas.has(t.listaId) && t.delegacionId === delegacionId && t.estado === "EN_ESPERA") Object.assign(t, { estado: "QUITADO", fin: new Date().toISOString() });
    }
  });
}

/** Voto del delegado: solo presentes, PV sin abstención en votaciones de fondo, se puede cambiar hasta el cierre. */
export function votar(yo: Yo, votacionId: string, sentido: Sentido) {
  return mutar((db) => {
    const v = db.votaciones.find((x) => x.id === votacionId);
    if (!v) throw new ErrorUso("No encontrado.", 404);
    const del = yo.delegacion;
    assertPuede(yo, "voto.emitir", { comiteId: v.comiteId, delegacionId: del?.id });
    if (v.estado !== "ABIERTA") throw new ErrorUso("La votación ya está cerrada.", 409);
    if (db.delegaciones.find((x) => x.id === del!.id)?.sinVoto) throw new ErrorUso("Tu puesto no vota.", 409);
    const s = db.salas.find((x) => x.comiteId === v.comiteId);
    const sesion = s?.sesionActualId ? db.sesiones.find((x) => x.id === s.sesionActualId) : null;
    const estado = sesion && !sesion.fin ? estadoDe(db, sesion.id, del!.id) : null;
    const err = validarVoto(estado, sentido, v.deFondo);
    if (err) throw new ErrorUso(err, 409);
    const ahora = new Date().toISOString();
    const voto = db.votos.find((x) => x.votacionId === v.id && x.delegacionId === del!.id);
    if (voto) Object.assign(voto, { sentido, actualizadoEn: ahora });
    else db.votos.push({ id: nuevoId(db, "vt"), votacionId: v.id, delegacionId: del!.id, sentido, actualizadoEn: ahora });
    registrar(db, { usuarioId: yo.id, comiteId: v.comiteId, accion: "voto.emitido", detalle: { votacionId } });
    return ahora;
  });
}
