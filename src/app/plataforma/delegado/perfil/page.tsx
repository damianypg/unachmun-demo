"use client";

import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import { assertPuede } from "@/lib/f2/permisos";
import { hora } from "@/lib/f2/fechas";
import { Bandera } from "@/components/f2/Bandera";
import { CabeceraDelegado, NavDelegado } from "@/components/f2/delegado/Marco";
import { HistorialAmonestaciones } from "@/components/f2/HistorialAmonestaciones";
import { cuentaDe, VERBALES_POR_ESCRITA } from "@/lib/f2/amonestaciones";
import { BotonSalir } from "@/components/f2/BotonSalir";


const ESTADO = { PV: "Presente y votando", P: "Presente", A: "Ausente" } as const;

export default function Perfil() {
  const { yo } = useYo();
  if (!yo?.delegacion) return null;
  const d = yo.delegacion;
  assertPuede(yo, "delegacion.ver", { comiteId: d?.comiteId, delegacionId: d?.id });
  const db = leer();
  const delegacion = db.delegaciones.find((x) => x.id === d.id)!;
  const del = { ...delegacion, comite: db.comites.find((c) => c.id === delegacion.comiteId)! };
  const sesiones = db.sesiones
    .filter((s) => s.comiteId === del.comiteId)
    .sort((a, b) => a.numero - b.numero)
    .map((s) => ({ ...s, asistencias: db.asistencias.filter((a) => a.sesionId === s.id && a.delegacionId === del.id) }));
  const mias = db.amonestaciones.filter((a) => a.comiteId === del.comiteId && a.usuarioId === yo.id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn));
  const cuenta = cuentaDe(db.amonestaciones, del.comiteId, yo.id);
  return (
    <>
      <CabeceraDelegado romano={del.comite.romano} color={del.comite.color} comite={del.comite.nombre} linea="Perfil" />
      <main className="flex flex-1 flex-col gap-4 px-5 pb-5 pt-1.5">
        <div className="flex items-center gap-3.5 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-4">
          <Bandera iso={del.codigoIso} nombre={del.nombre} ancho={64} alto={48} />
          <div>
            <h1 className="m-0 text-[22px] font-extrabold">{yo.nombre}</h1>
            <div className="text-[14px] text-[#4C6178]">{del.nombre} · {del.comite.nombre}</div>
            <div className="text-[14px] text-[#4C6178]">{yo.correo}</div>
          </div>
        </div>
        <section aria-labelledby="h-asis" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
          <h2 id="h-asis" className="m-0 px-4 pb-1 pt-3.5 text-[17px] font-extrabold">Tu asistencia</h2>
          <ul className="m-0 list-none p-0">
            {sesiones.map((s) => {
              const a = s.asistencias[0];
              return (
                <li key={s.id} className="flex justify-between border-t border-[#E3EAF1] px-4 py-2.5 text-[14px]">
                  <span>Sesión {s.numero} · {hora(s.inicio)}</span>
                  <span className="font-semibold">{a ? ESTADO[a.estado] : "Ausente"}</span>
                </li>
              );
            })}
          </ul>
        </section>
        <section aria-labelledby="h-amon" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
          <div className="px-4 pb-3 pt-3.5">
            <h2 id="h-amon" className="m-0 text-[17px] font-extrabold">Tus amonestaciones</h2>
            <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">
              {mias.length === 0 ? "No tienes amonestaciones." : cuenta.escritas ? "Con una escrita quedas fuera de premios. Tu comité no la ve." : `Llevas ${cuenta.verbales} de ${VERBALES_POR_ESCRITA} verbales. Al llegar a ${VERBALES_POR_ESCRITA} se registra una escrita. Tu comité no las ve.`}
            </p>
          </div>
          <HistorialAmonestaciones lista={mias} conPersona={false} />
        </section>
        <BotonSalir />
      </main>
      <NavDelegado activa="perfil" />
    </>
  );
}
