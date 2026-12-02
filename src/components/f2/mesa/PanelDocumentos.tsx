"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bandera } from "@/components/f2/Bandera";
import { AvisoConexion, useEnVivo } from "@/components/f2/EnVivo";
import { Dialogo, Campo, BotonPrimario, BotonSecundario, MensajeError } from "@/components/f2/Dialogo";
import { restante } from "@/lib/f2/fechas";

export type FilaEntrega = {
  delegacionId: string;
  pais: string;
  iso: string | null;
  delegado: string;
  estado: "ok" | "pend" | "fuera";
  texto: string;
  hora: string;
  accion: "ver" | "recordar" | "prorroga" | null;
  documentoId: string | null;
};

type Plazo = { id: string; titulo: string; cierre: string; cierreLocal: string; cierreTexto: string; rechazoDesde: string; maxMb: number };

const chip = "text-[13px] font-bold px-[9px] py-[3px] rounded-[3px]";
const CHIP: Record<FilaEntrega["estado"], string> = {
  ok: `${chip} bg-[#E1EDF8] text-[#00306F]`,
  pend: `${chip} bg-[#F6E7C8] text-[#6B4A10]`,
  fuera: `${chip} bg-[#FBE3D6] text-[#7A3410]`,
};

async function enviar(url: string, cuerpo: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const d = await r.json().catch(() => ({ ok: false, error: "Respuesta no válida del servidor." }));
  return d as { ok: boolean; error?: string; [k: string]: unknown };
}

