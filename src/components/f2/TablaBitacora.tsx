"use client";

import Link from "next/link";
import { puede } from "@/lib/f2/permisos";
import { yoActual } from "@/demo/sesion";
import { leer } from "@/demo/db";
import { useVersionDatos } from "@/demo/hooks";
import { fechaCorta, horaSegundos } from "@/lib/f2/fechas";

const ACCIONES: Record<string, string> = {
  "login.ok": "Inicio de sesión", "login.fallido": "Inicio de sesión fallido", "login.bloqueado": "Inicio de sesión bloqueado", logout: "Cierre de sesión",
  "invitacion.activada": "Activó su cuenta", "invitacion.reenviada": "Invitación reenviada", "persona.invitada": "Persona invitada",
  "clave.recuperacion_pedida": "Pidió cambiar su contraseña", "clave.restablecida": "Cambió su contraseña",
  "cuenta.desactivada": "Cuenta desactivada", "cuenta.reactivada": "Cuenta reactivada", "rol.cambiado": "Cambio de rol",
  asistencia: "Asistencia", "sala.momento": "Cambio de momento", "sala.tiempo_orador": "Tiempo por orador", "sesion.iniciada": "Sesión iniciada", "sesion.terminada": "Sesión terminada",
  "orador.cesion": "Cesión de tiempo", "mocion.propuesta": "Moción propuesta", "mocion.retirada": "Moción retirada",
  "votacion.abierta": "Votación abierta", "votacion.cerrada": "Votación cerrada", "votacion.anulada": "Votación anulada", "voto.manual": "Voto registrado por la mesa", "voto.emitido": "Voto emitido",
  "plazo.creado": "Plazo creado", "plazo.editado": "Plazo editado", "plazo.recordatorio": "Recordatorio enviado", "plazo.aviso_automatico": "Aviso automático de plazo",
  "prorroga.otorgada": "Prórroga otorgada", "documento.subido": "Documento subido", "documento.fuera_de_plazo": "Intento fuera de plazo", "documentos.zip": "Descarga de todos los documentos",
  "nota.entregada": "Nota entregada", "nota.rechazada": "Nota rechazada", "puntaje.editado": "Puntaje editado", exportacion: "Exportación",
  "sala.debate_abierto": "Debate abierto", "orador.replica": "Derecho a réplica", "pantalla.abierta": "Empezó a presentar en la sala", "pantalla.cerrada": "Dejó de presentar en la sala",
  "adhoc.interviene": "Adhoc interviene", "adhoc.reemplaza": "Adhoc reemplaza a un delegado", "adhoc.retirado": "Adhoc retirado",
  "enmienda.presentada": "Enmienda presentada", "enmienda.admitida": "Enmienda admitida", "enmienda.devuelta": "Enmienda devuelta", amonestacion: "Amonestación",
  "comite.creado": "Comité creado", "delegacion.creada": "Delegación creada", "delegacion.editada": "Delegación editada", "delegado.asignado": "Asignación de delegado", seed: "Datos de prueba", "superadmin.invitado": "Superadmin invitado",
};

/** Resumen legible del detalle (sin mostrar JSON crudo). */
function resumen(d: unknown) {
  if (!d || typeof d !== "object") return "";
  return Object.entries(d as Record<string, unknown>)
    .filter(([k, v]) => v !== null && v !== undefined && !/id$/i.test(k))
    .map(([k, v]) => `${k}: ${typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v) ? `${fechaCorta(v)}:${horaSegundos(v).slice(-2)}` : typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

/** Bitácora de solo lectura (nadie la puede editar: lo impide un trigger en la base de datos). */
export function TablaBitacora({ comiteId, antesDe, base, conComite }: { comiteId?: string; antesDe?: string; base: string; conComite: boolean }) {
  useVersionDatos();
  const POR_PAGINA = 100;
  const cursor = antesDe && /^\d+$/.test(antesDe) ? Number(antesDe) : undefined;
  const db = leer();
  const veFaltas = puede(yoActual(), "amonestacion.ver", { comiteId });
  const filas = db.bitacora
    .filter((f) => (!comiteId || f.comiteId === comiteId) && (!cursor || f.id < cursor) && (veFaltas || f.accion !== "amonestacion"))
    .sort((x, y) => y.id - x.id)
    .slice(0, POR_PAGINA + 1);
  const hay = filas.length > POR_PAGINA;
  const visibles = filas.slice(0, POR_PAGINA);
  const usuarios = new Map(db.usuarios.map((u) => [u.id, u.nombre]));
  const comites = new Map(db.comites.map((c) => [c.id, c.romano]));
  const sep = base.includes("?") ? "&" : "?";
  return (
    <section aria-labelledby="h-bitacora" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
      <div className="px-5 py-4">
        <h2 id="h-bitacora" className="m-0 text-[20px] font-extrabold">Bitácora</h2>
        <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">Hora de Ecuador. En la plataforma real los registros no se pueden editar ni borrar; aquí se guardan solo en tu navegador.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-[14px]">
          <thead>
            <tr className="border-t border-[#D5DEE7] text-left text-[13px] text-[#4C6178]">
              <th scope="col" className="px-5 py-2.5 font-semibold">Hora</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Quién</th>
              {conComite && <th scope="col" className="px-3 py-2.5 font-semibold">Comité</th>}
              <th scope="col" className="px-3 py-2.5 font-semibold">Qué pasó</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Detalle</th>
              <th scope="col" className="px-5 py-2.5 font-semibold">IP</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((f) => (
              <tr key={String(f.id)} className="border-t border-[#E3EAF1] align-top">
                <td className="whitespace-nowrap px-5 py-2.5">{fechaCorta(f.creadaEn)}<span className="text-[#4C6178]">:{horaSegundos(f.creadaEn).slice(-2)}</span></td>
                <td className="p-2.5">{f.usuarioId ? (usuarios.get(f.usuarioId) ?? "Cuenta borrada") : "Sistema"}</td>
                {conComite && <td className="p-2.5 font-cinzel font-bold">{f.comiteId ? comites.get(f.comiteId) : ""}</td>}
                <td className="p-2.5 font-semibold" style={{ color: /fallido|fuera|bloqueado|anulada/.test(f.accion) ? "#7A3410" : "#042341" }}>{ACCIONES[f.accion] ?? f.accion}</td>
                <td className="max-w-[420px] p-2.5 text-[13px] text-[#4C6178] [overflow-wrap:anywhere]">{resumen(f.detalle)}</td>
                <td className="px-5 py-2.5 text-[13px] text-[#4C6178]">—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hay && (
        <div className="border-t border-[#D5DEE7] px-5 py-3">
          <Link href={`${base}${sep}antes=${visibles[visibles.length - 1]!.id}`} className="inline-flex min-h-[44px] items-center font-bold">Ver registros anteriores</Link>
        </div>
      )}
    </section>
  );
}
