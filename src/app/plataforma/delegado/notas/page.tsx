"use client";

import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import { assertPuede } from "@/lib/f2/permisos";
import { fechaCorta } from "@/lib/f2/fechas";
import { Bandera } from "@/components/f2/Bandera";
import { CabeceraDelegado, NavDelegado } from "@/components/f2/delegado/Marco";
import { NuevaNota } from "@/components/f2/delegado/Notas";
import { Refresco } from "@/components/f2/Refresco";


const ESTADO = { PENDIENTE: "En revisión de la mesa", ENTREGADA: "Entregada", RECHAZADA: "No la entregó la mesa" } as const;

export default function NotasDelegado() {
  const { yo } = useYo();
  if (!yo?.delegacion) return null;
  const d = yo.delegacion;
  assertPuede(yo, "delegacion.ver", { comiteId: d?.comiteId, delegacionId: d?.id });
  const db = leer();
  const comite = db.comites.find((c) => c.id === d.comiteId)!;
  const dels = db.delegaciones.filter((x) => x.comiteId === comite.id).sort((a, b) => a.orden - b.orden);
  const porId = new Map(dels.map((x) => [x.id, x]));
  const recibidas = db.notas.filter((n) => n.paraId === d.id && n.estado === "ENTREGADA").sort((a, b) => (b.moderadaEn ?? "").localeCompare(a.moderadaEn ?? "")).slice(0, 100);
  const enviadas = db.notas.filter((n) => n.deId === d.id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)).slice(0, 50);
  const fila = (id: string) => porId.get(id);

  return (
    <>
      <CabeceraDelegado romano={comite.romano} color={comite.color} comite={comite.nombre} linea="Notas diplomáticas" />
      <main className="flex flex-1 flex-col gap-4 px-5 pb-5 pt-1.5">
        <h1 className="m-0 text-[24px] font-extrabold">Notas diplomáticas</h1>
        <NuevaNota destinos={dels.filter((x) => x.id !== d!.id).map((x) => ({ id: x.id, nombre: x.nombre }))} hayNoLeidas={recibidas.some((n) => !n.leidaEn)} />
        <section aria-labelledby="h-rec" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
          <h2 id="h-rec" className="m-0 px-4 pb-1 pt-3.5 text-[17px] font-extrabold">Recibidas</h2>
          {recibidas.length === 0 && <p className="m-0 px-4 pb-4 text-[14px] text-[#4C6178]">Todavía no recibes notas.</p>}
          <ul className="m-0 list-none p-0">
            {recibidas.map((n) => {
              const de = fila(n.deId);
              return (
                <li key={n.id} className="flex gap-3 border-t border-[#E3EAF1] px-4 py-3">
                  <Bandera iso={de?.codigoIso} nombre={de?.nombre ?? "?"} ancho={28} alto={21} style={{ marginTop: 2 }} />
                  <div className="flex-1">
                    <div className="flex justify-between gap-2 text-[13px] text-[#4C6178]">
                      <span className={`text-[15px] text-[#042341] ${n.leidaEn ? "font-semibold" : "font-extrabold"}`}>{de?.nombre}</span>
                      <span>{fechaCorta(n.moderadaEn ?? n.creadaEn)}</span>
                    </div>
                    <p className="m-0 mt-0.5 whitespace-pre-wrap">{n.texto}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        <section aria-labelledby="h-env" className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
          <h2 id="h-env" className="m-0 px-4 pb-1 pt-3.5 text-[17px] font-extrabold">Enviadas</h2>
          {enviadas.length === 0 && <p className="m-0 px-4 pb-4 text-[14px] text-[#4C6178]">No has enviado notas.</p>}
          <ul className="m-0 list-none p-0">
            {enviadas.map((n) => (
              <li key={n.id} className="border-t border-[#E3EAF1] px-4 py-3">
                <div className="flex justify-between gap-2 text-[13px] text-[#4C6178]">
                  <span className="font-semibold text-[#042341]">Para {fila(n.paraId)?.nombre}</span>
                  <span>{ESTADO[n.estado]}</span>
                </div>
                <p className="m-0 mt-0.5 whitespace-pre-wrap text-[14px]">{n.texto}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <NavDelegado activa="notas" />
      <Refresco comiteId={comite.id} />
    </>
  );
}