export function PanelDocumentos({
  comiteId, gestiona, ahoraServidor, plazos, plazo, filas, resumen,
}: { comiteId: string; gestiona: boolean; ahoraServidor: string; plazos: { id: string; titulo: string }[]; plazo: Plazo | null; filas: FilaEntrega[]; resumen: string }) {
  const router = useRouter();
  const conexion = useEnVivo(comiteId, () => router.refresh());
  const desfase = useRef(new Date(ahoraServidor).getTime() - Date.now());
  useEffect(() => {
    desfase.current = new Date(ahoraServidor).getTime() - Date.now();
  }, [ahoraServidor]);
  const [ahora, setAhora] = useState(() => Date.now() + desfase.current);
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now() + desfase.current), 1000);
    return () => clearInterval(t);
  }, []);

  const [dialogo, setDialogo] = useState<null | { tipo: "crear" | "editar" } | { tipo: "prorroga"; delegacionId: string }>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const sinSubir = filas.filter((f) => f.accion === "recordar").length;

  async function recordar(delegacionId?: string) {
    if (!plazo) return;
    const d = await enviar(`/api/plazos/${plazo.id}/recordar`, delegacionId ? { delegacionId } : {});
    setAviso(d.ok ? `Recordatorio enviado a ${d.enviados} ${d.enviados === 1 ? "delegación" : "delegaciones"}.` : (d.error ?? "No se pudo enviar."));
  }

  const ms = plazo ? new Date(plazo.cierre).getTime() - ahora : 0;
  const [fechaTxt, horaTxt] = plazo ? plazo.cierreTexto.split(" a las ") : ["", ""];

  return (
    <main className="mx-auto flex max-w-[1400px] flex-wrap items-start gap-6 px-6 pb-12 pt-7">
      <section aria-labelledby="h-plazo" className="flex max-w-[420px] flex-[1_1_340px] flex-col gap-4">
        <div role="tablist" aria-label="Documento" className="flex gap-1 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-1">
          {plazos.map((p) => {
            const sel = p.id === plazo?.id;
            return (
              <Link
                key={p.id}
                role="tab"
                aria-selected={sel}
                href={`/plataforma/comite/${comiteId}/documentos?plazo=${p.id}`}
                className={`flex min-h-[44px] flex-1 items-center justify-center rounded-[4px] px-2 text-center text-[14px] no-underline ${sel ? "bg-[#042341] font-bold" : "font-semibold"}`}
                style={{ color: sel ? "#FEFEFE" : "#042341" }}
              >
                {p.titulo}
              </Link>
            );
          })}
          {gestiona && (
            <button type="button" role="tab" aria-selected="false" aria-label="Crear otro plazo" onClick={() => setDialogo({ tipo: "crear" })} className="min-h-[44px] w-11 rounded-[4px] border-0 bg-transparent text-[20px] text-[#00306F]">
              +
            </button>
          )}
        </div>

        {plazo ? (
          <div className="flex flex-col gap-3.5 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-[22px]">
            <h1 id="h-plazo" className="m-0 text-[15px] font-semibold text-[#4C6178]">{ms > 0 ? "El plazo cierra en" : "El plazo cerró"}</h1>
            <div className={`whitespace-nowrap font-anton leading-[.95] ${(ms > 0 ? restante(ms) : "Cerrado").length > 9 ? "text-[58px]" : "text-[72px]"}`}>{ms > 0 ? restante(ms) : "Cerrado"}</div>
            <p className="m-0 text-[16px]">
              {fechaTxt} a las <strong>{horaTxt}</strong>, hora de Ecuador
            </p>
            <div className="flex gap-3 rounded-[4px] bg-[#EEF2F6] p-3.5">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00306F" strokeWidth="2" aria-hidden="true" className="mt-px flex-none">
                <rect x="5" y="11" width="14" height="10" rx="1" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <p className="m-0 text-[14px]">
                La hora la pone el servidor. Cambiar el reloj del celular o la computadora no sirve. Si un archivo termina de llegar a las {plazo.rechazoDesde}, se rechaza y queda registrado.
              </p>
            </div>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px]">
              <dt className="text-[#4C6178]">Formato</dt>
              <dd className="m-0 font-semibold">Solo PDF, hasta {plazo.maxMb} MB</dd>
              <dt className="text-[#4C6178]">Reemplazos</dt>
              <dd className="m-0 font-semibold">Permitidos hasta el cierre</dd>
              <dt className="text-[#4C6178]">Aviso</dt>
              <dd className="m-0 font-semibold">Correo 24 h y 2 h antes</dd>
            </dl>
            {gestiona && (
              <button type="button" onClick={() => setDialogo({ tipo: "editar" })} className="min-h-[44px] rounded-[4px] border border-[#00306F] bg-transparent font-bold text-[#00306F]">
                Editar plazo
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-[22px]">
            <h1 id="h-plazo" className="m-0 text-[17px] font-extrabold">Todavía no hay plazos</h1>
            <p className="mb-0 mt-1.5 text-[#4C6178]">Crea el primero con el botón +.</p>
          </div>
        )}
      </section>

      <section aria-labelledby="h-entregas" className="min-w-0 flex-[999_1_560px] rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]">
          <div>
            <h2 id="h-entregas" className="m-0 text-[20px] font-extrabold">Entregas</h2>
            <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">{resumen || "Sin plazo seleccionado"}</p>
          </div>
          {plazo && (
            <div className="flex flex-wrap gap-2">
              {(gestiona || false) && sinSubir > 0 && (
                <button type="button" onClick={() => recordar()} className="min-h-[44px] rounded-[4px] border border-[#B8C7D6] bg-transparent px-3.5 font-semibold text-[#042341]">
                  Recordar a {sinSubir === 1 ? "1 delegación" : `los ${sinSubir}`}
                </button>
              )}
              <a href={`/api/plazos/${plazo.id}/zip`} className="flex min-h-[44px] items-center rounded-[4px] bg-[#00306F] px-3.5 font-bold no-underline" style={{ color: "#FEFEFE" }}>
                Descargar todos
              </a>
            </div>
          )}
        </div>
        {aviso && (
          <p role="status" className="mx-5 mb-3 mt-0 rounded-[4px] bg-[#E1EDF8] px-3.5 py-2 text-[14px] text-[#00306F]">
            {aviso}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse">
            <thead>
              <tr className="border-t border-[#D5DEE7] text-left text-[13px] text-[#4C6178]">
                <th scope="col" className="px-5 py-2.5 font-semibold">Delegación</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Estado</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Última subida</th>
                <th scope="col" className="px-5 py-2.5 text-right font-semibold"><span className="sr-only">Acción</span></th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.delegacionId} className="border-t border-[#E3EAF1]">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Bandera iso={f.iso} nombre={f.pais} ancho={36} alto={27} />
                      <div>
                        <div className="font-bold">{f.pais}</div>
                        <div className="text-[13px] text-[#4C6178]">{f.delegado}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3"><span className={CHIP[f.estado]}>{f.texto}</span></td>
                  <td className="p-3 text-[14px] text-[#4C6178]">{f.hora}</td>
                  <td className="px-5 py-3 text-right">
                    {f.accion === "ver" && f.documentoId && (
                      <a href={`/api/documentos/${f.documentoId}`} className="inline-flex min-h-[44px] items-center text-[14px] font-bold">
                        Ver PDF<span className="sr-only"> de {f.pais}</span>
                      </a>
                    )}
                    {f.accion === "recordar" && gestiona && (
                      <button type="button" onClick={() => recordar(f.delegacionId)} className="min-h-[44px] border-0 bg-transparent p-0 text-[14px] font-bold text-[#00306F] underline">
                        Recordar<span className="sr-only"> a {f.pais}</span>
                      </button>
                    )}
                    {f.accion === "prorroga" && gestiona && (
                      <button type="button" onClick={() => setDialogo({ tipo: "prorroga", delegacionId: f.delegacionId })} className="min-h-[44px] border-0 bg-transparent p-0 text-[14px] font-bold text-[#00306F] underline">
                        Dar prórroga<span className="sr-only"> a {f.pais}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 border-t border-[#D5DEE7] px-5 py-3.5 text-[13px] text-[#4C6178]">
          Una prórroga es solo para una delegación, con motivo escrito, y el comité organizador la ve en la bitácora.
        </p>
      </section>

      {dialogo?.tipo === "crear" && (
        <DialogoPlazo titulo="Crear otro plazo" alCerrar={() => setDialogo(null)} alGuardar={(d) => enviar(`/api/comites/${comiteId}/plazos`, d)} />
      )}
      {dialogo?.tipo === "editar" && plazo && (
        <DialogoPlazo titulo="Editar plazo" inicial={{ titulo: plazo.titulo, cierre: plazo.cierreLocal }} alCerrar={() => setDialogo(null)} alGuardar={(d) => enviar(`/api/plazos/${plazo.id}`, d)} />
      )}
      {dialogo?.tipo === "prorroga" && plazo && (
        <DialogoProrroga plazo={plazo} fila={filas.find((f) => f.delegacionId === dialogo.delegacionId)!} alCerrar={() => setDialogo(null)} />
      )}
      <AvisoConexion estado={conexion} />
    </main>
  );
}

function DialogoPlazo({ titulo, inicial, alCerrar, alGuardar }: { titulo: string; inicial?: { titulo: string; cierre: string }; alCerrar: () => void; alGuardar: (d: { titulo: string; cierre: string }) => Promise<{ ok: boolean; error?: string }> }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialogo titulo={titulo} alCerrar={alCerrar}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const r = await alGuardar({ titulo: String(fd.get("titulo")), cierre: String(fd.get("cierre")) });
          if (!r.ok) return setError(r.error ?? "No se pudo guardar.");
          alCerrar();
          router.refresh();
        }}
      >
        <Campo etiqueta="Nombre del documento" id="p-titulo">
          <input id="p-titulo" name="titulo" required minLength={3} maxLength={120} defaultValue={inicial?.titulo ?? ""} className="campo" />
        </Campo>
        <Campo etiqueta="Cierre (hora de Ecuador)" id="p-cierre" ayuda="Se aceptan archivos hasta ese segundo inclusive.">
          <input id="p-cierre" name="cierre" type="datetime-local" step={1} required defaultValue={inicial?.cierre ?? ""} className="campo" />
        </Campo>
        <MensajeError texto={error} />
        <div className="flex flex-wrap gap-2">
          <BotonPrimario type="submit">Guardar</BotonPrimario>
          <BotonSecundario type="button" onClick={alCerrar}>Cancelar</BotonSecundario>
        </div>
      </form>
    </Dialogo>
  );
}

function DialogoProrroga({ plazo, fila, alCerrar }: { plazo: Plazo; fila: FilaEntrega; alCerrar: () => void }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialogo titulo={`Prórroga para ${fila.pais}`} alCerrar={alCerrar}>
      <p className="mb-4 mt-0 text-[14px] text-[#4C6178]">Solo para esta delegación. El motivo queda en la bitácora y lo ve el comité organizador.</p>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const r = await enviar(`/api/plazos/${plazo.id}/prorroga`, { delegacionId: fila.delegacionId, nuevoCierre: String(fd.get("cierre")), motivo: String(fd.get("motivo")) });
          if (!r.ok) return setError(r.error ?? "No se pudo guardar.");
          alCerrar();
          router.refresh();
        }}
      >
        <Campo etiqueta="Nuevo cierre (hora de Ecuador)" id="pr-cierre">
          <input id="pr-cierre" name="cierre" type="datetime-local" step={1} required className="campo" />
        </Campo>
        <Campo etiqueta="Motivo" id="pr-motivo">
          <textarea id="pr-motivo" name="motivo" required minLength={5} maxLength={500} className="campo" />
        </Campo>
        <MensajeError texto={error} />
        <div className="flex flex-wrap gap-2">
          <BotonPrimario type="submit">Dar prórroga</BotonPrimario>
          <BotonSecundario type="button" onClick={alCerrar}>Cancelar</BotonSecundario>
        </div>
      </form>
    </Dialogo>
  );
}
