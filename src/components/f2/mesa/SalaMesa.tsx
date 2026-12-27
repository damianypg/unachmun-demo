"use client";

import { useState } from "react";
import type { EstadoSala } from "@/lib/f2/sala";
import { Bandera } from "@/components/f2/Bandera";
import { AvisoConexion } from "@/components/f2/EnVivo";
import { BotonPrimario, BotonSecundario, Campo, Dialogo, MensajeError } from "@/components/f2/Dialogo";
import { Asistencia } from "./Asistencia";
import { Debate } from "./Debate";
import { DialogoAdhoc } from "./DialogoAdhoc";
import { useSala } from "./usarSala";
import { tarjeta, type Accion, type Del, type Momento } from "./tipos";

const MODOS: [Momento, string][] = [
  ["DEBATE_GENERAL", "Debate general"],
  ["CAUCUS_MODERADO", "Caucus moderado"],
  ["CAUCUS_SIMPLE", "Caucus simple"],
  ["ANTEPROYECTOS", "Anteproyectos"],
  ["VOTACION", "Votación"],
];
const NOTA: Record<Momento, string> = {
  ASISTENCIA: "",
  DEBATE_GENERAL: "Mensajes abiertos. Las enmiendas se abren en Anteproyectos.",
  CAUCUS_MODERADO: "Mensajes abiertos. Las enmiendas se abren en Anteproyectos.",
  CAUCUS_SIMPLE: "Mensajes abiertos. Las enmiendas se abren en Anteproyectos.",
  ANTEPROYECTOS: "Mensajes y enmiendas abiertos.",
  VOTACION: "Mensajes y enmiendas cerrados mientras se vota.",
};

// Estilos del cartel (maqueta Main.dc.html)
const CARTEL: React.CSSProperties = {
  position: "relative", minHeight: 138, padding: "14px 14px 12px", display: "flex", flexDirection: "column", alignItems: "flex-start",
  gap: 2, textAlign: "left", borderRadius: 4, boxSizing: "border-box", width: "100%",
};
const LOOK: Record<string, React.CSSProperties> = {
  A: { background: "#E3EAF1", color: "#4C6178", border: "1px dashed #9FB2C6" },
  FAVOR: { background: "#00306F", color: "#FEFEFE", border: "1px solid #00306F" },
  CONTRA: { background: "#FBE3D6", color: "#7A3410", border: "2px solid #B4531F" },
  ABSTENCION: { background: "#FBFCFD", color: "#4C6178", border: "1px solid #B8C7D6" },
  N: { background: "#FBFCFD", color: "#4C6178", border: "1px dashed #B8C7D6" },
};
const ETQ_VOTO = { FAVOR: "A favor", CONTRA: "En contra", ABSTENCION: "Abstención", N: "Sin votar" } as const;
const CICLO_VOTO = { N: "FAVOR", FAVOR: "CONTRA", CONTRA: "ABSTENCION", ABSTENCION: "FAVOR" } as const;

