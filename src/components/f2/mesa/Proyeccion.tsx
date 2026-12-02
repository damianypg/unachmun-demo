"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { EstadoSala } from "@/lib/f2/sala";
import { formatoReloj, restanteMs } from "@/lib/f2/calculos";
import { Bandera } from "@/components/f2/Bandera";
import { Insignia } from "@/components/f2/Insignia";
import { AvisoConexion, useEnVivo } from "@/components/f2/EnVivo";

const MOMENTO = { ASISTENCIA: "Asistencia", DEBATE_GENERAL: "Debate general", CAUCUS_MODERADO: "Caucus moderado", CAUCUS_SIMPLE: "Caucus simple", VOTACION: "Votación" } as const;
const VOTO = { FAVOR: { t: "A favor", c: "#00306F" }, CONTRA: { t: "En contra", c: "#B4531F" }, ABSTENCION: { t: "Abstención", c: "#4C6178" } } as const;

/** Pantalla para el proyector de la sala: orador y cronómetro, o la votación. Se actualiza sola. */
export function Proyeccion({ inicial }: { inicial: EstadoSala }) {
  const [e, setE] = useState(inicial);
  const desfase = useRef(new Date(inicial.ahora).getTime() - Date.now());
  const [ahora, setAhora] = useState(() => Date.now() + desfase.current);
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now() + desfase.current), 250);
    return () => clearInterval(t);
  }, []);
  const refrescar = useCallback(async () => {
    const r = await fetch(`/api/comites/${inicial.comite.id}/estado?vista=proyeccion`, { cache: "no-store" }).catch(() => null);
    if (r?.ok) {
      const d = await r.json();
      desfase.current = new Date(d.estado.ahora).getTime() - Date.now();
      setE(d.estado);
    }
  }, [inicial.comite.id]);
  const conexion = useEnVivo(inicial.comite.id, refrescar);

  const rest = restanteMs(e.estrado.crono, ahora);
  const turno = e.estrado.turno;
  const v = e.votacion;
  return (
    <div className="flex min-h-[100dvh] flex-col gap-[2vh] px-[4vw] py-[3vh]">
      <header className="flex items-center gap-4">
        <Insignia romano={e.comite.romano} color={e.comite.color} />
        <div className="flex-1 text-[clamp(18px,2vw,32px)] font-extrabold">{e.comite.nombre}</div>
        <div className="text-[clamp(16px,1.6vw,26px)] font-semibold text-[#4C6178]">{v ? "Votación abierta" : MOMENTO[e.momento]}</div>
        <button type="button" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})} className="min-h-[44px] rounded-[4px] border border-[#B8C7D6] bg-transparent px-3 text-[14px] font-semibold text-[#042341]">
          Pantalla completa
        </button>
      </header>

      {v ? (
        <main className="flex flex-1 flex-col justify-center gap-[3vh]">
          <h1 className="m-0 text-[clamp(28px,3.6vw,64px)] font-extrabold leading-[1.15] [text-wrap:balance]">{v.titulo}</h1>
          <div className="text-[clamp(16px,1.6vw,28px)] text-[#4C6178]">Requiere {v.mayoria === "DOS_TERCIOS" ? "dos tercios" : "mayoría simple"}: {v.necesarios} votos a favor. Votaron {v.votaron} de {e.resumen.presentes}.</div>
          <div className="grid grid-cols-3 gap-[3vw]">
            {(["FAVOR", "CONTRA", "ABSTENCION"] as const).map((k) => (
              <div key={k}>
                <div className="font-anton text-[clamp(80px,14vw,260px)] leading-none" style={{ color: VOTO[k].c }}>{k === "FAVOR" ? v.favor : k === "CONTRA" ? v.contra : v.abstencion}</div>
                <div className="text-[clamp(18px,2vw,34px)] font-bold">{VOTO[k].t}</div>
              </div>
            ))}
          </div>
          {v.nominal && (
            <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
              {e.delegaciones.filter((d) => d.estado !== "A").map((d) => (
                <div key={d.id} className="flex items-center gap-2.5 rounded-[4px] border border-[#D5DEE7] bg-[#FBFCFD] px-3 py-2">
                  <Bandera iso={d.iso} nombre={d.nombre} ancho={32} alto={24} />
                  <span className="flex-1 font-semibold">{d.nombre}</span>
                  <span className="text-[14px] font-bold" style={{ color: d.voto ? VOTO[d.voto].c : "#4C6178" }}>{d.voto ? VOTO[d.voto].t : "Sin votar"}</span>
                </div>
              ))}
            </div>
          )}
        </main>
      ) : e.momento === "ASISTENCIA" ? (
        <main className="flex flex-1 flex-wrap items-center justify-center gap-[6vw]">
          {[[e.resumen.presentes, `de ${e.resumen.total} presentes`], [e.resumen.quorum ? "Sí" : "No", "quórum"], [e.resumen.simple, "mayoría simple"], [e.resumen.dosTercios, "dos tercios"]].map(([n, t]) => (
            <div key={String(t)} className="text-center">
              <div className="font-anton text-[clamp(80px,11vw,220px)] leading-none" style={{ color: t === "quórum" && n === "No" ? "#B4531F" : "#042341" }}>{n}</div>
              <div className="text-[clamp(18px,2vw,32px)] font-semibold text-[#4C6178]">{t}</div>
            </div>
          ))}
        </main>
      ) : (
        <main className="flex flex-1 flex-col justify-center gap-[2vh]">
          {e.momento === "CAUCUS_SIMPLE" ? (
            <h1 className="m-0 text-[clamp(40px,5vw,96px)] font-extrabold">{e.estrado.mocion?.tema ?? "Caucus simple"}</h1>
          ) : turno ? (
            <div className="flex items-center gap-[2.5vw]">
              <Bandera iso={turno.iso} nombre={turno.nombre} ancho={200} alto={150} style={{ width: "min(14vw, 220px)", height: "auto", aspectRatio: "4 / 3" }} />
              <div>
                <h1 className="m-0 font-anton text-[clamp(56px,7vw,140px)] uppercase leading-none tracking-[.02em]">{turno.nombre}</h1>
                <div className="text-[clamp(18px,2vw,34px)] text-[#4C6178]">{turno.delegado}</div>
              </div>
            </div>
          ) : (
            <h1 className="m-0 text-[clamp(32px,4vw,72px)] font-extrabold text-[#4C6178]">Esperando al siguiente orador</h1>
          )}
          <div role="timer" className="font-anton text-[clamp(140px,26vw,480px)] leading-[.9]" style={{ color: rest <= 10_000 ? "#B4531F" : "#042341" }}>{formatoReloj(rest)}</div>
          <div className="h-3 overflow-hidden rounded-[6px] bg-[#E3EAF1]">
            <div className="h-3 bg-[#C9A064]" style={{ width: `${Math.min(100, Math.round(((e.estrado.crono.duracionSeg * 1000 - rest) / Math.max(1, e.estrado.crono.duracionSeg * 1000)) * 100))}%` }} />
          </div>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-[clamp(16px,1.6vw,28px)] text-[#4C6178]">
            {e.estrado.caucus && <span>Caucus: quedan {formatoReloj(restanteMs(e.estrado.caucus, ahora))}</span>}
            {e.lista.length > 0 && (
              <span className="flex flex-wrap items-center gap-3">
                Siguen:
                {e.lista.slice(0, 4).map((o) => (
                  <span key={o.turnoId} className="flex items-center gap-2 font-semibold text-[#042341]"><Bandera iso={o.iso} nombre={o.nombre} ancho={36} alto={27} />{o.nombre}</span>
                ))}
              </span>
            )}
          </div>
        </main>
      )}
      <AvisoConexion estado={conexion} />
    </div>
  );
}
