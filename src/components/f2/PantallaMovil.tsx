import { Marco } from "./Marco";

/** Columna de 390 px de las maquetas de celular (Ingreso, Delegado): en pantallas grandes queda centrada. */
export function PantallaMovil({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Marco>
      <div className={`mx-auto flex min-h-screen w-full max-w-[480px] flex-col box-border ${className}`}>{children}</div>
    </Marco>
  );
}
