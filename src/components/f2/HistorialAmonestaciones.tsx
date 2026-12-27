import type { Amonestacion } from "@/demo/db";
import { fechaCorta } from "@/lib/f2/fechas";
import { Bandera } from "@/components/f2/Bandera";

/** Lista de amonestaciones, de la más reciente a la más antigua. */
export function HistorialAmonestaciones({ lista, conPersona = true }: { lista: Amonestacion[]; conPersona?: boolean }) {
  return (
    <ul className="m-0 list-none p-0">
      {lista.map((a) => (
        <li key={a.id} className="flex gap-3 border-t border-[#E3EAF1] px-5 py-3">
          {conPersona && <Bandera iso={a.codigoIso} nombre={a.pais} ancho={32} alto={24} style={{ marginTop: 2 }} />}
          <div className="min-w-0 flex-1">
            {conPersona && <div className="font-bold">{a.pais}</div>}
            {conPersona && a.persona !== a.pais && <div className="text-[13px] text-[#4C6178]">Delegado: {a.persona}</div>}
            <div className="[overflow-wrap:anywhere]">{a.motivo}{a.detalle ? `. ${a.detalle}` : ""}</div>
          </div>
          <div className="flex-none text-right text-[13px]">
            <div className="font-bold" style={{ color: a.tipo === "ESCRITA" ? "#8A3A12" : "#6B4A10" }}>{a.tipo === "ESCRITA" ? "Escrita" : "Verbal"}</div>
            <div className="text-[#4C6178]">{a.sesion ? `Sesión ${a.sesion}. ` : ""}{fechaCorta(a.creadaEn)}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
