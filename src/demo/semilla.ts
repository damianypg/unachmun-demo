/**
 * Datos de ejemplo de la demo (los mismos comités, países y situación del seed de la fase 2).
 * TODOS los nombres de personas son ficticios y los correos usan el dominio reservado `.test`.
 */
import { ESQUEMA, MESA, diaEcuador, type Area, type DB, type EstadoAsistencia } from "./db";

const ROMANOS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
// marca/tokens.css (--comite-N)
const COLORES = ["#0D4F8B", "#12263F", "#4A3A16", "#1B0527", "#1E2B2F", "#0F4C4C", "#12352B", "#000000", "#540303"];

const CONSEJO: [string, string][] = [
  ["China", "cn"], ["Estados Unidos", "us"], ["Francia", "fr"], ["Reino Unido", "gb"], ["Federación de Rusia", "ru"],
  ["Argelia", "dz"], ["Dinamarca", "dk"], ["Grecia", "gr"], ["Pakistán", "pk"], ["Panamá", "pa"],
  ["República de Corea", "kr"], ["Sierra Leona", "sl"], ["Eslovenia", "si"], ["Guyana", "gy"], ["Somalia", "so"],
];
const DELEGADOS_II = [
  "Mateo Andrade", "Camila Torres", "Sebastián Vallejo", "Isabella Cárdenas", "Joaquín Mena", "Daniela Pazmiño",
  "Nicolás Erazo", "Valentina Yépez", "Martín Guamán", "Sofía Robalino", "Emilio Naranjo", "Paula Haro",
  "Diego Villacís", "Renata Ortiz", "Andrés Coronel",
];
const DELEGADOS_I = [
  "Lucía Benítez", "Gabriel Ortega", "Mía Salazar", "Tomás Albán", "Julia Cevallos", "Bruno Vinueza", "Ariana Logroño",
  "Felipe Gallegos", "Antonia Mejía", "Samuel Chávez", "Elena Proaño", "Matías Rivadeneira", "Clara Vásconez",
  "Lucas Moncayo", "Zoe Paredes",
];
const PAISES_GENERAL: [string, string][] = [
  ["Alemania", "de"], ["Argentina", "ar"], ["Brasil", "br"], ["Canadá", "ca"], ["Colombia", "co"], ["Ecuador", "ec"],
  ["Egipto", "eg"], ["España", "es"], ["India", "in"], ["Japón", "jp"], ["México", "mx"], ["Nigeria", "ng"],
  ["Perú", "pe"], ["Sudáfrica", "za"], ["Turquía", "tr"],
];

type DefComite = {
  nombre: string; nivel: "COLEGIO" | "UNIVERSIDAD" | "MIXTO"; tipo: "CONSEJO" | "CORTE" | "CRISIS" | "ORGANISMO"; codigo: string; mesa: [string, string];
  delegaciones: [string, string][];
  /** Solo la CIJ: las delegaciones son personas con su cargo; quien no es juez no vota. */
  personas?: [string, string, boolean][];
};
// Países provisionales para 1984 y el Politburó, hasta tener la lista definitiva.
const PAISES_1984: [string, string][] = [
  ["Alemania", "de"], ["Australia", "au"], ["Canadá", "ca"], ["China", "cn"], ["Estados Unidos", "us"], ["Federación de Rusia", "ru"],
  ["Francia", "fr"], ["India", "in"], ["Japón", "jp"], ["Reino Unido", "gb"],
];
const PAISES_RDA: [string, string][] = [
  ["Alemania", "de"], ["Bulgaria", "bg"], ["Cuba", "cu"], ["Federación de Rusia", "ru"], ["Hungría", "hu"], ["Mongolia", "mn"],
  ["Polonia", "pl"], ["Rumania", "ro"], ["Vietnam", "vn"],
];
const COMITES: DefComite[] = [
  { nombre: "Consejo de Seguridad, colegio", nivel: "COLEGIO", tipo: "CONSEJO", codigo: "C4N8WD", delegaciones: CONSEJO, mesa: ["Martina León", "Pablo Silva"] },
  { nombre: "Consejo de Seguridad, universidad", nivel: "UNIVERSIDAD", tipo: "CONSEJO", codigo: "K7M2QX", delegaciones: CONSEJO, mesa: ["Valeria Ruiz", "Tomás Freire"] },
  {
    nombre: "Corte Internacional de Justicia", nivel: "UNIVERSIDAD", tipo: "CORTE", codigo: "J3T9RP", delegaciones: [], mesa: ["Ana Vela", "Rafael Cueva"],
    personas: [
      ["Elena Montalvo", "Jueza", true], ["Andrés Cevallos", "Juez", true], ["Lucía Arteaga", "Jueza", true], ["Rafael Ordóñez", "Juez", true],
      ["Marcela Jaramillo", "Jueza", true], ["Esteban Rueda", "Juez", true], ["Carolina Vélez", "Abogada, parte demandante", false],
      ["Julián Espinosa", "Abogado, parte demandante", false], ["Natalia Salgado", "Abogada, parte demandada", false], ["Gabriel Bustamante", "Abogado, parte demandada", false],
    ],
  },
  { nombre: "Consejo de Administración Fiduciaria", nivel: "UNIVERSIDAD", tipo: "ORGANISMO", codigo: "F6H2VB", delegaciones: PAISES_GENERAL.slice(0, 12), mesa: ["Luis Paredes", "Carla Mora"] },
  { nombre: "DISEC, mixto", nivel: "MIXTO", tipo: "ORGANISMO", codigo: "D8R5YK", delegaciones: PAISES_GENERAL.slice(0, 13), mesa: ["Andrea Ríos", "Jorge Cando"] },
  { nombre: "OIM, colegio", nivel: "COLEGIO", tipo: "ORGANISMO", codigo: "M2X7GC", delegaciones: PAISES_GENERAL.slice(2, 14), mesa: ["Fernanda Vaca", "Iván Ruiz"] },
  { nombre: "ONUDD", nivel: "UNIVERSIDAD", tipo: "ORGANISMO", codigo: "N9P4TW", delegaciones: PAISES_GENERAL, mesa: ["Diana Alvear", "Raúl Haro"] },
  { nombre: "1984", nivel: "UNIVERSIDAD", tipo: "CRISIS", codigo: "V5B3HN", delegaciones: PAISES_1984, mesa: ["Paula Arellano", "Esteban Cruz"] },
  { nombre: "Politburó de la RDA", nivel: "UNIVERSIDAD", tipo: "CRISIS", codigo: "R7D6QF", delegaciones: PAISES_RDA, mesa: ["Marina Solís", "Óscar Medina"] },
];

