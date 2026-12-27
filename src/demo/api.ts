/**
 * API falsa de la demo. Las pantallas siguen llamando a fetch("/api/…") como en la web real; aquí se
 * intercepta esa llamada y se responde desde el navegador con la misma forma JSON ({ ok, error, … }).
 * No se envía nada a ningún servidor, no hay correos ni archivos reales.
 */
import { leer, MESA, mutar, nuevoId, registrar, type Amonestacion, type DB } from "./db";
import { ErrorUso } from "./errores";
import { yoActual, type Yo } from "./sesion";
import { descargar } from "./descargas";
import { assertPuede, ErrorPermiso, puede, rolesQuePuedeInvitar, type Rol } from "@/lib/f2/permisos";
import { accionPalabra, ejecutarAccion, votar, type AccionSala } from "@/lib/f2/acciones-sala";
import { estadoSala } from "@/lib/f2/sala";
import { cuentaDe, VERBALES_POR_ESCRITA } from "@/lib/f2/amonestaciones";
import { estadoDelegado } from "@/lib/f2/delegado";
import { CRITERIOS, MAX_PUNTAJE } from "@/lib/f2/puntajes";
import { desdeLocal, fechaLarga } from "@/lib/f2/fechas";

type Cuerpo = Record<string, unknown>;
type Manejador = (args: { yo: Yo; p: Record<string, string>; cuerpo: Cuerpo; url: URL }) => Cuerpo | void;

const noEncontrado = () => new ErrorPermiso("No encontrado.", 404);
const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Fecha de un formulario (hora de Ecuador) o ISO. */
function fecha(v: unknown) {
  const s = texto(v);
  const d = /[zZ]|[+-]\d{2}:?\d{2}$/.test(s) ? new Date(s) : desdeLocal(s);
  if (!d || Number.isNaN(d.getTime())) throw new ErrorUso("Fecha no válida.");
  return d;
}

/** Mensajes y enmiendas se cierran mientras se vota. */
function assertMensajesAbiertos(db: DB, comiteId: string) {
  if (db.salas.find((s) => s.comiteId === comiteId)?.momento === "VOTACION") throw new ErrorUso("Los mensajes están cerrados mientras se vota.", 409);
}

