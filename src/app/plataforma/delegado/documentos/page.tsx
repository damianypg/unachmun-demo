"use client";

import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import { assertPuede } from "@/lib/f2/permisos";
import { fechaCorta, fechaLarga, restante } from "@/lib/f2/fechas";
import { CabeceraDelegado, NavDelegado } from "@/components/f2/delegado/Marco";
import { Subir } from "@/components/f2/delegado/Subir";
import { Refresco } from "@/components/f2/Refresco";


export default function DocumentosDelegado() {
  const { yo } = useYo();
  if (!yo?.delegacion) return null;
  const d = yo.delegacion;
  assertPuede(yo, "delegacion.ver", { comiteId: d?.comiteId, delegacionId: d?.id });
  const db = leer();
  const comite = db.comites.find((c) => c.id === d.comiteId)!;
  const ahora = new Date();
  const plazos = db.plazos
    .filter((p) => p.comiteId === comite.id)
    .sort((a, b) => a.cierre.localeCompare(b.cierre))
    .map((p) => ({
      ...p,
      cierre: new Date(p.cierre),
      prorrogas: db.prorrogas.filter((x) => x.plazoId === p.id && x.delegacionId === d.id).map((x) => ({ ...x, nuevoCierre: new Date(x.nuevoCierre) })),
      documentos: db.documentos.filter((x) => x.plazoId === p.id && x.delegacionId === d.id).sort((a, b) => b.version - a.version).map((x) => ({ ...x, subidoEn: new Date(x.subidoEn) })),
    }));
  return (
    <>
      <CabeceraDelegado romano={comite.romano} color={comite.color} comite={comite.nombre} linea="Documentos" />
      <main className="flex flex-1 flex-col gap-4 px-5 pb-5 pt-1.5">
        <h1 className="m-0 text-[24px] font-extrabold">Tus documentos</h1>
        <p className="m-0 flex gap-2.5 rounded-[4px] bg-[#E3EAF1] p-3 text-[14px]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00306F" strokeWidth="2" aria-hidden="true" className="flex-none"><rect x="5" y="11" width="14" height="10" rx="1" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          En la plataforma real la hora la pone el servidor: si el archivo termina de llegar después del cierre, se rechaza. En la demo el PDF no sale de tu navegador.
        </p>
        {plazos.length === 0 && <p className="m-0 text-[#4C6178]">La mesa todavía no abrió plazos de entrega.</p>}
        {[...plazos].sort((a, b) => Number((a.prorrogas[0]?.nuevoCierre ?? a.cierre) <= ahora) - Number((b.prorrogas[0]?.nuevoCierre ?? b.cierre) <= ahora)).map((p) => {
          const prorroga = p.prorrogas[0];
          const cierre = prorroga?.nuevoCierre ?? p.cierre;
          const abierto = cierre > ahora;
          const ultimo = p.documentos[0];
          return (
            <section key={p.id} aria-labelledby={`h-${p.id}`} className="flex flex-col gap-3 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 id={`h-${p.id}`} className="m-0 text-[17px] font-extrabold">{p.titulo}</h2>
                <span className="font-anton text-[24px]">{abierto ? restante(cierre.getTime() - ahora.getTime()) : "Cerrado"}</span>
              </div>
              <p className="m-0 text-[14px] text-[#4C6178]">
                {abierto ? "Cierra" : "Cerró"} el {fechaLarga(cierre).replace(/^./, (c) => c.toLocaleLowerCase("es"))}, hora de Ecuador.
                {prorroga ? " Tienes una prórroga de la mesa." : ""} Solo PDF, hasta {Math.round(p.maxBytes / 1048576)} MB.
              </p>
              {ultimo ? (
                <p className="m-0 text-[14px] font-semibold text-[#00306F]">Subido, versión {ultimo.version} ({fechaCorta(ultimo.subidoEn, ahora)})</p>
              ) : (
                <p className="m-0 text-[14px] font-semibold text-[#8A3A12]">{abierto ? "Aún no lo subes" : "No lo subiste a tiempo"}</p>
              )}
              {abierto && <Subir plazoId={p.id} maxMb={Math.round(p.maxBytes / 1048576)} texto={ultimo ? "Reemplazar el archivo" : "Subir PDF"} />}
              {p.documentos.length > 0 && (
                <details>
                  <summary className="flex min-h-[44px] cursor-pointer items-center text-[14px] font-semibold">Historial ({p.documentos.length})</summary>
                  <ul className="m-0 list-none p-0">
                    {p.documentos.map((doc) => (
                      <li key={doc.id} className="flex items-center justify-between gap-2 border-t border-[#E3EAF1] py-2 text-[14px]">
                        <span>Versión {doc.version} · {fechaCorta(doc.subidoEn, ahora)}</span>
                        <a href={`/api/documentos/${doc.id}`} className="inline-flex min-h-[44px] items-center font-bold">Descargar<span className="sr-only"> la versión {doc.version}</span></a>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          );
        })}
      </main>
      <NavDelegado activa="documentos" />
      <Refresco comiteId={comite.id} />
    </>
  );
}
