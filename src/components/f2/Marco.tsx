import { openSansF2 } from "@/app/plataforma/fuentes";

/** Contenedor de toda pantalla de la plataforma: fondo, tipografía y estilos base de las maquetas de la fase 2. */
export function Marco({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`f2 ${openSansF2.variable} ${className}`}>{children}</div>;
}
