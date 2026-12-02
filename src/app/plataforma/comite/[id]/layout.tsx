import { CabeceraComite } from "./CabeceraComite";

/** Los 9 comités de la demo se generan como páginas estáticas (c1…c9). */
export function generateStaticParams() {
  return Array.from({ length: 9 }, (_, i) => ({ id: `c${i + 1}` }));
}

export default async function LayoutComite({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CabeceraComite id={id}>{children}</CabeceraComite>;
}