const RUTAS: [string, string, Manejador][] = [
  // ── Sala (mesa) ──
  ["POST", "/api/comites/:id/sala", ({ yo, p, cuerpo }) => {
    if (!leer().comites.some((c) => c.id === p.id)) throw noEncontrado();
    ejecutarAccion(yo, p.id!, cuerpo as AccionSala);
    return { estado: estadoSala(p.id!, "mesa") };
  }],
  ["GET", "/api/comites/:id/estado", ({ yo, p, url }) => {
    if (!leer().comites.some((c) => c.id === p.id)) throw noEncontrado();
    // La proyección se abre en otra pestaña: en la demo no exige cuenta.
    const proyeccion = url.searchParams.get("vista") === "proyeccion";
    if (!proyeccion) assertPuede(yo, "comite.verMesa", { comiteId: p.id });
    return { estado: estadoSala(p.id!, proyeccion ? "proyeccion" : "mesa"), gestiona: puede(yo, "sala.gestionar", { comiteId: p.id }) };
  }],

  // ── Delegado ──
  ["GET", "/api/delegado/estado", ({ yo }) => ({ estado: estadoDelegado(yo) })],
  ["POST", "/api/delegado/palabra", ({ yo, cuerpo }) => {
    const accion = cuerpo.accion;
    if (accion !== "levantar" && accion !== "bajar" && accion !== "salir") throw new ErrorUso("Datos no válidos.");
    accionPalabra(yo, accion);
  }],
  ["POST", "/api/delegado/voto", ({ yo, cuerpo }) => {
    const s = cuerpo.sentido;
    if (s !== "FAVOR" && s !== "CONTRA" && s !== "ABSTENCION") throw new ErrorUso("Datos no válidos.");
    return { hora: votar(yo, texto(cuerpo.votacionId), s) };
  }],

  // ── Notas diplomáticas ──
  ["POST", "/api/notas", ({ yo, cuerpo }) => {
    const de = yo.delegacion;
    assertPuede(yo, "nota.enviar", { comiteId: de?.comiteId, delegacionId: de?.id });
    const t = texto(cuerpo.texto);
    if (!t) throw new ErrorUso("Escribe la nota.");
    if (t.length > 1000) throw new ErrorUso("La nota es demasiado larga.");
    return mutar((db) => {
      assertMensajesAbiertos(db, de!.comiteId);
      if (cuerpo.paraId === MESA) {
        const id = nuevoId(db, "n"), ahora = new Date().toISOString();
        db.notas.push({ id, comiteId: de!.comiteId, deId: de!.id, paraId: MESA, texto: t, estado: "ENTREGADA", creadaEn: ahora, moderadaEn: ahora, leidaEn: null });
        return { id };
      }
      const para = db.delegaciones.find((x) => x.id === cuerpo.paraId);
      if (!para || para.comiteId !== de!.comiteId) throw noEncontrado();
      if (para.id === de!.id) throw new ErrorUso("No puedes escribirte a ti mismo.");
      const id = nuevoId(db, "n");
      db.notas.push({ id, comiteId: de!.comiteId, deId: de!.id, paraId: para.id, texto: t, estado: "PENDIENTE", creadaEn: new Date().toISOString(), moderadaEn: null, leidaEn: null });
      return { id };
    });
  }],
  ["POST", "/api/notas/leidas", ({ yo }) => {
    const d = yo.delegacion;
    assertPuede(yo, "delegacion.ver", { comiteId: d?.comiteId, delegacionId: d?.id });
    return mutar((db) => {
      let marcadas = 0;
      for (const n of db.notas) if (n.paraId === d!.id && n.estado === "ENTREGADA" && !n.leidaEn) { n.leidaEn = new Date().toISOString(); marcadas++; }
      return { marcadas };
    });
  }],
  ["POST", "/api/notas/:id/moderar", ({ yo, p, cuerpo }) => {
    mutar((db) => {
      const nota = db.notas.find((n) => n.id === p.id);
      if (!nota) throw noEncontrado();
      assertPuede(yo, "nota.moderar", { comiteId: nota.comiteId });
      if (nota.estado !== "PENDIENTE") throw new ErrorUso("Esa nota ya fue moderada.", 409);
      assertMensajesAbiertos(db, nota.comiteId);
      const entregar = cuerpo.decision === "ENTREGAR";
      const motivo = texto(cuerpo.motivo).slice(0, 200);
      if (!entregar && !motivo) throw new ErrorUso("Elige el motivo del rechazo.");
      Object.assign(nota, { estado: entregar ? "ENTREGADA" : "RECHAZADA", moderadaEn: new Date().toISOString(), motivo: entregar ? null : motivo });
      registrar(db, { usuarioId: yo.id, comiteId: nota.comiteId, accion: entregar ? "nota.entregada" : "nota.rechazada", detalle: { notaId: nota.id, motivo: entregar ? null : motivo } });
    });
  }],
  // La mesa responde a quien le escribió
  ["POST", "/api/notas/:id/responder", ({ yo, p, cuerpo }) => {
    const t = texto(cuerpo.texto).slice(0, 1000);
    if (!t) throw new ErrorUso("Escribe la respuesta.");
    mutar((db) => {
      const nota = db.notas.find((n) => n.id === p.id);
      if (!nota || nota.paraId !== MESA) throw noEncontrado();
      assertPuede(yo, "nota.moderar", { comiteId: nota.comiteId });
      if (!db.delegaciones.some((d) => d.id === nota.deId)) throw new ErrorUso("Esa persona ya no está en el comité.", 409);
      const ahora = new Date().toISOString();
      nota.respondidaEn = ahora;
      db.notas.push({ id: nuevoId(db, "n"), comiteId: nota.comiteId, deId: MESA, paraId: nota.deId, texto: t, estado: "ENTREGADA", creadaEn: ahora, moderadaEn: ahora, leidaEn: null });
    });
  }],

  // ── Enmiendas ──
  ["POST", "/api/enmiendas", ({ yo, cuerpo }) => {
    const de = yo.delegacion;
    assertPuede(yo, "nota.enviar", { comiteId: de?.comiteId, delegacionId: de?.id });
    const tipo = cuerpo.tipo;
    const clausula = texto(cuerpo.clausula).slice(0, 120), t = texto(cuerpo.texto).slice(0, 1000);
    if (tipo !== "AGREGAR" && tipo !== "MODIFICAR" && tipo !== "ELIMINAR") throw new ErrorUso("Elige qué hace la enmienda.");
    if (!clausula) throw new ErrorUso("Escribe qué cláusula cambia.");
    if (!t && tipo !== "ELIMINAR") throw new ErrorUso("Escribe el texto de la enmienda.");
    return mutar((db) => {
      if (db.salas.find((s) => s.comiteId === de!.comiteId)?.momento !== "ANTEPROYECTOS") throw new ErrorUso("Las enmiendas se abren en la etapa de anteproyectos.", 409);
      const id = nuevoId(db, "e");
      db.enmiendas.push({ id, comiteId: de!.comiteId, deId: de!.id, tipo, clausula, texto: t, estado: "PENDIENTE", motivo: null, creadaEn: new Date().toISOString(), revisadaEn: null });
      registrar(db, { usuarioId: yo.id, comiteId: de!.comiteId, accion: "enmienda.presentada", detalle: { clausula } });
      return { id };
    });
  }],
  ["POST", "/api/enmiendas/:id/revisar", ({ yo, p, cuerpo }) => {
    mutar((db) => {
      const e = db.enmiendas.find((x) => x.id === p.id);
      if (!e) throw noEncontrado();
      assertPuede(yo, "nota.moderar", { comiteId: e.comiteId });
      if (e.estado !== "PENDIENTE") throw new ErrorUso("Esa enmienda ya fue revisada.", 409);
      if (db.salas.find((s) => s.comiteId === e.comiteId)?.momento !== "ANTEPROYECTOS") throw new ErrorUso("Las enmiendas se revisan en la etapa de anteproyectos.", 409);
      const admitir = cuerpo.decision === "ADMITIR";
      const motivo = texto(cuerpo.motivo).slice(0, 200);
      if (!admitir && !motivo) throw new ErrorUso("Elige el motivo.");
      const ahora = new Date().toISOString();
      Object.assign(e, { estado: admitir ? "ADMITIDA" : "DEVUELTA", motivo: admitir ? null : motivo, revisadaEn: ahora });
      // Una enmienda admitida pasa a la lista de mociones, lista para votarse.
      if (admitir) {
        const propone = db.delegaciones.some((d) => d.id === e.deId) ? e.deId : null;
        db.mociones.push({ id: nuevoId(db, "mo"), comiteId: e.comiteId, tipo: "ENMIENDA", tema: e.clausula, propuestaPorId: propone, duracionSeg: null, tiempoPorOradorSeg: null, mayoria: "SIMPLE", estado: "PROPUESTA", creadaEn: ahora });
      }
      registrar(db, { usuarioId: yo.id, comiteId: e.comiteId, accion: admitir ? "enmienda.admitida" : "enmienda.devuelta", detalle: { clausula: e.clausula, motivo: admitir ? null : motivo } });
    });
  }],

  // ── Amonestaciones ──
  ["POST", "/api/comites/:id/amonestaciones", ({ yo, p, cuerpo }) => {
    assertPuede(yo, "sala.gestionar", { comiteId: p.id });
    const tipo = cuerpo.tipo;
    const motivo = texto(cuerpo.motivo).slice(0, 120), detalle = texto(cuerpo.detalle).slice(0, 1000) || null;
    if (tipo !== "VERBAL" && tipo !== "ESCRITA") throw new ErrorUso("Elige si es verbal o escrita.");
    if (!motivo) throw new ErrorUso("Elige el motivo.");
    if (!detalle && (tipo === "ESCRITA" || motivo === "Otro")) throw new ErrorUso("Escribe qué pasó.");
    return mutar((db) => {
      const del = db.delegaciones.find((x) => x.id === cuerpo.delegacionId);
      if (!del || del.comiteId !== p.id) throw noEncontrado();
      const persona = db.usuarios.find((u) => u.id === del.delegadoId);
      const quien = del.delegadoId ?? del.id;
      const sala = db.salas.find((s) => s.comiteId === p.id);
      const base = {
        comiteId: p.id!, delegacionId: del.id, pais: del.nombre, codigoIso: del.codigoIso, usuarioId: del.delegadoId, persona: persona?.nombre ?? del.nombre,
        sesion: db.sesiones.find((s) => s.id === sala?.sesionActualId)?.numero ?? null, creadaEn: new Date().toISOString(),
      };
      const nueva: Amonestacion = { ...base, id: nuevoId(db, "w"), tipo, motivo, detalle, automatica: false };
      db.amonestaciones.push(nueva);
      registrar(db, { usuarioId: yo.id, comiteId: p.id, accion: "amonestacion", detalle: { delegacion: del.nombre, persona: base.persona, tipo: tipo === "VERBAL" ? "verbal" : "escrita", motivo } });
      const escala = tipo === "VERBAL" && cuentaDe(db.amonestaciones, p.id!, quien).verbales === 0;
      if (escala) {
        db.amonestaciones.push({ ...base, id: nuevoId(db, "w"), tipo: "ESCRITA", motivo: `Acumuló ${VERBALES_POR_ESCRITA} verbales`, detalle: null, automatica: true });
        registrar(db, { usuarioId: null, comiteId: p.id, accion: "amonestacion", detalle: { delegacion: del.nombre, persona: base.persona, tipo: "escrita", motivo: `Acumuló ${VERBALES_POR_ESCRITA} verbales` } });
      }
      return { escala };
    });
  }],

  // ── Puntajes ──
  ["POST", "/api/comites/:id/puntajes", ({ yo, p, cuerpo }) => {
    assertPuede(yo, "puntaje.editar", { comiteId: p.id });
    const criterio = String(cuerpo.criterio);
    const valor = cuerpo.valor as number | null;
    if (!(CRITERIOS as readonly string[]).includes(criterio)) throw new ErrorUso("Datos no válidos.");
    if (valor !== null && (!Number.isInteger(valor) || valor < 0 || valor > MAX_PUNTAJE)) throw new ErrorUso(`El puntaje va de 0 a ${MAX_PUNTAJE}.`);
    mutar((db) => {
      const del = db.delegaciones.find((x) => x.id === cuerpo.delegacionId);
      if (!del || del.comiteId !== p.id) throw noEncontrado();
      const anterior = db.puntajes.find((x) => x.delegacionId === del.id && x.criterio === criterio);
      if (valor === null) db.puntajes = db.puntajes.filter((x) => x !== anterior);
      else if (anterior) Object.assign(anterior, { valor, actualizadoEn: new Date().toISOString() });
      else db.puntajes.push({ id: nuevoId(db, "pt"), comiteId: p.id!, delegacionId: del.id, criterio, valor, actualizadoEn: new Date().toISOString() });
      registrar(db, { usuarioId: yo.id, comiteId: p.id, accion: "puntaje.editado", detalle: { delegacion: del.nombre, criterio, de: anterior?.valor ?? null, a: valor } });
    });
  }],

  // ── Plazos y documentos ──
  ["POST", "/api/comites/:id/plazos", ({ yo, p, cuerpo }) => {
    assertPuede(yo, "plazo.gestionar", { comiteId: p.id });
    const titulo = texto(cuerpo.titulo);
    if (titulo.length < 3) throw new ErrorUso("Escribe el nombre del documento.");
    const cierre = fecha(cuerpo.cierre).toISOString();
    return mutar((db) => {
      const id = nuevoId(db, "pl");
      db.plazos.push({ id, comiteId: p.id!, titulo, cierre, maxBytes: 5 * 1024 * 1024 });
      registrar(db, { usuarioId: yo.id, comiteId: p.id, accion: "plazo.creado", detalle: { titulo, cierre } });
      return { id };
    });
  }],
  ["POST", "/api/plazos/:id", ({ yo, p, cuerpo }) => {
    mutar((db) => {
      const plazo = db.plazos.find((x) => x.id === p.id);
      if (!plazo) throw noEncontrado();
      assertPuede(yo, "plazo.gestionar", { comiteId: plazo.comiteId });
      const anterior = plazo.cierre;
      if (cuerpo.titulo !== undefined) plazo.titulo = texto(cuerpo.titulo) || plazo.titulo;
      if (cuerpo.cierre !== undefined) plazo.cierre = fecha(cuerpo.cierre).toISOString();
      registrar(db, { usuarioId: yo.id, comiteId: plazo.comiteId, accion: "plazo.editado", detalle: { titulo: plazo.titulo, cierreAnterior: anterior, cierreNuevo: plazo.cierre } });
    });
  }],
  ["POST", "/api/plazos/:id/prorroga", ({ yo, p, cuerpo }) => {
    mutar((db) => {
      const plazo = db.plazos.find((x) => x.id === p.id);
      if (!plazo) throw noEncontrado();
      assertPuede(yo, "prorroga.otorgar", { comiteId: plazo.comiteId });
      const del = db.delegaciones.find((x) => x.id === cuerpo.delegacionId);
      if (!del || del.comiteId !== plazo.comiteId) throw noEncontrado();
      const motivo = texto(cuerpo.motivo);
      if (motivo.length < 5) throw new ErrorUso("Escribe el motivo de la prórroga.");
      const nuevo = fecha(cuerpo.nuevoCierre);
      if (nuevo.getTime() <= Date.now()) throw new ErrorUso("La prórroga tiene que terminar en el futuro.");
      if (nuevo.getTime() <= new Date(plazo.cierre).getTime()) throw new ErrorUso("La prórroga tiene que terminar después del cierre general.");
      const ahora = new Date().toISOString();
      const pr = db.prorrogas.find((x) => x.plazoId === plazo.id && x.delegacionId === del.id);
      if (pr) Object.assign(pr, { nuevoCierre: nuevo.toISOString(), motivo, creadaEn: ahora });
      else db.prorrogas.push({ id: nuevoId(db, "pr"), plazoId: plazo.id, delegacionId: del.id, nuevoCierre: nuevo.toISOString(), motivo, creadaEn: ahora });
      registrar(db, { usuarioId: yo.id, comiteId: plazo.comiteId, accion: "prorroga.otorgada", detalle: { plazo: plazo.titulo, delegacion: del.nombre, nuevoCierre: nuevo.toISOString(), motivo } });
    });
  }],
  ["POST", "/api/plazos/:id/recordar", ({ yo, p, cuerpo }) => {
    return mutar((db) => {
      const plazo = db.plazos.find((x) => x.id === p.id);
      if (!plazo) throw noEncontrado();
      if (yo.rol === "ORGANIZADOR") assertPuede(yo, "organizacion.gestionar");
      else assertPuede(yo, "plazo.gestionar", { comiteId: plazo.comiteId });
      const pendientes = db.delegaciones.filter(
        (d) => d.comiteId === plazo.comiteId && d.delegadoId && (!cuerpo.delegacionId || d.id === cuerpo.delegacionId) && !db.documentos.some((x) => x.plazoId === plazo.id && x.delegacionId === d.id),
      );
      // En la demo no se envían correos: solo queda en la bitácora.
      registrar(db, { usuarioId: yo.id, comiteId: plazo.comiteId, accion: "plazo.recordatorio", detalle: { plazo: plazo.titulo, enviados: pendientes.length, nota: "demo: sin correo real" } });
      return { enviados: pendientes.length };
    });
  }],
  ["POST", "/api/plazos/:id/documento", ({ yo, p, cuerpo }) => {
    // Cuerpo armado por el componente Subir: { nombre, tamano, esPdf }
    const nombre = texto(cuerpo.nombre) || "documento.pdf";
    const tamano = Number(cuerpo.tamano) || 0;
    const r = mutar((db) => {
      const plazo = db.plazos.find((x) => x.id === p.id);
      if (!plazo) throw noEncontrado();
      const delegacionId = yo.delegacion?.id;
      assertPuede(yo, "documento.subir", { comiteId: plazo.comiteId, delegacionId });
      const prorroga = db.prorrogas.find((x) => x.plazoId === plazo.id && x.delegacionId === delegacionId);
      const cierre = prorroga?.nuevoCierre ?? plazo.cierre;
      if (new Date().toISOString() > cierre) {
        db.intentos.push({ id: nuevoId(db, "f"), plazoId: plazo.id, delegacionId: delegacionId!, intentadoEn: new Date().toISOString() });
        registrar(db, { usuarioId: yo.id, comiteId: plazo.comiteId, accion: "documento.fuera_de_plazo", detalle: { plazo: plazo.titulo, tamano } });
        return { fuera: fechaLarga(cierre) };
      }
      if (!cuerpo.esPdf) throw new ErrorUso("El archivo no es un PDF válido.", 415);
      if (tamano > plazo.maxBytes) throw new ErrorUso(`El archivo pesa más de ${Math.round(plazo.maxBytes / 1024 / 1024)} MB.`, 413);
      const version = db.documentos.filter((x) => x.plazoId === plazo.id && x.delegacionId === delegacionId).length + 1;
      const id = nuevoId(db, "doc");
      const subidoEn = new Date().toISOString();
      // Solo se guardan el nombre y el tamaño: el archivo no sale del navegador ni se conserva.
      db.documentos.push({ id, plazoId: plazo.id, delegacionId: delegacionId!, version, nombreOriginal: nombre.slice(0, 255), tamano, subidoEn });
      registrar(db, { usuarioId: yo.id, comiteId: plazo.comiteId, accion: "documento.subido", detalle: { plazo: plazo.titulo, version, tamano } });
      return { id, version, subidoEn };
    });
    if ("fuera" in r) throw new ErrorUso(`El plazo cerró el ${r.fuera}. Tu intento quedó registrado.`, 403, { fueraDePlazo: true });
    return r;
  }],

  // ── Comité organizador ──
  ["POST", "/api/org/asignar", ({ yo, cuerpo }) => {
    assertPuede(yo, "organizacion.gestionar");
    mutar((db) => {
      const del = db.delegaciones.find((x) => x.id === cuerpo.delegacionId);
      if (!del) throw noEncontrado();
      const usuario = cuerpo.usuarioId ? db.usuarios.find((u) => u.id === cuerpo.usuarioId) : null;
      if (cuerpo.usuarioId && !usuario) throw noEncontrado();
      if (usuario && usuario.rol !== "DELEGADO") throw new ErrorUso("Solo se asignan cuentas de delegado.");
      const anterior = del.delegadoId;
      if (usuario) for (const x of db.delegaciones) if (x.delegadoId === usuario.id) x.delegadoId = null;
      del.delegadoId = usuario?.id ?? null;
      registrar(db, { usuarioId: yo.id, comiteId: del.comiteId, accion: "delegado.asignado", detalle: { delegacion: del.nombre, usuarioId: usuario?.id ?? null, anterior } });
    });
  }],
  ["POST", "/api/org/delegaciones/:id", ({ yo, p, cuerpo }) => {
    assertPuede(yo, "organizacion.gestionar");
    const iso = cuerpo.codigoIso === undefined ? undefined : texto(cuerpo.codigoIso).toLowerCase();
    if (iso && !/^[a-z]{2}$/.test(iso)) throw new ErrorUso("Código de país de 2 letras (pa, fr…).");
    mutar((db) => {
      const del = db.delegaciones.find((x) => x.id === p.id);
      if (!del) throw noEncontrado();
      const antes = del.nombre;
      if (cuerpo.nombre !== undefined) del.nombre = texto(cuerpo.nombre) || del.nombre;
      if (iso !== undefined) del.codigoIso = iso || null;
      registrar(db, { usuarioId: yo.id, comiteId: del.comiteId, accion: "delegacion.editada", detalle: { antes, nombre: del.nombre, iso: del.codigoIso } });
    });
  }],
  ["POST", "/api/org/comites/:id/delegaciones", ({ yo, p, cuerpo }) => {
    assertPuede(yo, "organizacion.gestionar");
    const nombre = texto(cuerpo.nombre);
    const iso = texto(cuerpo.codigoIso).toLowerCase();
    if (nombre.length < 2) throw new ErrorUso("Escribe el nombre del país o cargo.", 400, { campos: [{ campo: "nombre", error: "Escribe el nombre del país o cargo." }] });
    if (iso && !/^[a-z]{2}$/.test(iso)) throw new ErrorUso("Código de país de 2 letras (pa, fr…).", 400, { campos: [{ campo: "codigoIso", error: "Código de país de 2 letras (pa, fr…)." }] });
    return mutar((db) => {
      if (!db.comites.some((c) => c.id === p.id)) throw noEncontrado();
      if (db.delegaciones.some((d) => d.comiteId === p.id && d.nombre.toLowerCase() === nombre.toLowerCase())) throw new ErrorUso(`${nombre} ya está en este comité.`, 409);
      const orden = Math.max(0, ...db.delegaciones.filter((d) => d.comiteId === p.id).map((d) => d.orden)) + 1;
      const id = `${p.id}-${nuevoId(db, "d")}`;
      db.delegaciones.push({ id, comiteId: p.id!, nombre, codigoIso: iso || null, orden, delegadoId: null });
      registrar(db, { usuarioId: yo.id, comiteId: p.id, accion: "delegacion.creada", detalle: { nombre, iso: iso || null } });
      return { id };
    });
  }],
  ["POST", "/api/org/personas", ({ yo, cuerpo }) => {
    assertPuede(yo, "organizacion.gestionar");
    const nombre = texto(cuerpo.nombre);
    const correo = texto(cuerpo.correo).toLowerCase();
    const rol = cuerpo.rol as Rol;
    if (nombre.length < 3) throw new ErrorUso("Escribe el nombre completo.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new ErrorUso("Correo no válido.");
    if (!rolesQuePuedeInvitar(yo).includes(rol)) assertPuede(yo, "cuentas.organizadores");
    if (rol === "ORGANIZADOR" && !cuerpo.area) throw new ErrorUso("Elige el área del comité organizador.");
    if ((rol === "PRESIDENCIA" || rol === "VICEPRESIDENCIA") && !cuerpo.comiteId) throw new ErrorUso("Elige el comité de la mesa.");
    if (rol === "DELEGADO" && !cuerpo.delegacionId) throw new ErrorUso("Elige la delegación (país o cargo).");
    return mutar((db) => {
      if (db.usuarios.some((u) => u.correo === correo)) throw new ErrorUso(`Ya existe una cuenta con el correo ${correo}.`, 409);
      const id = nuevoId(db, "u-");
      const ahora = new Date().toISOString();
      db.usuarios.push({ id, nombre, correo, rol, area: rol === "ORGANIZADOR" ? (cuerpo.area as never) : null, activo: true, activada: false, creadoEn: ahora });
      if ((rol === "PRESIDENCIA" || rol === "VICEPRESIDENCIA") && cuerpo.comiteId) {
        if (!db.comites.some((c) => c.id === cuerpo.comiteId)) throw new ErrorUso("El comité no existe.", 404);
        db.mesa.push({ id: nuevoId(db, "m"), usuarioId: id, comiteId: String(cuerpo.comiteId), cargo: rol });
      }
      if (rol === "DELEGADO") {
        const del = db.delegaciones.find((d) => d.id === cuerpo.delegacionId);
        if (!del) throw new ErrorUso("La delegación no existe.", 404);
        if (del.delegadoId) throw new ErrorUso(`${del.nombre} ya tiene un delegado asignado.`, 409);
        del.delegadoId = id;
      }
      db.invitaciones.push({ id: nuevoId(db, "i"), usuarioId: id, creadaEn: ahora, expiraEn: new Date(Date.now() + 72 * 3600_000).toISOString() });
      registrar(db, { usuarioId: yo.id, accion: "persona.invitada", detalle: { usuarioId: id, rol, nota: "demo: sin correo real" } });
      // En la demo no se envía el correo; se informa como enviado para mostrar el flujo.
      return { usuarioId: id, enviado: true };
    });
  }],
  ["POST", "/api/org/personas/csv", () => {
    throw new ErrorUso("En la demo no se cargan archivos CSV. En la plataforma real, cada fila crea una cuenta y envía su invitación.");
  }],
  ["POST", "/api/org/personas/:id", ({ yo, p, cuerpo }) => {
    assertPuede(yo, "organizacion.gestionar");
    mutar((db) => {
      const u = db.usuarios.find((x) => x.id === p.id);
      if (!u) throw noEncontrado();
      if (u.rol === "ORGANIZADOR" || u.rol === "SUPERADMIN") assertPuede(yo, "cuentas.organizadores");
      if (u.id === yo.id) throw new ErrorUso("No puedes cambiar tu propia cuenta desde aquí.");
      if (typeof cuerpo.activo === "boolean" && cuerpo.activo !== u.activo) {
        u.activo = cuerpo.activo;
        registrar(db, { usuarioId: yo.id, accion: u.activo ? "cuenta.reactivada" : "cuenta.desactivada", detalle: { usuarioId: u.id } });
      }
    });
  }],
  ["POST", "/api/org/personas/:id/reenviar", ({ yo, p }) => {
    assertPuede(yo, "organizacion.gestionar");
    mutar((db) => {
      const u = db.usuarios.find((x) => x.id === p.id);
      if (!u) throw noEncontrado();
      if (u.activada) throw new ErrorUso(`${u.nombre} ya activó su cuenta.`, 409);
      db.invitaciones.push({ id: nuevoId(db, "i"), usuarioId: u.id, creadaEn: new Date().toISOString(), expiraEn: new Date(Date.now() + 72 * 3600_000).toISOString() });
      registrar(db, { usuarioId: yo.id, accion: "invitacion.reenviada", detalle: { usuarioId: u.id, nota: "demo: sin correo real" } });
    });
  }],
  ["POST", "/api/org/invitaciones/reenviar", ({ yo }) => {
    assertPuede(yo, "organizacion.gestionar");
    return mutar((db) => {
      const pendientes = db.usuarios.filter((u) => u.activo && !u.activada && (puede(yo, "cuentas.organizadores") || ["PRESIDENCIA", "VICEPRESIDENCIA", "DELEGADO"].includes(u.rol)));
      for (const u of pendientes) {
        db.invitaciones.push({ id: nuevoId(db, "i"), usuarioId: u.id, creadaEn: new Date().toISOString(), expiraEn: new Date(Date.now() + 72 * 3600_000).toISOString() });
        registrar(db, { usuarioId: yo.id, accion: "invitacion.reenviada", detalle: { usuarioId: u.id, nota: "demo: sin correo real" } });
      }
      return { enviados: pendientes.length, total: pendientes.length };
    });
  }],

  // ── Sesión ──
  ["POST", "/api/auth/salir", () => {}],
];

function coincidir(patron: string, ruta: string) {
  const a = patron.split("/"), b = ruta.replace(/\/$/, "").split("/");
  if (a.length !== b.length) return null;
  const p: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.startsWith(":")) p[a[i]!.slice(1)] = decodeURIComponent(b[i]!);
    else if (a[i] !== b[i]) return null;
  }
  return p;
}

