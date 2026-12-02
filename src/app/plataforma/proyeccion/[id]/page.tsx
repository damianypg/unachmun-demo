import { Vista } from "./Vista";

export function generateStaticParams() {
  return Array.from({ length: 9 }, (_, i) => ({ id: `c${i + 1}` }));
}

export default async function PaginaProyeccion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Vista id={id} />;
}
