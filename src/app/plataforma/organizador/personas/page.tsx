"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import { puede, rolesQuePuedeInvitar } from "@/lib/f2/permisos";
import { NOMBRE_AREA, NOMBRE_ROL } from "@/lib/f2/personas";
import { fechaCorta } from "@/lib/f2/fechas";
import { BotonAccion } from "@/components/f2/org/BotonAccion";
import { FormCsv, FormInvitar } from "@/components/f2/org/FormPersonas";


const tarjeta = "rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]";
const enlace = "min-h-[36px] border-0 bg-transparent p-0 text-[14px] font-bold text-[#00306F] underline disabled:opacity-60";

export default function Personas() {
  return <Suspense><Contenido /></Suspense>;
}

const ORDEN_ROL = ["SUPERADMIN", "ORGANIZADOR", "PRESIDENCIA", "VICEPRESIDENCIA", "DELEGADO"];

function Contenido() {
  const { yo } = useYo();
  const sp = useSearchParams();
  if (!yo) return null;
  const filtro = sp.get("filtro") ?? undefined;
  const db = leer();
  const gestiona = puede(yo, "organizacion.gestionar");
  const ahora = new Date();
  const comiteDe = (id: string) => db.comites.find((c) => c.id === id)!;
  const usuarios = db.usuarios
    .filter((u) => filtro !== "pendientes" || (!u.activada && u.activo))
    .sort((a, b) => ORDEN_ROL.indexOf(a.rol) - ORDEN_ROL.indexOf(b.rol) || a.nombre.localeCompare(b.nombre, "es"))
    .map((u) => {
      const del = db.delegaciones.find((d) => d.delegadoId === u.id);
      return {
        ...u,
        claveHash: u.activada ? "demo" : null,
        delegacion: del ? { ...del, comite: comiteDe(del.comiteId) } : null,
        mesa: db.mesa.filter((m) => m.usuarioId === u.id).map((m) => ({ ...m, comite: comiteDe(m.comiteId) })),
        invitaciones: db.invitaciones.filter((i) => i.usuarioId === u.id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)).slice(0, 1).map((i) => ({ ...i, expiraEn: new Date(i.expiraEn) })),
      };
    });
  const comites = [...db.comites].sort((a, b) => a.numero - b.numero).map((c) => ({ ...c, delegaciones: db.delegaciones.filter((d) => d.comiteId === c.id).sort((a, b) => a.orden - b.orden) }));
  const pendientes = db.usuarios.filter((u) => !u.activada && u.activo).length;

  return (
    <main className="mx-auto flex max-w-[1400px] flex-wrap items-start gap-6 px-6 pb-12 pt-7">
      <section aria-labelledby="h-personas" className={`${tarjeta} min-w-0 flex-[999_1_640px]`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]">
          <div>
            <h1 id="h-personas" className="m-0 text-[24px] font-extrabold">Personas</h1>
            <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">{usuarios.length} {filtro === "pendientes" ? "sin activar" : "cuentas"} · {pendientes} invitaciones sin activar</p>
          </div>
          <div className="flex gap-2">
            <Link href="/plataforma/organizador/personas" aria-current={filtro !== "pendientes" ? "page" : undefined} className={`flex min-h-[44px] items-center rounded-[4px] px-3.5 font-semibold no-underline ${filtro !== "pendientes" ? "bg-[#042341]" : "border border-[#B8C7D6]"}`} style={{ color: filtro !== "pendientes" ? "#FEFEFE" : "#042341" }}>Todas</Link>
            <Link href="/plataforma/organizador/personas?filtro=pendientes" aria-current={filtro === "pendientes" ? "page" : undefined} className={`flex min-h-[44px] items-center rounded-[4px] px-3.5 font-semibold no-underline ${filtro === "pendientes" ? "bg-[#042341]" : "border border-[#B8C7D6]"}`} style={{ color: filtro === "pendientes" ? "#FEFEFE" : "#042341" }}>Sin activar</Link>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="border-t border-[#D5DEE7] text-left text-[13px] text-[#4C6178]">
                <th scope="col" className="px-5 py-2.5 font-semibold">Persona</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Rol</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Comité o delegación</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Cuenta</th>
                <th scope="col" className="px-5 py-2.5 font-semibold"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const inv = u.invitaciones[0];
                const estado = !u.activo ? "Desactivada" : u.claveHash ? "Activa" : inv && inv.expiraEn > ahora ? `Invitada, vence ${fechaCorta(inv.expiraEn, ahora).toLowerCase()}` : "Invitación vencida";
                const tocaOrg = u.rol === "ORGANIZADOR" || u.rol === "SUPERADMIN";
                const puedeTocar = gestiona && u.id !== yo.id && (!tocaOrg || puede(yo, "cuentas.organizadores")) && u.rol !== "SUPERADMIN";
                return (
                  <tr key={u.id} className="fila border-t border-[#E3EAF1]">
                    <td className="px-5 py-3"><div className="font-bold">{u.nombre}</div><div className="text-[13px] text-[#4C6178]">{u.correo}</div></td>
                    <td className="p-3 text-[14px]">{NOMBRE_ROL[u.rol]}{u.area ? `, ${NOMBRE_AREA[u.area]}` : ""}</td>
                    <td className="p-3 text-[14px]">{u.delegacion ? `${u.delegacion.nombre} (${u.delegacion.comite.romano})` : u.mesa[0] ? `${u.mesa[0].comite.romano}. ${u.mesa[0].comite.nombre}` : "—"}</td>
                    <td className="p-3 text-[14px]" style={{ color: u.claveHash && u.activo ? "#00306F" : "#7A3410" }}>{estado}</td>
                    <td className="px-5 py-3 text-right">
                      {puedeTocar && (
                        <span className="inline-flex flex-wrap justify-end gap-3">
                          {!u.claveHash && u.activo && <BotonAccion url={`/api/org/personas/${u.id}/reenviar`} texto="Reenviar" exito="Reenviada" className={enlace} />}
                          <BotonAccion
                            url={`/api/org/personas/${u.id}`}
                            cuerpo={{ activo: !u.activo }}
                            texto={u.activo ? "Desactivar" : "Reactivar"}
                            exito="Hecho"
                            className={enlace}
                            confirmar={u.activo ? `¿Desactivar la cuenta de ${u.nombre}? Se cerrarán sus sesiones.` : undefined}
                          />
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {gestiona && (
        <div className="flex max-w-[460px] flex-[1_1_340px] flex-col gap-4">
          <section aria-labelledby="h-invitar" className={`${tarjeta} p-5`}>
            <h2 id="h-invitar" className="mb-3.5 mt-0 text-[17px] font-extrabold">Invitar a una persona</h2>
            <FormInvitar
              roles={rolesQuePuedeInvitar(yo).map((r) => ({ valor: r, texto: NOMBRE_ROL[r] }))}
              comites={comites.map((c) => ({ id: c.id, romano: c.romano, nombre: c.nombre, delegaciones: c.delegaciones.map((d) => ({ id: d.id, nombre: d.nombre, libre: !d.delegadoId })) }))}
            />
          </section>
          <section aria-labelledby="h-csv" className={`${tarjeta} p-5`}>
            <h2 id="h-csv" className="mb-2 mt-0 text-[17px] font-extrabold">Cargar varias por CSV</h2>
            <FormCsv />
          </section>
        </div>
      )}
    </main>
  );
}
