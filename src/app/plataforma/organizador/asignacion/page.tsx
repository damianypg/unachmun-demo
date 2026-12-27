"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import Link from "next/link";
import { puede } from "@/lib/f2/permisos";
import { Bandera } from "@/components/f2/Bandera";
import { EditarIso, NuevaDelegacion, SelectorDelegado } from "@/components/f2/org/FormAsignacion";


export default function Asignacion() {
  return <Suspense><Contenido /></Suspense>;
}

function Contenido() {
  const { yo } = useYo();
  const sp = useSearchParams();
  if (!yo) return null;
  const gestiona = puede(yo, "organizacion.gestionar");
  const comiteSel = sp.get("comite");
  const db = leer();
  const comites = [...db.comites].sort((a, b) => a.numero - b.numero);
  const sel = comites.find((c) => c.id === comiteSel) ?? comites[0];
  if (!sel) return <main className="mx-auto max-w-[1400px] px-6 py-7">No hay comités.</main>;
  const delegaciones = db.delegaciones.filter((d) => d.comiteId === sel.id && !d.adhoc).sort((a, b) => a.orden - b.orden).map((d) => ({ ...d, delegado: db.usuarios.find((u) => u.id === d.delegadoId) ?? null }));
  const delegados = db.usuarios.filter((u) => u.rol === "DELEGADO" && u.activo && !u.adhoc).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const opciones = delegados.map((u) => {
    const del = db.delegaciones.find((d) => d.delegadoId === u.id);
    return { id: u.id, nombre: u.nombre, detalle: del ? `${del.nombre}, ${db.comites.find((c) => c.id === del.comiteId)!.romano}` : "sin asignar" };
  });

  return (
    <main className="mx-auto flex max-w-[1400px] flex-col gap-5 px-6 pb-12 pt-7">
      <h1 className="m-0 text-[30px] font-extrabold">Asignación de países</h1>
      <nav aria-label="Comités" className="flex flex-wrap gap-1 self-start rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-1">
        {comites.map((c) => {
          const on = c.id === sel.id;
          return (
            <Link key={c.id} href={`/plataforma/organizador/asignacion?comite=${c.id}`} aria-current={on ? "page" : undefined} title={c.nombre} className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] px-3 font-cinzel text-[14px] font-bold no-underline`} style={on ? { background: c.color, color: "#E8D8A8" } : { color: "#042341" }}>
              {c.romano}
            </Link>
          );
        })}
      </nav>
      <section aria-labelledby="h-comite" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
        <div className="px-5 py-4">
          <h2 id="h-comite" className="m-0 text-[20px] font-extrabold">{sel.romano}. {sel.nombre}</h2>
          <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">{delegaciones.length} delegaciones · {delegaciones.filter((d) => d.delegadoId).length} con delegado</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-t border-[#D5DEE7] text-left text-[13px] text-[#4C6178]">
                <th scope="col" className="px-5 py-2.5 font-semibold">Delegación</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Bandera</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Delegado</th>
                <th scope="col" className="px-5 py-2.5 font-semibold">Cuenta</th>
              </tr>
            </thead>
            <tbody>
              {delegaciones.map((d) => (
                <tr key={d.id} className="border-t border-[#E3EAF1]">
                  <td className="px-5 py-2.5"><span className="flex items-center gap-3"><Bandera iso={d.codigoIso} nombre={d.nombre} ancho={36} alto={27} /><span className="font-bold">{d.nombre}</span></span></td>
                  <td className="p-2.5">{gestiona ? <EditarIso delegacionId={d.id} iso={d.codigoIso} nombre={d.nombre} /> : (d.codigoIso ?? "—")}</td>
                  <td className="p-2.5">{gestiona ? <SelectorDelegado delegacionId={d.id} actual={d.delegadoId} opciones={opciones} etiqueta={`Delegado de ${d.nombre}`} /> : (d.delegado?.nombre ?? "Sin delegado")}</td>
                  <td className="px-5 py-2.5 text-[14px]" style={{ color: d.delegado?.activada ? "#00306F" : "#7A3410" }}>{d.delegado ? (d.delegado.activada ? "Activa" : "Sin activar") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {gestiona && <NuevaDelegacion comiteId={sel.id} />}
      </section>
      <p className="m-0 text-[13px] text-[#4C6178]">Para invitar a un delegado nuevo usa Personas. Al cambiar una asignación, la persona tiene que volver a ingresar.</p>
    </main>
  );
}