/** Responde una petición a /api/… como lo haría el servidor real. */
export function responder(metodo: string, url: URL, cuerpo: Cuerpo): { status: number; json: Cuerpo } {
  try {
    for (const [m, patron, fn] of RUTAS) {
      if (m !== metodo) continue;
      const p = coincidir(patron, url.pathname);
      if (!p) continue;
      const yo = yoActual();
      // La proyección se abre sola en otra pestaña: no necesita cuenta.
      const publica = patron === "/api/comites/:id/estado" || patron === "/api/auth/salir";
      if (!yo && !publica) return { status: 401, json: { ok: false, error: "Tu sesión terminó. Vuelve a ingresar." } };
      const r = fn({ yo: yo as Yo, p, cuerpo, url }) ?? {};
      return { status: 200, json: { ok: true, ...r } };
    }
    return { status: 404, json: { ok: false, error: "No encontrado." } };
  } catch (e) {
    if (e instanceof ErrorPermiso) return { status: e.status, json: { ok: false, error: e.message } };
    if (e instanceof ErrorUso) return { status: e.status, json: { ok: false, error: e.message, ...e.extra } };
    console.error("[demo]", e);
    return { status: 500, json: { ok: false, error: "Algo salió mal en la demo. Inténtalo de nuevo." } };
  }
}

