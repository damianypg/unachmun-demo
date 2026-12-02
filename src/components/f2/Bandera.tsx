import { iniciales } from "@/lib/f2/calculos";
import { conBase } from "@/demo/sesion";

/**
 * Bandera de una delegación (flag-icons, servida desde /flags/4x3). Las delegaciones que no son países
 * (jueces, cargos de crisis) muestran sus iniciales en el mismo tamaño.
 */
export function Bandera({
  iso, nombre, ancho, alto, sobreOscuro = false, alt = "", className = "", style,
}: { iso: string | null | undefined; nombre: string; ancho: number; alto: number; sobreOscuro?: boolean; alt?: string; className?: string; style?: React.CSSProperties }) {
  const sombra = sobreOscuro ? "0 0 0 1px rgba(254,254,254,.35)" : "0 0 0 1px rgba(4,35,65,.18)";
  if (iso && /^[a-z]{2}$/.test(iso)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={conBase(`/flags/4x3/${iso}.svg`)} alt={alt} width={ancho} height={alto} className={`bandera ${className}`} style={{ width: ancho, height: alto, boxShadow: sombra, ...style }} />
    );
  }
  return (
    <span
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={`bandera ${className}`}
      style={{
        width: ancho, height: alto, display: "inline-flex", alignItems: "center", justifyContent: "center",
        background: sobreOscuro ? "rgba(254,254,254,.14)" : "#E3EAF1", color: sobreOscuro ? "#FEFEFE" : "#042341",
        fontWeight: 800, fontSize: Math.max(9, Math.round(alto * 0.42)), letterSpacing: ".02em", boxShadow: sombra, boxSizing: "border-box", ...style,
      }}
    >
      {iniciales(nombre)}
    </span>
  );
}
