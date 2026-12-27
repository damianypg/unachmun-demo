import { Suspense } from "react";
import { Vista } from "./Vista";

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Suspense><Vista id={id} /></Suspense>;
}
