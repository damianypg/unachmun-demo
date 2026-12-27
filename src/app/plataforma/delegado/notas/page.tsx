"use client";

import { useYo } from "@/demo/hooks";
import { leer, MESA, type NotaDiplomatica } from "@/demo/db";
import { assertPuede } from "@/lib/f2/permisos";
import { accionEnmienda } from "@/lib/f2/enmiendas";
import { fechaCorta } from "@/lib/f2/fechas";
import { Bandera } from "@/components/f2/Bandera";
import { CabeceraDelegado, NavDelegado } from "@/components/f2/delegado/Marco";
import { Escribir } from "@/components/f2/delegado/Notas";
import { tarjeta } from "@/components/f2/mesa/tipos";

const ESTADO = { PENDIENTE: "En revisión de la mesa", ENTREGADA: "Entregado", RECHAZADA: "No se envió" } as const;
const ENMIENDA = { PENDIENTE: "En revisión de la mesa", ADMITIDA: "Admitida a votación", DEVUELTA: "Devuelta" } as const;
const tono = (estado: string) => (estado === "RECHAZADA" || estado === "DEVUELTA" ? "#8A3A12" : estado === "PENDIENTE" ? "#6B4A10" : "#00306F");

export default function MensajesDelegado() {
  const { yo } = useYo();
  if (!yo?.delegacion) return null;
  const d = yo.delegacion;
  assertPuede(yo, "delegacion.ver", { comiteId: d.comiteId, delegacionId: d.id });
  const db = leer();
  const comite = db.comites.find((c) => c.id === d.comiteId)!;
  const momento = db.salas.find((s) => s.comiteId === d.comiteId)?.momento;
  const dels = db.delegaciones.filter((x) => x.comiteId === comite.id).sort((a, b) => a.orden - b.orden);
  const pais = (id: string) => (id === MESA ? { nombre: "La mesa", iso: null } : { nombre: dels.find((x) => x.id === id)?.nombre ?? "Adhoc retirado", iso: dels.find((x) => x.id === id)?.codigoIso ?? null });
  const recibidos = db.notas.filter((n) => n.paraId === d.id && n.estado === "ENTREGADA").sort((a, b) => (b.moderadaEn ?? "").localeCompare(a.moderadaEn ?? "")).slice(0, 100);
  const enviados = db.notas.filter((n) => n.deId === d.id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)).slice(0, 50);
  const mias = db.enmiendas.filter((x) => x.deId === d.id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn));
  const nota = (n: { estado: string; motivo?: string | null }, etiqueta: string) => (
    <div className="mt-1 text-[13px] font-semibold" style={{ color: tono(n.estado) }}>{etiqueta}{n.motivo ? `. Motivo: ${n.motivo.toLowerCase()}` : ""}</div>
  );

  return (
    <>
      <CabeceraDelegado romano={comite.romano} color={comite.color} comite={comite.nombre} linea="Mensajes" />
      <main className="flex flex-1 flex-col gap-4 px-5 pb-5 pt-1.5">
        <h1 className="m-0 text-[24px] font-extrabold">Mensajes</h1>
        <Escribir destinos={dels.filter((x) => x.id !== d.id).map((x) => ({ id: x.id, nombre: x.nombre }))} hayNoLeidas={recibidos.some((n) => !n.leidaEn)} enmiendas={momento === "ANTEPROYECTOS"} cerrado={momento === "VOTACION"} />
        {mias.length > 0 && (
          <section aria-labelledby="h-enm" className={tarjeta}>
            <h2 id="h-enm" className="m-0 px-4 pb-2 pt-3.5 text-[17px] font-extrabold">Tus enmiendas</h2>
            <ul className="m-0 list-none p-0">
              {mias.map((x) => (
                <li key={x.id} className="border-t border-[#E3EAF1] px-4 py-3">
                  <div className="font-bold">{accionEnmienda(x)}</div>
                  {x.texto && <p className="m-0 whitespace-pre-wrap text-[14px] [overflow-wrap:anywhere]">{x.texto}</p>}
                  {nota(x, ENMIENDA[x.estado])}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-labelledby="h-rec" className={tarjeta}>
          <h2 id="h-rec" className="m-0 px-4 pb-2 pt-3.5 text-[17px] font-extrabold">Recibidos</h2>
          {recibidos.length === 0 && <p className="m-0 px-4 pb-4 text-[14px] text-[#4C6178]">Todavía no recibes mensajes.</p>}
          <ul className="m-0 list-none p-0">{recibidos.map((n) => <Fila key={n.id} n={n} con={pais(n.deId)} fecha={n.moderadaEn ?? n.creadaEn} />)}</ul>
        </section>
        <section aria-labelledby="h-env" className={tarjeta}>
          <h2 id="h-env" className="m-0 px-4 pb-2 pt-3.5 text-[17px] font-extrabold">Enviados</h2>
          {enviados.length === 0 && <p className="m-0 px-4 pb-4 text-[14px] text-[#4C6178]">No has enviado mensajes.</p>}
          <ul className="m-0 list-none p-0">{enviados.map((n) => <Fila key={n.id} n={n} con={pais(n.paraId)} fecha={n.creadaEn} prefijo="Para ">{nota(n, ESTADO[n.estado])}</Fila>)}</ul>
        </section>
      </main>
      <NavDelegado activa="notas" />
    </>
  );
}

function Fila({ n, con, fecha, prefijo = "", children }: { n: NotaDiplomatica; con: { nombre: string; iso: string | null }; fecha: string; prefijo?: string; children?: React.ReactNode }) {
  return (
    <li className="flex gap-3 border-t border-[#E3EAF1] px-4 py-3">
      <Bandera iso={con.iso} nombre={con.nombre} ancho={28} alto={21} style={{ marginTop: 2 }} />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2"><strong>{prefijo}{con.nombre}</strong><span className="flex-none text-[13px] text-[#4C6178]">{fechaCorta(fecha)}</span></div>
        <p className="m-0 mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere]">{n.texto}</p>
        {children}
      </div>
    </li>
  );
}
