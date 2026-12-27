import qrcode from "qrcode-generator";
import { conBase } from "@/demo/sesion";

/** Enlace que abre la sala de un comité: es lo que lleva el QR. */
export const enlaceSala = (codigo: string) => `${typeof window === "undefined" ? "" : window.location.origin}${conBase(`/sala/?c=${codigo}`)}`;

/** Código QR en SVG, generado aquí mismo (no pasa por ningún servicio externo). */
export function QR({ texto, className, style }: { texto: string; className?: string; style?: React.CSSProperties }) {
  const q = qrcode(0, "M");
  q.addData(texto);
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return (
    <svg viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label="Código QR para sumarse a la sesión" shapeRendering="crispEdges" className={className} style={{ background: "#FEFEFE", ...style }}>
      <path d={d} fill="#042341" />
    </svg>
  );
}
