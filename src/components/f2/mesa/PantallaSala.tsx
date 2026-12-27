import type { EstadoSala } from "@/lib/f2/sala";
import { formatoReloj, restanteMs } from "@/lib/f2/calculos";
import { Bandera } from "@/components/f2/Bandera";
import { enlaceSala, QR } from "@/components/f2/QR";

const VOTO = { FAVOR: { t: "A favor", c: "#00306F" }, CONTRA: { t: "En contra", c: "#B4531F" }, ABSTENCION: { t: "Abstención", c: "#4C6178" } } as const;
/** Tamaño relativo al ancho de la pantalla: se ve igual en el proyector y en la vista previa de la mesa. */
const u = (n: number) => `${n}cqw`;
const anton = "font-anton leading-none";

/**
 * Lo que ve la sala. Solo recibe datos públicos de la sesión: nunca mensajes, notas de la mesa ni amonestaciones.
 * Llena a su contenedor, que debe tener proporción de pantalla.
 */
export function PantallaSala({ e, ahora }: { e: EstadoSala; ahora: number }) {
  const { escena, aviso, presentando } = e.pantalla;
  return (
    <div style={{ containerType: "inline-size", width: "100%", height: "100%" }}>
      <div className="box-border flex h-full w-full flex-col overflow-hidden bg-[#FBFCFD] text-[#042341]">
        <header className="flex flex-none items-center text-[#FEFEFE]" style={{ background: e.comite.color, padding: `${u(1.5)} ${u(3)}`, gap: u(1.6) }}>
          <span className="font-cinzel font-bold text-[#E8D8A8]" style={{ fontSize: u(2.6) }}>{e.comite.romano}</span>
          <span className="flex-1 font-bold" style={{ fontSize: u(2) }}>{e.comite.nombre}</span>
          <span className="font-anton" style={{ fontSize: u(2) }}>UNACHMUN IV</span>
        </header>
        <main className="flex min-h-0 flex-1 items-center justify-center" style={{ padding: `${u(1.5)} ${u(4)}` }}>
          {!presentando ? <Centro titulo="La sesión empieza en un momento" />
            : escena === "QR" ? <Codigo codigo={e.comite.codigo} />
            : escena === "AVISO" ? <div className="whitespace-pre-wrap text-center font-extrabold [overflow-wrap:anywhere] [text-wrap:balance]" style={{ fontSize: u(aviso.length > 220 ? 2.4 : aviso.length > 90 ? 3.2 : 5), lineHeight: 1.3 }}>{aviso}</div>
            : escena === "RECESO" ? <div className={anton} style={{ fontSize: u(14) }}>Receso</div>
            : e.votacion ? <Votacion e={e} v={e.votacion} />
            : e.momento === "ASISTENCIA" ? <Lista e={e} />
            : <Orador e={e} ahora={ahora} />}
        </main>
        {presentando && escena === "EN_VIVO" && !e.votacion && e.momento !== "ASISTENCIA" && <Pie e={e} ahora={ahora} />}
      </div>
    </div>
  );
}

function Centro({ titulo }: { titulo: string }) {
  return <div className="text-center font-extrabold" style={{ fontSize: u(4) }}>{titulo}</div>;
}

function Codigo({ codigo }: { codigo: string }) {
  return (
    <div className="flex items-center" style={{ gap: u(5) }}>
      <QR texto={enlaceSala(codigo)} style={{ width: u(32), height: u(32) }} />
      <div>
        <div className="font-extrabold" style={{ fontSize: u(3.6), lineHeight: 1.2 }}>Súmate a la sesión</div>
        <div className="font-anton" style={{ fontSize: u(9), lineHeight: 1.3, letterSpacing: ".05em" }}>{codigo}</div>
        <div className="text-[#4C6178]" style={{ fontSize: u(1.8) }}>Escanea el QR o escribe el código en la plataforma</div>
      </div>
    </div>
  );
}

function Lista({ e }: { e: EstadoSala }) {
  const datos: [number, string][] = [[e.resumen.presentes, `de ${e.resumen.total} presentes`], [e.resumen.presentes ? e.resumen.simple : 0, "mayoría simple"], [e.resumen.presentes ? e.resumen.dosTercios : 0, "dos tercios"]];
  return (
    <div className="flex items-end justify-center" style={{ gap: u(8) }}>
      {datos.map(([n, t]) => <div key={t} className="text-center"><div className={anton} style={{ fontSize: u(15) }}>{n}</div><div className="font-semibold text-[#4C6178]" style={{ fontSize: u(2), marginTop: u(1) }}>{t}</div></div>)}
    </div>
  );
}