// Nombres ficticios para los delegados de los demás comités (se combinan sin repetirse).
const NOMBRES = ["Amelia", "Benjamín", "Carla", "Darío", "Emilia", "Fabián", "Gala", "Hugo", "Irene", "Javier", "Karen", "Leonel", "Mariana"];
const APELLIDOS = ["Acosta", "Bravo", "Cárdenas", "Dávila", "Espín", "Flores", "Guerra", "Hidalgo", "Izurieta", "Jácome", "Lara", "Montes", "Naranjo", "Orozco", "Páez", "Quiroz", "Rosero"];
const ADHOCS = ["Luciana Rojas", "Tomás Beltrán", "Micaela Funes", "Simón Aguirre"];

/** Comité organizador de la demo: personas ficticias. */
const ORGANIZADORES: [string, Area][] = [
  ["Andrés Villamar", "SECRETARIA_GENERAL"],
  ["Carolina Vega", "ACADEMICO"],
  ["Mateo Ibáñez", "LOGISTICA"],
  ["Lucía Rendón", "COMUNICACION"],
];

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "");
const correo = (u: string) => `${u}@ejemplo.test`;
const CRITERIOS = ["Oratoria", "Negociación", "Documentos", "Conocimiento del tema", "Diplomacia"];

/** Hora de hoy en Ecuador (UTC-5) como texto ISO UTC. */
function hoyEcuador(h: number, m: number, s = 0, diasExtra = 0) {
  const ahora = new Date(Date.now() - 5 * 3600_000);
  return new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate() + diasExtra, h + 5, m, s)).toISOString();
}
const hace = (ms: number) => new Date(Date.now() - ms).toISOString();