/** Sesión en vivo de la mesa: asistencia, debate con lista de oradores o votación, según el momento. */
export function SalaMesa({ inicial, gestiona }: { inicial: EstadoSala; gestiona: boolean }) {
  const { e, ahora, error, setError, ocupado, accion, conexion } = useSala(inicial, gestiona);
  const [dialogo, setDialogo] = useState<null | "mocion" | "resolucion" | "ceder" | "terminar" | "adhoc">(null);
  // La lista se puede abrir en pleno debate (alguien llega tarde) sin cambiar el momento ni cortar al orador.
  const [verLista, setVerLista] = useState(false);

  const m = e.momento;
  const enVotacion = m === "VOTACION";
  const sesionAbierta = e.sesion && !e.sesion.fin ? e.sesion : null;
  const turno = e.estrado.turno;
  const enAsistencia = m === "ASISTENCIA";

  function votoManual(d: Del) {
    if (!gestiona || d.estado === "A" || d.sinVoto || !e.votacion) return;
    let sentido: "FAVOR" | "CONTRA" | "ABSTENCION" = CICLO_VOTO[(d.voto ?? "N") as keyof typeof CICLO_VOTO];
    if (sentido === "ABSTENCION" && e.votacion.deFondo && d.estado === "PV") sentido = "FAVOR";
    return accion({ accion: "voto.manual", delegacionId: d.id, sentido });
  }

  const mociones = (gestiona || e.mociones.length > 0) && (
            <section aria-labelledby="h-mociones" className={`${tarjeta} flex flex-col gap-2 px-[18px] py-3.5`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 id="h-mociones" className="m-0 text-[17px] font-extrabold">Mociones</h2>
                <span className="text-[13px] text-[#4C6178]">{e.mociones.length ? `${e.mociones.length} ${e.mociones.length === 1 ? "propuesta" : "propuestas"}` : "Ninguna propuesta"}</span>
              </div>
              {e.mociones.map((mo) => (
                <div key={mo.id} className="flex flex-wrap items-center gap-2 border-t border-[#E3EAF1] pt-2">
                  {mo.propone && <Bandera iso={mo.propone.iso} nombre={mo.propone.nombre} ancho={28} alto={21} />}
                  <div className="min-w-[110px] flex-1">
                    <div className="font-semibold">{mo.nombre}{mo.tema ? `: ${mo.tema}` : ""}</div>
                    <div className="text-[13px] text-[#4C6178]">
                      {[mo.propone ? `Propone ${mo.propone.nombre}` : null, mo.detalle || null, mo.mayoria === "DOS_TERCIOS" ? "dos tercios" : "mayoría simple"].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                  {gestiona && (
                    <>
                      <button type="button" disabled={ocupado || !!e.votacion} onClick={() => accion({ accion: "mocion.votar", mocionId: mo.id })} className="min-h-[44px] rounded-[4px] border-0 bg-[#00306F] px-3 text-[13px] font-bold text-[#FEFEFE] disabled:opacity-50">
                        Votar
                      </button>
                      <button type="button" disabled={ocupado} onClick={() => accion({ accion: "mocion.retirar", mocionId: mo.id })} aria-label={`Retirar la moción ${mo.nombre}`} className="h-11 w-8 rounded-[4px] border-0 bg-transparent text-[18px] text-[#4C6178]">
                        ×
                      </button>
                    </>
                  )}
                </div>
              ))}
              {gestiona && (
                <button type="button" onClick={() => setDialogo("mocion")} className="mt-1 min-h-[44px] rounded-[4px] border border-[#00306F] bg-transparent font-bold text-[#00306F]">
                  Registrar una moción
                </button>
              )}
            </section>
  );

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-6 pb-10 pt-5 max-[600px]:px-4">
      {error && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-[6px] border border-[#E6B999] bg-[#FBE3D6] px-4 py-3 text-[14px] text-[#7A3410]">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Cerrar aviso" className="-my-2 h-11 w-11 flex-none rounded-[4px] border-0 bg-transparent text-[20px] text-[#7A3410]">×</button>
        </div>
      )}

      {!enAsistencia && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div role="group" aria-label="Momento de la sesión" className="flex flex-wrap gap-1 rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-1">
            {MODOS.map(([k, nombre]) => {
              const on = m === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  disabled={!gestiona || ocupado}
                  onClick={() => { setVerLista(false); if (!on) void accion({ accion: "momento", momento: k }); }}
                  className="min-h-[44px] rounded-[4px] border-0 px-4 text-[14px] disabled:cursor-default"
                  style={on ? { background: "#042341", color: "#FEFEFE", fontWeight: 700 } : { background: "transparent", color: "#042341", fontWeight: 600 }}
                >
                  {nombre}
                </button>
              );
            })}
          </div>
          <button type="button" aria-pressed={verLista} onClick={() => setVerLista(!verLista)} className="min-h-[44px] rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] px-3.5 text-[14px] font-semibold text-[#042341]">
            {verLista ? "Cerrar asistencia" : "Ver asistencia"}
          </button>
          {gestiona && sesionAbierta && (
            <button type="button" onClick={() => setDialogo("terminar")} className="min-h-[44px] border-0 bg-transparent px-1 text-[14px] font-semibold text-[#00306F] underline">Terminar la sesión {sesionAbierta.numero}</button>
          )}
          <p className="m-0 basis-full text-[14px] text-[#4C6178]">{NOTA[m]}</p>
          {e.ultimaVotacion && !enVotacion && (
            <p role="status" className="m-0 rounded-[4px] bg-[#E1EDF8] px-3 py-2 text-[14px] text-[#00306F]">
              {e.ultimaVotacion.titulo}: {e.ultimaVotacion.aprobada ? "pasó" : "no pasó"} ({e.ultimaVotacion.favor} a favor, {e.ultimaVotacion.contra} en contra, {e.ultimaVotacion.abstencion} abstenciones)
            </p>
          )}
        </div>
      )}

      {!sesionAbierta && (
        <div className={`${tarjeta} flex flex-wrap items-center gap-3 px-[18px] py-3.5`}>
          <div className="flex-1">
            <div className="font-bold">No hay una sesión en curso</div>
            <div className="text-[14px] text-[#4C6178]">Al iniciarla empiezas por la lista de asistencia.</div>
          </div>
          {gestiona && (
            <button type="button" disabled={ocupado} onClick={() => accion({ accion: "sesion.iniciar" })} className="min-h-[44px] rounded-[4px] border-0 bg-[#00306F] px-4 font-bold text-[#FEFEFE]">
              Iniciar la sesión {(e.sesion?.numero ?? 0) + 1}
            </button>
          )}
        </div>
      )}

      {enAsistencia || verLista ? (
        <Asistencia e={e} gestiona={gestiona} ocupado={ocupado} accion={accion} alAgregar={() => setDialogo("adhoc")} alVolver={enAsistencia ? undefined : () => setVerLista(false)} />
      ) : enVotacion ? (
        <div className="flex flex-wrap items-start gap-6">
          <section aria-labelledby="h-pleno" className="flex min-w-0 flex-[999_1_620px] flex-col gap-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <h1 id="h-pleno" className="m-0 text-[24px] font-extrabold">Así vota cada delegación</h1>
              {gestiona && e.votacion && <p className="m-0 text-[14px] text-[#4C6178]">Toca un cartel para registrar un voto a mano</p>}
            </div>
            <div className="grid gap-2.5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(168px, 100%), 1fr))" }}>
              {e.delegaciones.filter((d) => !d.sinVoto).map((d) => {
                const k = d.estado === "A" ? "A" : (d.voto ?? "N");
                const etiqueta = d.estado === "A" ? "Ausente" : ETQ_VOTO[k as keyof typeof ETQ_VOTO];
                return (
                  <button key={d.id} type="button" className="cartel" onClick={() => votoManual(d)} aria-disabled={!gestiona || !e.votacion || undefined} aria-label={`${d.nombre}, ${etiqueta}`} style={{ ...CARTEL, ...LOOK[k], cursor: gestiona && e.votacion ? "pointer" : "default" }}>
                    <Bandera iso={d.iso} nombre={d.nombre} ancho={40} alto={30} style={{ marginBottom: 8 }} sobreOscuro={k === "FAVOR"} />
                    <span className="text-[16px] font-extrabold leading-[1.2]">{d.nombre}</span>
                    <span className="text-[13px] opacity-85">{d.delegado ?? "Sin delegado"}</span>
                    <span className="mt-auto text-[12px] font-bold">{etiqueta}</span>
                  </button>
                );
              })}
            </div>
          </section>
          <aside aria-label="Conteo" className="flex min-w-0 max-w-[460px] flex-[1_1_380px] flex-col gap-4">
          {enVotacion && e.votacion && (
            <section className={`${tarjeta} flex flex-col gap-4 p-[22px]`}>
              <div>
                <div className="text-[13px] text-[#4C6178]">
                  Votación abierta, requiere {e.votacion.mayoria === "DOS_TERCIOS" ? "dos tercios" : "mayoría simple"}
                  {e.votacion.deFondo ? ", de fondo" : ""}
                  {e.votacion.nominal ? ", nominal" : ""}
                </div>
                <h2 className="mb-0 mt-1 text-[20px] font-extrabold [text-wrap:pretty]">{e.votacion.titulo}</h2>
                {e.votacion.detalle && <div className="mt-1 text-[13px] text-[#4C6178]">{e.votacion.detalle}</div>}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div><div className="font-anton text-[48px] leading-none text-[#00306F]">{e.votacion.favor}</div><div className="text-[13px] font-semibold">A favor</div></div>
                <div><div className="font-anton text-[48px] leading-none text-[#B4531F]">{e.votacion.contra}</div><div className="text-[13px] font-semibold">En contra</div></div>
                <div><div className="font-anton text-[48px] leading-none text-[#4C6178]">{e.votacion.abstencion}</div><div className="text-[13px] font-semibold">Abstención</div></div>
              </div>
              <p className="m-0 text-[14px]" aria-live="polite">
                {e.votacion.sinVotar > 0
                  ? `Faltan ${e.votacion.sinVotar} ${e.votacion.sinVotar === 1 ? "delegación" : "delegaciones"} por votar. Con ${e.votacion.necesarios} votos a favor la moción pasa.`
                  : e.votacion.favor >= e.votacion.necesarios
                    ? `La moción pasa, tiene ${e.votacion.favor} votos a favor.`
                    : "La moción no pasa."}
              </p>
              {gestiona && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={ocupado} onClick={() => accion({ accion: "votacion.cerrar", votacionId: e.votacion!.id })} className="min-h-[48px] flex-[1_1_160px] rounded-[4px] border-0 bg-[#00306F] text-[15px] font-bold text-[#FEFEFE]">
                    Cerrar votación
                  </button>
                  <button type="button" disabled={ocupado} onClick={() => accion({ accion: "votacion.anular", votacionId: e.votacion!.id })} className="min-h-[48px] flex-[1_1_120px] rounded-[4px] border border-[#B8C7D6] bg-transparent font-semibold text-[#042341]">
                    Anular
                  </button>
                </div>
              )}
            </section>
          )}

          {enVotacion && !e.votacion && (
            <section className={`${tarjeta} flex flex-col gap-3 p-[22px]`}>
              <h2 className="m-0 text-[17px] font-extrabold">No hay una votación abierta</h2>
              <p className="m-0 text-[14px] text-[#4C6178]">Somete a votación una moción de la lista o una resolución.</p>
              {gestiona && (
                <button type="button" onClick={() => setDialogo("resolucion")} className="min-h-[48px] rounded-[4px] border-0 bg-[#00306F] font-bold text-[#FEFEFE]">
                  Votar una resolución
                </button>
              )}
            </section>
          )}

            {mociones}
          </aside>
        </div>
      ) : (
        <Debate e={e} ahora={ahora} gestiona={gestiona} ocupado={ocupado} accion={accion} alAgregar={() => setDialogo("adhoc")} alCeder={() => setDialogo("ceder")} mociones={mociones} />
      )}

      {dialogo === "adhoc" && <DialogoAdhoc e={e} accion={accion} alCerrar={() => setDialogo(null)} />}
      {dialogo === "mocion" && <DialogoMocion delegaciones={e.delegaciones.filter((d) => d.estado !== "A")} alCerrar={() => setDialogo(null)} accion={accion} />}
      {dialogo === "resolucion" && <DialogoResolucion alCerrar={() => setDialogo(null)} accion={accion} />}
      {dialogo === "ceder" && turno && (
        <DialogoCeder delegaciones={e.delegaciones.filter((d) => d.estado !== "A" && d.id !== turno.delegacionId)} de={turno.nombre} alCerrar={() => setDialogo(null)} accion={accion} />
      )}
      {dialogo === "terminar" && sesionAbierta && (
        <Dialogo titulo={`Terminar la sesión ${sesionAbierta.numero}`} alCerrar={() => setDialogo(null)}>
          <p className="mb-4 mt-0">Se cierra la sesión, se vacía la lista de oradores y se descartan los pedidos de palabra pendientes. La asistencia queda guardada.</p>
          <div className="flex flex-wrap gap-2">
            <BotonPrimario type="button" onClick={async () => (await accion({ accion: "sesion.terminar" })) && setDialogo(null)}>Terminar la sesión</BotonPrimario>
            <BotonSecundario type="button" onClick={() => setDialogo(null)}>Cancelar</BotonSecundario>
          </div>
        </Dialogo>
      )}
      <AvisoConexion estado={conexion} />
    </div>
  );
}

