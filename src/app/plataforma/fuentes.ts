import localFont from "next/font/local";

/** Open Sans con pesos 300-800 (la maqueta de la fase 2 usa 800). Mismo archivo variable que la fase 1. */
export const openSansF2 = localFont({
  src: "../fuentes/OpenSans-normal-latin.woff2",
  weight: "300 800",
  variable: "--ff-opensans-f2",
  display: "swap",
});
