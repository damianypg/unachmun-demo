import type { EstadoSala } from "@/lib/f2/sala";

export type Momento = EstadoSala["momento"];
export type Del = EstadoSala["delegaciones"][number];
/** Envía una acción de la mesa. Devuelve true si se aplicó. */
export type Accion = (cuerpo: Record<string, unknown>) => Promise<boolean>;

export const tarjeta = "rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]";
export const btnSec = "min-h-[44px] rounded-[4px] border border-[#B8C7D6] bg-[#FBFCFD] px-3.5 text-[14px] font-semibold text-[#042341] disabled:opacity-50";
export const btnPri = "min-h-[44px] rounded-[4px] border-0 bg-[#00306F] px-4 text-[14px] font-bold text-[#FEFEFE] disabled:bg-[#D5DEE7] disabled:text-[#4C6178]";

/** Opción que se elige (tipo de amonestación, adhoc, qué ve la sala…). */
export const opcion = (on: boolean): React.CSSProperties =>
  on ? { background: "#E4ECF6", color: "#00306F", border: "2px solid #00306F" } : { background: "#FBFCFD", color: "#042341", border: "1px solid #B8C7D6" };