function DialogoMocion({ delegaciones, alCerrar, accion }: { delegaciones: Del[]; alCerrar: () => void; accion: Accion }) {
  const [tipo, setTipo] = useState("CAUCUS_MODERADO");
  const [error, setError] = useState<string | null>(null);
  const caucus = tipo === "CAUCUS_MODERADO" || tipo === "CAUCUS_SIMPLE";
  return (
    <Dialogo titulo="Registrar una moción" alCerrar={alCerrar}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.currentTarget);
          const min = Number(fd.get("minutos") || 0);
          const seg = Number(fd.get("porOrador") || 0);
          const ok = await accion({
            accion: "mocion.crear", tipo, tema: String(fd.get("tema") || "") || null, propuestaPorId: String(fd.get("propone") || "") || null,
            duracionSeg: caucus && min ? Math.round(min * 60) : null, tiempoPorOradorSeg: tipo === "CAUCUS_MODERADO" && seg ? seg : null,
            mayoria: String(fd.get("mayoria")),
          });
          if (ok) alCerrar();
          else setError("Revisa los datos de la moción.");
        }}
      >
        <Campo etiqueta="Tipo de moción" id="m-tipo">
          <select id="m-tipo" value={tipo} onChange={(ev) => setTipo(ev.target.value)} className="campo">
            <option value="CAUCUS_MODERADO">Caucus moderado</option>
            <option value="CAUCUS_SIMPLE">Caucus simple</option>
            <option value="CIERRE_DEBATE">Cierre del debate</option>
            <option value="SUSPENSION">Suspensión de la sesión</option>
            <option value="APLAZAMIENTO">Aplazamiento del debate</option>
            <option value="VOTACION_RESOLUCION">Votación de la resolución</option>
            <option value="OTRA">Otra</option>
          </select>
        </Campo>
        <Campo etiqueta="La propone" id="m-propone">
          <select id="m-propone" name="propone" className="campo" defaultValue="">
            <option value="">La mesa</option>
            {delegaciones.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Tema" id="m-tema">
          <input id="m-tema" name="tema" maxLength={300} className="campo" placeholder="Corredores humanitarios" />
        </Campo>
        {caucus && (
          <div className="flex flex-wrap gap-3">
            <div className="flex-[1_1_140px]">
              <Campo etiqueta="Duración total (min)" id="m-min">
                <input id="m-min" name="minutos" type="number" min={1} max={180} step={1} required defaultValue={10} className="campo w-full" />
              </Campo>
            </div>
            {tipo === "CAUCUS_MODERADO" && (
              <div className="flex-[1_1_140px]">
                <Campo etiqueta="Por orador (s)" id="m-seg">
                  <input id="m-seg" name="porOrador" type="number" min={10} max={600} step={5} required defaultValue={60} className="campo w-full" />
                </Campo>
              </div>
            )}
          </div>
        )}
        <Campo etiqueta="Mayoría requerida" id="m-mayoria">
          <select id="m-mayoria" name="mayoria" className="campo" defaultValue={tipo === "CIERRE_DEBATE" ? "DOS_TERCIOS" : "SIMPLE"} key={tipo}>
            <option value="SIMPLE">Mayoría simple</option>
            <option value="DOS_TERCIOS">Dos tercios</option>
          </select>
        </Campo>
        <MensajeError texto={error} />
        <div className="flex flex-wrap gap-2">
          <BotonPrimario type="submit">Registrar</BotonPrimario>
          <BotonSecundario type="button" onClick={alCerrar}>Cancelar</BotonSecundario>
        </div>
      </form>
    </Dialogo>
  );
}