export function sembrar(): DB {
  const d: DB = {
    esquema: ESQUEMA, dia: diaEcuador(), seq: 0,
    usuarios: [], invitaciones: [], comites: [], delegaciones: [], mesa: [], sesiones: [], salas: [], asistencias: [], listas: [], turnos: [],
    solicitudes: [], mociones: [], votaciones: [], votos: [], plazos: [], prorrogas: [], documentos: [], intentos: [], notas: [], enmiendas: [], amonestaciones: [], puntajes: [], bitacora: [],
  };
  let n = 0;
  let combinado = 0;
  const id = (p: string) => `${p}${(++n).toString(36)}`;
  const activadaHace = hace(3 * 86400_000);

  d.usuarios.push({ id: "u-admin", nombre: "Cuenta de soporte", correo: correo("soporte"), rol: "SUPERADMIN", area: null, activo: true, activada: true, creadoEn: activadaHace });
  for (const [nombre, area] of ORGANIZADORES) {
    d.usuarios.push({ id: `u-${slug(nombre)}`, nombre, correo: correo(slug(nombre)), rol: "ORGANIZADOR", area, activo: true, activada: true, creadoEn: activadaHace });
  }

  for (const nombre of ADHOCS) {
    d.usuarios.push({ id: `u-${slug(nombre)}`, nombre, correo: correo(slug(nombre)), rol: "DELEGADO", area: null, activo: true, activada: true, creadoEn: activadaHace, adhoc: true });
  }

  for (const [i, def] of COMITES.entries()) {
    const numero = i + 1;
    const comiteId = `c${numero}`;
    d.comites.push({ id: comiteId, numero, romano: ROMANOS[i]!, nombre: def.nombre, color: COLORES[i]!, nivel: def.nivel, tipo: def.tipo, totalSesiones: 6, codigo: def.codigo });
    for (const [j, nombre] of def.mesa.entries()) {
      const usuarioId = `u-${slug(nombre)}`;
      const cargo = j === 0 ? "PRESIDENCIA" : "VICEPRESIDENCIA";
      d.usuarios.push({ id: usuarioId, nombre, correo: correo(slug(nombre)), rol: cargo, area: null, activo: true, activada: true, creadoEn: activadaHace });
      d.mesa.push({ id: id("m"), usuarioId, comiteId, cargo });
    }
    if (def.personas) {
      for (const [j, [nombre, cargo, vota]] of def.personas.entries()) {
        const delegadoId = `u-${slug(nombre)}.c${numero}`;
        d.usuarios.push({ id: delegadoId, nombre, correo: correo(delegadoId.slice(2)), rol: "DELEGADO", area: null, activo: true, activada: true, creadoEn: activadaHace });
        d.delegaciones.push({ id: `${comiteId}-d${j + 1}`, comiteId, nombre, codigoIso: null, orden: j, delegadoId, cargo, sinVoto: !vota });
      }
    }
    const nombresDelegados = numero === 2 ? DELEGADOS_II : numero === 1 ? DELEGADOS_I : def.delegaciones.map(() => {
      const k = combinado++;
      return `${NOMBRES[k % NOMBRES.length]} ${APELLIDOS[k % APELLIDOS.length]}`;
    });
    for (const [j, [nombre, iso]] of def.delegaciones.entries()) {
      let delegadoId: string | null = null;
      const nombreDelegado = nombresDelegados[j];
      if (nombreDelegado) {
        // En el comité II, Sierra Leona y Somalia aún no activan su invitación.
        const pendiente = numero === 2 && (iso === "sl" || iso === "so");
        delegadoId = `u-${slug(nombreDelegado)}${numero === 2 ? "" : `.c${numero}`}`;
        d.usuarios.push({ id: delegadoId, nombre: nombreDelegado, correo: correo(delegadoId.slice(2)), rol: "DELEGADO", area: null, activo: true, activada: !pendiente, creadoEn: activadaHace });
        if (pendiente) d.invitaciones.push({ id: id("i"), usuarioId: delegadoId, creadaEn: hace(3600_000), expiraEn: new Date(Date.now() + 71 * 3600_000).toISOString() });
      }
      d.delegaciones.push({ id: `${comiteId}-d${j + 1}`, comiteId, nombre, codigoIso: iso, orden: j, delegadoId });
    }
  }

  // ── Estado en vivo de cada comité: sesión 3 de 6 en curso ──────────────────────────────────────
  const inicioSesion3 = hoyEcuador(8, 30);
  for (const c of d.comites) {
    const dels = d.delegaciones.filter((x) => x.comiteId === c.id);
    for (const k of [1, 2]) {
      d.sesiones.push({ id: id("s"), comiteId: c.id, numero: k, inicio: hoyEcuador(8 + (k - 1) * 3, 30, 0, -1), fin: hoyEcuador(10 + (k - 1) * 3, 30, 0, -1) });
    }
    const sesionId = id("s");
    d.sesiones.push({ id: sesionId, comiteId: c.id, numero: 3, inicio: inicioSesion3, fin: null });
    // El comité II ya está en pleno debate; los demás empiezan en la lista de asistencia, sin marcar.
    const enMarcha = c.numero === 2;
    if (enMarcha) {
      const estados: EstadoAsistencia[] = ["PV", "PV", "PV", "PV", "PV", "P", "PV", "PV", "P", "PV", "PV", "PV", "PV", "A", "PV"];
      for (const [k, x] of dels.entries()) {
        d.asistencias.push({ id: id("a"), sesionId, delegacionId: x.id, estado: estados[k] ?? "PV", hora: new Date(new Date(inicioSesion3).getTime() + k * 20_000).toISOString() });
        if (k < 9) x.conectadaEn = inicioSesion3;
      }
    }
    const momento = enMarcha ? "CAUCUS_MODERADO" : "ASISTENCIA";
    d.salas.push({
      comiteId: c.id, momento, sesionActualId: sesionId, mocionActivaId: null, turnoActualId: null,
      cronoInicio: null, cronoConsumidoMs: 0, cronoDuracionSeg: 90, caucusInicio: null, caucusConsumidoMs: 0, caucusDuracionSeg: null,
      momentoPrevio: null, presentando: false, escena: "EN_VIVO", aviso: "La sesión se reanuda a las 14:00", notas: "",
    });
    for (let v = 0; v < 3 + (c.numero % 4); v++) {
      d.votaciones.push({
        id: id("v"), comiteId: c.id, mocionId: null, titulo: `Moción de procedimiento ${v + 1}`, detalle: null, deFondo: false, nominal: false, mayoria: "SIMPLE",
        estado: "CERRADA", abiertaEn: hoyEcuador(9, 5 + v), cerradaEn: hoyEcuador(9, 10 + v), aprobada: v % 2 === 0, favor: 9, contra: 3, abstencion: 1, presentes: 13,
      });
    }
  }

  // ── Comité II: igual que la maqueta ─────────────────────────────────────────────────────────────
  const porIso = (iso: string) => d.delegaciones.find((x) => x.comiteId === "c2" && x.codigoIso === iso)!;
  const mocionId = id("mo");
  d.mociones.push({ id: mocionId, comiteId: "c2", tipo: "CAUCUS_MODERADO", tema: "Corredores humanitarios", propuestaPorId: porIso("fr").id, duracionSeg: 600, tiempoPorOradorSeg: 60, mayoria: "SIMPLE", estado: "APROBADA", creadaEn: hace(20 * 60_000) });
  const listaId = id("l");
  d.listas.push({ id: listaId, comiteId: "c2", momento: "CAUCUS_MODERADO", activa: true, creadaEn: hace(10 * 60_000) });
  const turnoId = id("t");
  d.turnos.push({ id: turnoId, listaId, delegacionId: porIso("fr").id, orden: 0, estado: "HABLANDO", cesion: null, cedidoAId: null, inicio: hace(5_000), fin: null });
  for (const [k, iso] of ["gb", "cn", "dz"].entries()) {
    d.turnos.push({ id: id("t"), listaId, delegacionId: porIso(iso).id, orden: k + 1, estado: "EN_ESPERA", cesion: null, cedidoAId: null, inicio: null, fin: null });
  }
  for (const iso of ["pa", "si"]) d.solicitudes.push({ id: id("p"), comiteId: "c2", delegacionId: porIso(iso).id, estado: "PENDIENTE", creadaEn: hace(60_000) });
  const salaII = d.salas.find((s) => s.comiteId === "c2")!;
  Object.assign(salaII, { mocionActivaId: mocionId, turnoActualId: turnoId, cronoDuracionSeg: 60, caucusDuracionSeg: 600, caucusConsumidoMs: 220_000 });

  // Plazos: position paper (cierra hoy 23:59:59), borradores (mañana) y credenciales (ya cerró)
  const pp = id("pl"), borr = id("pl"), cred = id("pl");
  d.plazos.push({ id: pp, comiteId: "c2", titulo: "Position paper", cierre: hoyEcuador(23, 59, 59), maxBytes: 5 * 1024 * 1024 });
  d.plazos.push({ id: borr, comiteId: "c2", titulo: "Borradores", cierre: hoyEcuador(23, 59, 59, 1), maxBytes: 5 * 1024 * 1024 });
  d.plazos.push({ id: cred, comiteId: "c2", titulo: "Carta de credenciales", cierre: hoyEcuador(23, 59, 59, -1), maxBytes: 5 * 1024 * 1024 });
  // Reino Unido, Argelia y Panamá quedan sin subir; Francia sube dos versiones.
  for (const [k, iso] of ["cn", "us", "fr", "ru", "dk", "gr", "pk", "kr", "si", "gy", "fr"].entries()) {
    const x = porIso(iso);
    const version = d.documentos.filter((doc) => doc.plazoId === pp && doc.delegacionId === x.id).length + 1;
    d.documentos.push({ id: id("doc"), plazoId: pp, delegacionId: x.id, version, nombreOriginal: `position-paper-${iso}.pdf`, tamano: 245_000 + k * 1000, subidoEn: hace((30 - k) * 3600_000) });
  }
  d.intentos.push({ id: id("f"), plazoId: cred, delegacionId: porIso("gy").id, intentadoEn: hoyEcuador(0, 0, 7) });

  // Notas diplomáticas pendientes de moderar y dos entregadas a Panamá
  const notas: [string, string, string, "PENDIENTE" | "ENTREGADA"][] = [
    ["si", "pa", "¿Podemos coordinar una postura común sobre los corredores humanitarios?", "ENTREGADA"],
    ["si", "pa", "Te propongo redactar juntos la cláusula 3.", "ENTREGADA"],
    ["fr", "gb", "Necesitamos tu apoyo en la votación del caucus.", "PENDIENTE"],
    ["us", "kr", "¿Firmamos el borrador conjunto?", "PENDIENTE"],
    ["cn", "pk", "Reunión en el receso, por favor.", "PENDIENTE"],
    ["dz", "so", "Apoyamos tu propuesta de ayuda alimentaria.", "PENDIENTE"],
  ];
  for (const [k, [de, para, texto, estado]] of notas.entries()) {
    d.notas.push({
      id: id("n"), comiteId: "c2", deId: porIso(de).id, paraId: porIso(para).id, texto, estado,
      creadaEn: hace((k + 3) * 60_000), moderadaEn: estado === "ENTREGADA" ? hace(60_000) : null, leidaEn: null,
    });
  }

  // En todos los comités: mensajes a la mesa, enmiendas por revisar y amonestaciones de sesiones anteriores
  for (const c of d.comites) {
    const x = d.delegaciones.filter((y) => y.comiteId === c.id);
    if (c.numero !== 2) {
      for (const [k, [a, b, texto]] of ([[0, 1, "¿Podemos reunirnos en el próximo caucus?"], [3, 2, "Queremos sumarnos a su propuesta."]] as const).entries()) {
        d.notas.push({ id: id("n"), comiteId: c.id, deId: x[a]!.id, paraId: x[b]!.id, texto, estado: "PENDIENTE", creadaEn: hace((k + 2) * 60_000), moderadaEn: null, leidaEn: null });
      }
    }
    d.notas.push({
      id: id("n"), comiteId: c.id, deId: x[4]!.id, paraId: MESA, texto: "¿Hasta qué hora podemos entregar el documento de trabajo?",
      estado: "ENTREGADA", creadaEn: hace(6 * 60_000), moderadaEn: hace(6 * 60_000), leidaEn: null,
    });
    d.enmiendas.push(
      { id: id("e"), comiteId: c.id, deId: x[2]!.id, tipo: "MODIFICAR", clausula: "Cláusula 3", texto: "Cambiar «invita» por «insta».", estado: "PENDIENTE", motivo: null, creadaEn: hace(9 * 60_000), revisadaEn: null },
      { id: id("e"), comiteId: c.id, deId: x[1]!.id, tipo: "AGREGAR", clausula: "Después de la cláusula 5", texto: "Solicita un informe semestral de avances.", estado: "PENDIENTE", motivo: null, creadaEn: hace(8 * 60_000), revisadaEn: null },
    );
    const amonestar = (k: number, motivo: string, sesion: number, h: number) => {
      const del = x[k]!;
      const u = d.usuarios.find((y) => y.id === del.delegadoId)!;
      d.amonestaciones.push({ id: id("w"), comiteId: c.id, delegacionId: del.id, pais: del.nombre, codigoIso: del.codigoIso, usuarioId: u.id, persona: u.nombre, tipo: "VERBAL", motivo, detalle: null, automatica: false, sesion, creadaEn: hace(h * 3600_000) });
    };
    amonestar(3, "Hablar sin tener la palabra", 1, 27);
    amonestar(3, "Interrumpir a otra delegación", 2, 24);
    amonestar(1, "Lenguaje no diplomático", 2, 23);
  }

  // Puntajes de ejemplo en todos los comités
  for (const c of d.comites) {
    for (const [k, x] of d.delegaciones.filter((y) => y.comiteId === c.id).slice(0, 6).entries()) {
      for (const [ci, criterio] of CRITERIOS.entries()) {
        d.puntajes.push({ id: id("pt"), comiteId: c.id, delegacionId: x.id, criterio, valor: 5 + ((k * 3 + ci * 2 + c.numero) % 6), actualizadoEn: hace(2 * 3600_000) });
      }
    }
  }

  d.bitacora.push({ id: 1, creadaEn: new Date().toISOString(), usuarioId: null, comiteId: null, accion: "seed", detalle: { nota: "Datos de ejemplo cargados en este navegador" } });
  d.seq = n;
  return d;
}
