/**
 * Descargas de la demo, generadas en el navegador: las exportaciones a Excel (CSV) con los datos de ejemplo
 * y un PDF de muestra en lugar de los documentos de las delegaciones (en la demo no se guardan archivos).
 */
import { leer } from "./db";
import type { Yo } from "./sesion";
import { puede } from "@/lib/f2/permisos";
import { aLocal } from "@/lib/f2/fechas";

const SENTIDO = { FAVOR: "A favor", CONTRA: "En contra", ABSTENCION: "Abstención" } as const;
const celda = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const fecha = (d: string | null | undefined) => (d ? aLocal(d).replace("T", " ") : "");

function bajar(nombre: string, tipo: string, contenido: BlobPart) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csv(tipo: string, comiteId: string | null): unknown[][] | null {
  const db = leer();
  const comite = (id: string) => db.comites.find((c) => c.id === id)!;
  const nombreUsuario = (id: string | null) => (id ? db.usuarios.find((u) => u.id === id)?.nombre : "");
  const enComite = (id: string) => !comiteId || id === comiteId;
  const ordenC = (a: string, b: string) => comite(a).numero - comite(b).numero;
  switch (tipo) {
    case "asistencia": {
      const filas: unknown[][] = [["Comité", "Sesión", "Delegación", "Delegado", "Estado", "Hora"]];
      for (const s of db.sesiones.filter((x) => enComite(x.comiteId)).sort((a, b) => ordenC(a.comiteId, b.comiteId) || a.numero - b.numero)) {
        for (const a of db.asistencias.filter((x) => x.sesionId === s.id)) {
          const d = db.delegaciones.find((x) => x.id === a.delegacionId)!;
          filas.push([comite(s.comiteId).romano, s.numero, d.nombre, nombreUsuario(d.delegadoId), a.estado, fecha(a.hora)]);
        }
      }
      return filas;
    }
    case "entregas": {
      const filas: unknown[][] = [["Comité", "Plazo", "Cierre", "Delegación", "Delegado", "Versiones", "Última subida", "Prórroga hasta", "Motivo de la prórroga", "Intentos fuera de plazo"]];
      for (const p of db.plazos.filter((x) => enComite(x.comiteId)).sort((a, b) => ordenC(a.comiteId, b.comiteId) || a.cierre.localeCompare(b.cierre))) {
        for (const d of db.delegaciones.filter((x) => x.comiteId === p.comiteId).sort((a, b) => a.orden - b.orden)) {
          const docs = db.documentos.filter((x) => x.plazoId === p.id && x.delegacionId === d.id).sort((a, b) => b.version - a.version);
          const pr = db.prorrogas.find((x) => x.plazoId === p.id && x.delegacionId === d.id);
          filas.push([comite(p.comiteId).romano, p.titulo, fecha(p.cierre), d.nombre, nombreUsuario(d.delegadoId), docs.length, fecha(docs[0]?.subidoEn), fecha(pr?.nuevoCierre), pr?.motivo, db.intentos.filter((x) => x.plazoId === p.id && x.delegacionId === d.id).length]);
        }
      }
      return filas;
    }
    case "votaciones": {
      const filas: unknown[][] = [["Comité", "Votación", "Mayoría", "De fondo", "Estado", "Resultado", "A favor", "En contra", "Abstención", "Presentes", "Abierta", "Cerrada", "Votos nominales"]];
      for (const v of db.votaciones.filter((x) => enComite(x.comiteId) && x.estado !== "ABIERTA").sort((a, b) => ordenC(a.comiteId, b.comiteId) || a.abiertaEn.localeCompare(b.abiertaEn))) {
        const nominal = v.nominal ? db.votos.filter((x) => x.votacionId === v.id).map((x) => `${db.delegaciones.find((d) => d.id === x.delegacionId)?.nombre}: ${SENTIDO[x.sentido]}`).join(" | ") : "";
        filas.push([comite(v.comiteId).romano, v.titulo, v.mayoria === "DOS_TERCIOS" ? "Dos tercios" : "Simple", v.deFondo ? "Sí" : "No", v.estado, v.aprobada === null ? "" : v.aprobada ? "Aprobada" : "Rechazada", v.favor, v.contra, v.abstencion, v.presentes, fecha(v.abiertaEn), fecha(v.cerradaEn), nominal]);
      }
      return filas;
    }
    case "puntajes": {
      const filas: unknown[][] = [["Comité", "Delegación", "Delegado", "Criterio", "Puntaje", "Actualizado"]];
      for (const p of db.puntajes.filter((x) => enComite(x.comiteId)).sort((a, b) => ordenC(a.comiteId, b.comiteId))) {
        const d = db.delegaciones.find((x) => x.id === p.delegacionId)!;
        filas.push([comite(p.comiteId).romano, d.nombre, nombreUsuario(d.delegadoId), p.criterio, p.valor, fecha(p.actualizadoEn)]);
      }
      return filas;
    }
  }
  return null;
}

/** PDF mínimo de una página con un texto (para «Ver PDF» en la demo). */
function pdfMuestra(lineas: string[]) {
  const limpio = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[()\\]/g, "");
  const texto = lineas.map((l, i) => `BT /F1 ${i === 0 ? 18 : 12} Tf 60 ${760 - i * 28} Td (${limpio(l)}) Tj ET`).join("\n");
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${texto.length} >>\nstream\n${texto}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let salida = "%PDF-1.4\n";
  const pos: number[] = [];
  objetos.forEach((o, i) => {
    pos.push(salida.length);
    salida += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = salida.length;
  salida += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${pos.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}`;
  salida += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return salida;
}

export function descargar(url: URL, yo: Yo | null) {
  const partes = url.pathname.replace(/\/$/, "").split("/");
  // /api/org/exportar/:tipo
  if (partes[2] === "org" && partes[3] === "exportar") {
    const comiteId = url.searchParams.get("comite");
    if (!yo || (comiteId ? !puede(yo, "comite.verMesa", { comiteId }) : !puede(yo, "organizacion.ver"))) return alert("No tienes permiso para esta exportación.");
    const filas = csv(partes[4] ?? "", comiteId);
    if (!filas) return alert("Exportación no encontrada.");
    const texto = "﻿" + filas.map((f) => f.map(celda).join(";")).join("\r\n") + "\r\n";
    return bajar(`unachmun-demo-${partes[4]}.csv`, "text/csv;charset=utf-8", texto);
  }
  // /api/documentos/:id
  if (partes[2] === "documentos") {
    const db = leer();
    const doc = db.documentos.find((d) => d.id === partes[3]);
    if (!doc) return alert("Documento no encontrado.");
    const del = db.delegaciones.find((d) => d.id === doc.delegacionId);
    const plazo = db.plazos.find((p) => p.id === doc.plazoId);
    return bajar(doc.nombreOriginal || "documento.pdf", "application/pdf", pdfMuestra([
      "UNACHMUN IV - Documento de ejemplo",
      `${plazo?.titulo ?? "Documento"} de ${del?.nombre ?? ""}, version ${doc.version}`,
      "Demo con datos ficticios: en la plataforma real aqui se abre el PDF que subio la delegacion.",
    ]));
  }
  // /api/plazos/:id/zip
  if (partes[2] === "plazos" && partes[4] === "zip") {
    return alert("En la plataforma real se descarga un ZIP con el último PDF de cada delegación. En la demo no hay archivos guardados.");
  }
  alert("Esta descarga no está disponible en la demo.");
}
