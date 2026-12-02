"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useYo } from "@/demo/hooks";
import { leer } from "@/demo/db";
import { puede } from "@/lib/f2/permisos";
import { aLocal, fechaCorta, fechaLarga, hora, horaSegundos } from "@/lib/f2/fechas";
import { PanelDocumentos, type FilaEntrega } from "@/components/f2/mesa/PanelDocumentos";


export function Vista({ id }: { id: string }) {
  return <Suspense><Contenido id={id} /></Suspense>;
}

function Contenido({ id }: { id: string }) {
  const { yo } = useYo();
  const plazoSel = useSearchParams().get("plazo");
  if (!yo) return null;
  const db = leer();
  const ahora = new Date();
  const plazos = db.plazos.filter((p) => p.comiteId === id).sort((a, b) => a.cierre.localeCompare(b.cierre)).map((p) => ({ ...p, cierre: new Date(p.cierre) }));
  const abiertos = plazos.filter((p) => p.cierre > ahora);
  const plazo = plazos.find((p) => p.id === plazoSel) ?? abiertos[0] ?? plazos[plazos.length - 1] ?? null;

  let filas: FilaEntrega[] = [];
  let resumen = "";
  if (plazo) {
    const delegaciones = db.delegaciones
      .filter((d) => d.comiteId === id)
      .sort((a, b) => a.orden - b.orden)
      .map((d) => ({
        ...d,
        delegado: d.delegadoId ? { nombre: db.usuarios.find((u) => u.id === d.delegadoId)?.nombre ?? "" } : null,
        documentos: db.documentos.filter((x) => x.plazoId === plazo.id && x.delegacionId === d.id).sort((a, b) => b.version - a.version).map((x) => ({ ...x, subidoEn: new Date(x.subidoEn) })),
        prorrogas: db.prorrogas.filter((x) => x.plazoId === plazo.id && x.delegacionId === d.id).map((x) => ({ ...x, nuevoCierre: new Date(x.nuevoCierre), creadaEn: new Date(x.creadaEn) })),
      }));
    const intentos = db.intentos.filter((x) => x.plazoId === plazo.id).sort((a, b) => b.intentadoEn.localeCompare(a.intentadoEn)).map((x) => ({ ...x, intentadoEn: new Date(x.intentadoEn) }));
    filas = delegaciones.map((d) => {
      const ultimo = d.documentos[0];
      const prorroga = d.prorrogas[0];
      const intento = intentos.find((i) => i.delegacionId === d.id);
      const cierreEfectivo = prorroga?.nuevoCierre ?? plazo.cierre;
      const cerrado = cierreEfectivo <= ahora;
      let estado: FilaEntrega["estado"], texto: string, horaTxt = "", accion: FilaEntrega["accion"] = null;
      if (ultimo) {
        estado = "ok";
        texto = ultimo.version > 1 ? `Subido, versión ${ultimo.version}` : "Subido";
        horaTxt = fechaCorta(ultimo.subidoEn, ahora);
        accion = "ver";
      } else if (intento && (!prorroga || prorroga.creadaEn < intento.intentadoEn)) {
        estado = "fuera";
        texto = "Intentó fuera de plazo";
        horaTxt = `${fechaCorta(intento.intentadoEn, ahora).split(",")[0]}, ${horaSegundos(intento.intentadoEn)}`;
        accion = "prorroga";
      } else if (prorroga) {
        estado = "pend";
        texto = `Con prórroga hasta las ${hora(prorroga.nuevoCierre)}`;
        horaTxt = prorroga.motivo;
        accion = cerrado ? "prorroga" : "recordar";
      } else if (!d.delegadoId) {
        estado = "pend";
        texto = "Sin delegado asignado";
      } else {
        estado = "pend";
        texto = "Sin subir";
        accion = cerrado ? "prorroga" : "recordar";
      }
      return {
        delegacionId: d.id, pais: d.nombre, iso: d.codigoIso, delegado: d.delegado?.nombre ?? "Sin asignar",
        estado, texto, hora: horaTxt, accion, documentoId: ultimo?.id ?? null,
      };
    });
    const subidos = filas.filter((f) => f.estado === "ok").length;
    const sinSubir = filas.filter((f) => f.estado !== "ok" && f.texto !== "Sin delegado asignado").length;
    const fuera = new Set(intentos.map((i) => i.delegacionId)).size;
    resumen = `${subidos} ${subidos === 1 ? "subido" : "subidos"}, ${sinSubir} sin subir, ${fuera} ${fuera === 1 ? "intento" : "intentos"} fuera de plazo`;
  }

  const gestiona = puede(yo, "plazo.gestionar", { comiteId: id });
  return (
    <PanelDocumentos
      comiteId={id}
      gestiona={gestiona}
      ahoraServidor={ahora.toISOString()}
      plazos={plazos.map((p) => ({ id: p.id, titulo: p.titulo }))}
      plazo={
        plazo
          ? {
              id: plazo.id, titulo: plazo.titulo, cierre: plazo.cierre.toISOString(), cierreLocal: aLocal(plazo.cierre),
              cierreTexto: fechaLarga(plazo.cierre), rechazoDesde: horaSegundos(new Date(plazo.cierre.getTime() + 1000)),
              maxMb: Math.round(plazo.maxBytes / 1024 / 1024),
            }
          : null
      }
      filas={filas}
      resumen={resumen}
    />
  );
}
