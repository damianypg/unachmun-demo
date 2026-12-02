"use client";

import { Protegida } from "@/demo/hooks";
import { Marco } from "@/components/f2/Marco";

/** Celular del delegado: columna de 390-480 px centrada, a pantalla completa. */
export default function LayoutDelegado({ children }: { children: React.ReactNode }) {
  return (
    <Protegida permite={(yo) => yo.rol === "DELEGADO" && !!yo.delegacion}>
      {() => (
        <Marco>
          <div className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col bg-[#EEF2F6]">{children}</div>
        </Marco>
      )}
    </Protegida>
  );
}
