import Link from "next/link";
import { Insignia } from "@/components/f2/Insignia";

export type Pestana = "sesion" | "documentos" | "notas" | "perfil";

const ICONOS: Record<Pestana, React.ReactNode> = {
  sesion: <><rect x="4" y="3" width="16" height="10" rx="1" /><path d="M12 13v8" /></>,
  documentos: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /></>,
  notas: <path d="M4 6h16v10H9l-5 4z" />,
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
};
const NOMBRES: Record<Pestana, string> = { sesion: "Sesión", documentos: "Documentos", notas: "Mensajes", perfil: "Perfil" };
const RUTAS: Record<Pestana, string> = { sesion: "/plataforma/delegado", documentos: "/plataforma/delegado/documentos", notas: "/plataforma/delegado/notas", perfil: "/plataforma/delegado/perfil" };

/** Cabecera del celular: insignia del comité, comité y una línea de estado; a la derecha, la campana o la bandera. */
export function CabeceraDelegado({ romano, color, comite, linea, derecha }: { romano: string; color: string; comite: string; linea: string; derecha?: React.ReactNode }) {
  return (
    <header className="flex items-center gap-2.5 px-5 pb-3 pt-[18px]">
      <Insignia romano={romano} color={color} tam={32} />
      <div className="flex-1 text-[13px] leading-[1.3]">
        <div className="font-bold">{comite}</div>
        <div className="text-[#4C6178]">{linea}</div>
      </div>
      {derecha}
    </header>
  );
}

export function Campana({ pendientes }: { pendientes: number }) {
  return (
    <Link href="/plataforma/delegado/notas" aria-label={pendientes ? `Mensajes, ${pendientes} sin leer` : "Mensajes"} className="relative flex h-11 w-11 items-center justify-center" style={{ color: "#042341" }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </svg>
      {pendientes > 0 && <span className="absolute right-[9px] top-[9px] h-[9px] w-[9px] rounded-full border-2 border-[#EEF2F6] bg-[#B4531F]" />}
    </Link>
  );
}

/** Barra inferior de 4 pestañas (62 px). */
export function NavDelegado({ activa }: { activa: Pestana }) {
  return (
    <nav aria-label="Navegación" className="sticky bottom-0 grid grid-cols-4 border-t border-[#D5DEE7] bg-[#FBFCFD]">
      {(Object.keys(NOMBRES) as Pestana[]).map((p) => {
        const on = p === activa;
        return (
          <Link
            key={p}
            href={RUTAS[p]}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-[62px] flex-col items-center justify-center gap-[3px] text-[12px] no-underline ${on ? "font-extrabold shadow-[inset_0_3px_0_#C9A064]" : ""}`}
            style={{ color: on ? "#042341" : "#4C6178" }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{ICONOS[p]}</svg>
            {NOMBRES[p]}
          </Link>
        );
      })}
    </nav>
  );
}
