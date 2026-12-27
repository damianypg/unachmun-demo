"use client";

import { Protegida } from "@/demo/hooks";
import { BotonSalir } from "@/components/f2/BotonSalir";
import { Marco } from "@/components/f2/Marco";

/** Celular del delegado: columna de 390-480 px centrada, a pantalla completa. */
export default function LayoutDelegado({ children }: { children: React.ReactNode }) {
  return (
    <Protegida permite={(yo) => yo.rol === "DELEGADO"}>
      {(yo) => (
        <Marco>
          <div className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col bg-[#EEF2F6]">{yo.delegacion ? children : (
            <main className="flex flex-1 flex-col justify-center gap-4 px-5 py-8">
              <h1 className="m-0 text-[26px] font-extrabold">Hola, {yo.nombre}</h1>
              <p role="status" className="m-0 text-[#4C6178]">Todavía no tienes un puesto. Cuando la presidencia te lo asigne, tu sala aparece aquí sola.</p>
              <BotonSalir />
            </main>
          )}</div>
        </Marco>
      )}
    </Protegida>
  );
}
