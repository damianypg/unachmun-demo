"use client";

import { useYo } from "@/demo/hooks";
import Link from "next/link";
import { panelGeneral } from "@/lib/f2/panel";
import { puede } from "@/lib/f2/permisos";
import { BotonAccion } from "@/components/f2/org/BotonAccion";
import { RefrescoGlobal } from "@/components/f2/org/RefrescoGlobal";


const chip = "text-[13px] font-bold px-[9px] py-[3px] rounded-[3px]";
const CHIP = {
  ok: `${chip} bg-[#E1EDF8] text-[#00306F]`,
  voto: `${chip} bg-[#042341] text-[#FEFEFE]`,
  alerta: `${chip} bg-[#FBE3D6] text-[#7A3410]`,
  pausa: `${chip} bg-[#E3EAF1] text-[#4C6178]`,
} as const;

export default function Organizador() {
  const { yo } = useYo();
  if (!yo) return null;
  const gestiona = puede(yo, "organizacion.gestionar");
  const { filas, alertas: todas, resumen } = panelGeneral();
  const alertas = todas.filter((a) => a.tipo !== "amonestacion" || puede(yo, "amonestacion.ver"));
  return (
    <main className="mx-auto flex max-w-[1400px] flex-col gap-7 px-6 pb-12 pt-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-[30px] font-extrabold">Cómo van los comités</h1>
          <p className="mb-0 mt-1 text-[#4C6178]">{resumen}</p>
        </div>
        <details className="relative">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] px-4 font-semibold">Exportar a Excel</summary>
          <div className="absolute right-0 z-30 mt-1.5 flex min-w-[220px] flex-col rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-1 shadow-[0_10px_24px_rgba(4,35,65,.16)]">
            {[["asistencia", "Asistencia"], ["entregas", "Entregas de documentos"], ["votaciones", "Votaciones"], ["puntajes", "Puntajes"]].map(([k, t]) => (
              <a key={k} href={`/api/org/exportar/${k}`} className="flex min-h-[44px] items-center rounded-[4px] px-3 font-semibold no-underline hover:bg-[#EEF2F6]" style={{ color: "#042341" }}>{t} (.csv)</a>
            ))}
          </div>
        </details>
      </div>

      <section aria-labelledby="h-atencion" className="flex flex-col gap-2.5">
        <h2 id="h-atencion" className="m-0 text-[17px] font-extrabold">Necesita atención</h2>
        {alertas.length === 0 && <p className="m-0 text-[#4C6178]">Todo en orden por ahora.</p>}
        <div className="grid gap-2.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(360px, 100%), 1fr))" }}>
          {alertas.map((a, i) => (
            <div key={i} className={`flex items-center gap-3 rounded-[6px] border bg-[#FBFCFD] px-4 py-3.5 ${a.grave ? "border-[#E6B999]" : "border-[#D5DEE7]"}`}>
              <div className="flex-1">
                <div className="font-bold">{a.titulo}</div>
                <div className="text-[14px] text-[#4C6178]">{a.detalle}</div>
              </div>
              {a.tipo === "quorum" && (
                <Link href={`/plataforma/comite/${a.comiteId}`} className="flex min-h-[44px] items-center rounded-[4px] border border-[#00306F] px-3 text-[14px] font-bold no-underline">Ver comité</Link>
              )}
              {a.tipo === "amonestacion" && (
                <Link href="/plataforma/organizador/amonestaciones" className="flex min-h-[44px] items-center rounded-[4px] border border-[#00306F] px-3 text-[14px] font-bold no-underline">Ver detalle</Link>
              )}
              {a.tipo === "documentos" && gestiona && (
                <BotonAccion url={`/api/plazos/${a.plazoId}/recordar`} texto="Recordarles" exito="Enviado a {enviados}" />
              )}
              {a.tipo === "invitaciones" && gestiona && (
                <BotonAccion url="/api/org/invitaciones/reenviar" texto="Reenviar" exito="Reenviadas: {enviados}" />
              )}
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-tabla" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
        <h2 id="h-tabla" className="m-0 border-b border-[#D5DEE7] px-5 py-4 text-[17px] font-extrabold">Los {filas.length} comités</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="text-left text-[13px] text-[#4C6178]">
                <th scope="col" className="px-5 py-2.5 font-semibold">Comité</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Ahora</th>
                <th scope="col" className="w-[180px] px-3 py-2.5 font-semibold">Asistencia</th>
                <th scope="col" className="w-[180px] px-3 py-2.5 font-semibold">Position papers</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">Votaciones</th>
                <th scope="col" className="px-5 py-2.5 font-semibold">Mesa</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((c) => (
                <tr key={c.id} className="fila border-t border-[#E3EAF1]">
                  <td className="px-5 py-3">
                    <Link href={`/plataforma/comite/${c.id}`} className="flex min-h-[44px] items-center gap-3 no-underline" style={{ color: "#042341" }}>
                      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-[4px] font-cinzel text-[13px] font-bold text-[#E8D8A8]" style={{ background: c.color }}>{c.romano}</span>
                      <span className="font-bold">{c.nombre}</span>
                    </Link>
                  </td>
                  <td className="p-3"><span className={CHIP[c.estado.tipo]}>{c.estado.texto}</span></td>
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-[42px] font-bold">{c.asistencia}%</span>
                      <span className="h-1.5 flex-1 rounded-[3px] bg-[#E3EAF1]"><span className="block h-1.5 rounded-[3px]" style={{ width: `${c.asistencia}%`, background: c.asistencia < 50 ? "#B4531F" : "#00306F" }} /></span>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2.5" title={c.plazo ?? undefined}>
                      <span className="w-[42px] font-bold">{c.entregados}/{c.total}</span>
                      <span className="h-1.5 flex-1 rounded-[3px] bg-[#E3EAF1]"><span className="block h-1.5 rounded-[3px] bg-[#C9A064]" style={{ width: `${c.total ? Math.round((c.entregados / c.total) * 100) : 0}%` }} /></span>
                    </div>
                  </td>
                  <td className="p-3 text-right font-bold">{c.votaciones}</td>
                  <td className="px-5 py-3 text-[14px] text-[#4C6178]">{c.mesa}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <RefrescoGlobal />
    </main>
  );
}
