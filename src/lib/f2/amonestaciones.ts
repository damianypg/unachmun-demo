import type { Amonestacion } from "@/demo/db";

/** Marco provisional hasta tener el estatuto: tantas verbales equivalen a una escrita. */
export const VERBALES_POR_ESCRITA = 3;

export const MOTIVOS_AMONESTACION = [
  "Hablar sin tener la palabra",
  "Interrumpir a otra delegación",
  "Lenguaje no diplomático",
  "Uso indebido del celular",
  "Llegar tarde a la sesión",
  "Vestimenta inadecuada",
  "Otro",
] as const;

/** Cuentas de una persona en un comité. `quien` es su cuenta o, si el país no tiene delegado, la delegación. */
export function cuentaDe(todas: Amonestacion[], comiteId: string, quien: string) {
  const suyas = todas.filter((a) => a.comiteId === comiteId && (a.usuarioId ?? a.delegacionId) === quien);
  const verbales = suyas.filter((a) => a.tipo === "VERBAL").length;
  return {
    /** Verbales acumuladas desde la última que se convirtió en escrita. */
    verbales: verbales % VERBALES_POR_ESCRITA,
    escritas: suyas.filter((a) => a.tipo === "ESCRITA").length,
  };
}
