"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { TablaBitacora } from "@/components/f2/TablaBitacora";

export function Vista({ id }: { id: string }) {
  return <Suspense><Contenido id={id} /></Suspense>;
}

function Contenido({ id }: { id: string }) {
  const antes = useSearchParams().get("antes") ?? undefined;
  return (
    <main className="mx-auto max-w-[1400px] px-6 pb-12 pt-7">
      <TablaBitacora comiteId={id} antesDe={antes} base={`/plataforma/comite/${id}/bitacora`} conComite={false} />
    </main>
  );
}
