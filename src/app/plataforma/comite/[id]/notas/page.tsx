import { Vista } from "./Vista";

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Vista id={id} />;
}