let instalada = false;
/** Reemplaza window.fetch para las rutas /api/… y deja pasar todo lo demás. */
export function instalarApi() {
  if (instalada || typeof window === "undefined") return;
  instalada = true;
  const original = window.fetch.bind(window);
  window.fetch = async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const href = typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) return original(entrada, init);
    const metodo = (init?.method ?? "GET").toUpperCase();
    let cuerpo: Cuerpo = {};
    if (typeof init?.body === "string") {
      try {
        cuerpo = JSON.parse(init.body) as Cuerpo;
      } catch {
        return new Response(JSON.stringify({ ok: false, error: "Formato de petición no válido." }), { status: 400 });
      }
    }
    await new Promise((r) => setTimeout(r, 60)); // un poco de latencia, como en la red
    const r = responder(metodo, url, cuerpo);
    return new Response(JSON.stringify(r.json), { status: r.status, headers: { "Content-Type": "application/json" } });
  };

  // Enlaces de descarga (<a href="/api/…">): exportaciones CSV, PDF y ZIP se generan aquí mismo.
  document.addEventListener(
    "click",
    (ev) => {
      const a = (ev.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const url = new URL(a.href, window.location.origin);
      if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) return;
      ev.preventDefault();
      descargar(url, yoActual());
    },
    true,
  );
}
