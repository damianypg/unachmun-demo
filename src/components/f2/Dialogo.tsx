"use client";

import { useEffect, useRef } from "react";

/** Diálogo modal nativo (<dialog>): atrapa el foco, se cierra con Esc y devuelve el foco al cerrar. */
export function Dialogo({ titulo, alCerrar, children, ancho = 460 }: { titulo: string; alCerrar: () => void; children: React.ReactNode; ancho?: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    const previo = document.activeElement as HTMLElement | null;
    d?.showModal();
    return () => {
      d?.close();
      previo?.focus?.();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialogo-titulo"
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      className="w-[calc(100%-32px)] rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD] p-0 text-[#042341] shadow-[0_20px_50px_rgba(4,35,65,.28)] backdrop:bg-[rgba(4,35,65,.45)]"
      style={{ maxWidth: ancho }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#E3EAF1] px-[22px] py-4">
        <h2 id="dialogo-titulo" className="m-0 text-[18px] font-extrabold">{titulo}</h2>
        <button type="button" onClick={alCerrar} aria-label="Cerrar" className="h-11 w-11 rounded-[4px] border-0 bg-transparent text-[22px] text-[#4C6178]">
          ×
        </button>
      </div>
      <div className="px-[22px] py-5">{children}</div>
    </dialog>
  );
}

export function Campo({ etiqueta, id, ayuda, children }: { etiqueta: string; id: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[14px] font-bold">{etiqueta}</label>
      {children}
      {ayuda && <span className="text-[13px] text-[#4C6178]">{ayuda}</span>}
    </div>
  );
}

export function MensajeError({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <p role="alert" className="m-0 rounded-[4px] border border-[#E6B999] bg-[#FBE3D6] px-3.5 py-2.5 text-[14px] text-[#7A3410]">
      {texto}
    </p>
  );
}

export function BotonPrimario(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`min-h-[48px] flex-[1_1_160px] rounded-[4px] border-0 bg-[#00306F] px-4 text-[15px] font-bold text-[#FEFEFE] disabled:opacity-60 ${props.className ?? ""}`} />;
}

export function BotonSecundario(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={`min-h-[48px] flex-[1_1_120px] rounded-[4px] border border-[#B8C7D6] bg-transparent px-4 font-semibold text-[#042341] disabled:opacity-60 ${props.className ?? ""}`} />;
}
