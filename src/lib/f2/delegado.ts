import { leer, MESA } from "@/demo/db";
import type { Yo } from "@/demo/sesion";
import { cuentaDe } from "./amonestaciones";
import { assertPuede } from "./permisos";
import { estadoSala } from "./sala";

/** Estado para el celular del delegado: la sala (sin votos ajenos) y lo suyo (pedido, lista, voto, documentos, notas). */
export function estadoDelegado(yo: Yo) {
  const d = yo.delegacion;
  assertPuede(yo, "delegacion.ver", { comiteId: d?.comiteId, delegacionId: d?.id });
  const { id: delegacionId, comiteId } = d!;
  const sala = estadoSala(comiteId, "delegado", delegacionId);
  if (!sala) return null;
  const db = leer();
  const propia = sala.delegaciones.find((x) => x.id === delegacionId)!;
  const pidiendo = db.solicitudes.some((p) => p.comiteId === comiteId && p.delegacionId === delegacionId && p.estado === "PENDIENTE");
  const posicion = sala.lista.findIndex((o) => o.delegacionId === delegacionId) + 1;
  const ahora = new Date().toISOString();

  const abiertos = db.plazos
    .filter((p) => p.comiteId === comiteId)
    .sort((a, b) => a.cierre.localeCompare(b.cierre))
    .map((p) => {
      const prorroga = db.prorrogas.find((x) => x.plazoId === p.id && x.delegacionId === delegacionId);
      const ultimo = db.documentos.filter((x) => x.plazoId === p.id && x.delegacionId === delegacionId).sort((a, b) => b.version - a.version)[0];
      return { id: p.id, titulo: p.titulo, cierre: prorroga?.nuevoCierre ?? p.cierre, subido: !!ultimo, version: ultimo?.version ?? 0 };
    })
    .filter((p) => p.cierre > ahora);
  const documento = abiertos.find((p) => !p.subido) ?? abiertos[0] ?? null;

  const entregadas = db.notas.filter((n) => n.paraId === delegacionId && n.estado === "ENTREGADA");
  const noLeidas = entregadas.filter((n) => !n.leidaEn).length;
  const ultima = [...entregadas].sort((a, b) => (b.moderadaEn ?? "").localeCompare(a.moderadaEn ?? ""))[0];
  const deUltima = !ultima ? null : ultima.deId === MESA ? { nombre: "La mesa", codigoIso: null } : db.delegaciones.find((x) => x.id === ultima.deId);
  const miVoto = sala.votacion ? db.votos.find((v) => v.votacionId === sala.votacion!.id && v.delegacionId === delegacionId) : null;

  return {
    ...sala,
    pedidos: [],
    mociones: [],
    yo: {
      delegacionId, nombre: propia.nombre, iso: propia.iso, delegado: propia.delegado, estado: propia.estado, sinVoto: propia.sinVoto,
      pidiendo, posicion, hablando: propia.hablando,
      voto: miVoto ? { sentido: miVoto.sentido, hora: miVoto.actualizadoEn } : null,
    },
    documento,
    /** Solo las de esta persona: nadie más del comité las ve. */
    amonestaciones: { ...cuentaDe(db.amonestaciones, comiteId, yo.id), lista: db.amonestaciones.filter((a) => a.comiteId === comiteId && a.usuarioId === yo.id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)) },
    notas: { noLeidas, ultima: ultima && deUltima ? { de: deUltima.nombre, iso: deUltima.codigoIso, hora: ultima.moderadaEn ?? ultima.creadaEn } : null },
  };
}
export type EstadoDelegado = NonNullable<ReturnType<typeof estadoDelegado>>;