function DialogoResolucion({ alCerrar, accion }: { alCerrar: () => void; accion: Accion }) {
  return (
    <Dialogo titulo="Votar una resolución" alCerrar={alCerrar}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.currentTarget);
          const ok = await accion({ accion: "votacion.abrir", titulo: String(fd.get("titulo")), mayoria: String(fd.get("mayoria")), deFondo: fd.get("fondo") === "on", nominal: fd.get("nominal") === "on" });
          if (ok) alCerrar();
        }}
      >
        <Campo etiqueta="Qué se vota" id="r-titulo">
          <input id="r-titulo" name="titulo" required minLength={3} maxLength={300} className="campo" placeholder="Proyecto de resolución 1.1" />
        </Campo>
        <Campo etiqueta="Mayoría requerida" id="r-mayoria">
          <select id="r-mayoria" name="mayoria" className="campo" defaultValue="SIMPLE">
            <option value="SIMPLE">Mayoría simple</option>
            <option value="DOS_TERCIOS">Dos tercios</option>
          </select>
        </Campo>
        <label className="flex min-h-[44px] items-center gap-2.5">
          <input type="checkbox" name="fondo" defaultChecked className="h-5 w-5" />
          Votación de fondo (quien está presente y votando no puede abstenerse)
        </label>
        <label className="flex min-h-[44px] items-center gap-2.5">
          <input type="checkbox" name="nominal" className="h-5 w-5" />
          Voto nominal (la proyección muestra el voto de cada delegación)
        </label>
        <div className="flex flex-wrap gap-2">
          <BotonPrimario type="submit">Abrir la votación</BotonPrimario>
          <BotonSecundario type="button" onClick={alCerrar}>Cancelar</BotonSecundario>
        </div>
      </form>
    </Dialogo>
  );
}

function DialogoCeder({ delegaciones, de, alCerrar, accion }: { delegaciones: Del[]; de: string; alCerrar: () => void; accion: Accion }) {
  return (
    <Dialogo titulo={`${de} cede su tiempo`} alCerrar={alCerrar}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.currentTarget);
          if (await accion({ accion: "ceder", destino: "DELEGACION", delegacionId: String(fd.get("a")) })) alCerrar();
        }}
      >
        <Campo etiqueta="A la delegación" id="c-a">
          <select id="c-a" name="a" required className="campo">
            {delegaciones.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
        </Campo>
        <div className="flex flex-wrap gap-2">
          <BotonPrimario type="submit">Ceder el tiempo</BotonPrimario>
          <BotonSecundario type="button" onClick={alCerrar}>Cancelar</BotonSecundario>
        </div>
      </form>
    </Dialogo>
  );
}