function Votacion({ e, v }: { e: EstadoSala; v: NonNullable<EstadoSala["votacion"]> }) {
  const votan = e.delegaciones.filter((d) => d.estado !== "A" && !d.sinVoto);
  return (
    <div className="w-full text-center">
      <div className="font-semibold text-[#4C6178]" style={{ fontSize: u(1.8) }}>Votación abierta, {v.mayoria === "DOS_TERCIOS" ? "dos tercios" : "mayoría simple"}</div>
      <div className="font-extrabold [text-wrap:balance]" style={{ fontSize: u(v.nominal ? 2.8 : 3.8), lineHeight: 1.2, marginTop: u(0.6) }}>{v.titulo}</div>
      {v.nominal ? (
        <div className="grid text-left" style={{ gap: u(0.7), marginTop: u(1.6), gridTemplateColumns: `repeat(${votan.length > 12 ? 4 : 3}, 1fr)` }}>
          {votan.map((d) => (
            <div key={d.id} className="flex items-center border border-[#D5DEE7]" style={{ gap: u(0.8), padding: `${u(0.6)} ${u(0.9)}`, fontSize: u(1.4) }}>
              <Bandera iso={d.iso} nombre={d.nombre} ancho={32} alto={24} style={{ width: u(2.8), height: u(2.1), fontSize: u(1) }} />
              <span className="min-w-0 flex-1 truncate font-semibold">{d.nombre}</span>
              <span className="font-bold" style={{ color: d.voto ? VOTO[d.voto].c : "#4C6178" }}>{d.voto ? VOTO[d.voto].t : "Sin votar"}</span>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="font-anton" style={{ fontSize: u(13), lineHeight: 1.25 }}>{v.votaron} de {e.resumen.presentes}</div>
          <div style={{ fontSize: u(2) }}>Ya votaron. El resultado sale al cerrar.</div>
        </>
      )}
    </div>
  );
}

function Orador({ e, ahora }: { e: EstadoSala; ahora: number }) {
  const crono = e.estrado.crono;
  const rest = restanteMs(crono, ahora);
  const turno = e.estrado.turno;
  const simple = e.momento === "CAUCUS_SIMPLE";
  const avance = Math.min(100, Math.round((rest / Math.max(1, crono.duracionSeg * 1000)) * 100));
  if (!turno && !simple) {
    const v = e.ultimaVotacion;
    return v ? (
      <div className="text-center">
        <div className="font-extrabold [text-wrap:balance]" style={{ fontSize: u(3) }}>{v.titulo}</div>
        <div className="font-anton" style={{ fontSize: u(11), lineHeight: 1.3, color: v.aprobada ? "#00306F" : "#B4531F" }}>{v.aprobada ? "Pasó" : "No pasó"}</div>
        <div style={{ fontSize: u(2) }}>{v.favor} a favor, {v.contra} en contra, {v.abstencion} {v.abstencion === 1 ? "abstención" : "abstenciones"}</div>
      </div>
    ) : <Centro titulo="Esperando al siguiente orador" />;
  }
  const largo = (turno?.nombre.length ?? 0) > 16;
  return (
    <div className="flex w-full items-center" style={{ gap: u(4) }}>
      <div className="flex min-w-0 flex-1 flex-col items-start" style={{ gap: u(1) }}>
        {turno && <Bandera iso={turno.iso} nombre={turno.nombre} ancho={200} alto={150} style={{ width: u(20), height: u(15), fontSize: u(6) }} />}
        <div className="font-extrabold" style={{ fontSize: u(largo ? 3.4 : 4.4), lineHeight: 1.15 }}>{simple ? (e.estrado.mocion?.tema ?? "Caucus simple") : turno!.nombre}</div>
        <div className="text-[#4C6178]" style={{ fontSize: u(1.8) }}>
          {simple ? "Caucus simple" : `${e.comite.esCorte ? (turno!.delegado ?? "") : turno!.delegado ? `Delegado: ${turno!.delegado}` : ""}${turno!.replica ? ", derecho a réplica" : ""}`}
        </div>
      </div>
      <div className="flex-none">
        <div role="timer" className="font-anton text-right" style={{ fontSize: u(20), lineHeight: 1.1, color: rest <= 10_000 ? "#B4531F" : "#042341" }}>{formatoReloj(rest)}</div>
        <div className="bg-[#E3EAF1]" style={{ height: u(1) }}><div className="h-full bg-[#C9A064]" style={{ width: `${avance}%` }} /></div>
      </div>
    </div>
  );
}

function Pie({ e, ahora }: { e: EstadoSala; ahora: number }) {
  if (e.momento === "CAUCUS_SIMPLE") return null;
  return (
    <div className="flex flex-none justify-between bg-[#EEF2F6]" style={{ padding: `${u(1.4)} ${u(4)}`, fontSize: u(1.9), gap: u(2) }}>
      <span className="min-w-0 truncate"><span className="text-[#4C6178]">Siguen: </span><strong>{e.lista.slice(0, 3).map((o) => o.nombre).join(", ") || "nadie en espera"}</strong></span>
      {e.estrado.caucus && <span className="flex-none text-[#4C6178]">Al caucus le quedan <strong className="text-[#042341]">{formatoReloj(restanteMs(e.estrado.caucus, ahora))}</strong></span>}
    </div>
  );
}
