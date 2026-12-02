import localFont from "next/font/local";

/*
 * Mismos archivos que Google Fonts sirve a Chrome para la maqueta (subconjunto latín,
 * Anton v27, Cinzel v26, Open Sans v44, Playfair Display v40), alojados en el servidor:
 * sin peticiones a Google y con métricas idénticas a la maqueta aprobada.
 * (next/font/google descargaba otra versión de Open Sans, ~3 % más ancha.)
 */
export const anton = localFont({
  src: "./fuentes/Anton-normal-latin.woff2",
  weight: "400",
  variable: "--ff-anton",
  display: "swap",
});
export const cinzel = localFont({
  src: "./fuentes/Cinzel-normal-latin.woff2",
  weight: "400 700",
  variable: "--ff-cinzel",
  display: "swap",
});
export const openSans = localFont({
  src: "./fuentes/OpenSans-normal-latin.woff2",
  weight: "400 700",
  variable: "--ff-opensans",
  display: "swap",
});
export const playfair = localFont({
  src: [
    { path: "./fuentes/PlayfairDisplay-normal-latin.woff2", weight: "400 700", style: "normal" },
    { path: "./fuentes/PlayfairDisplay-italic-latin.woff2", weight: "400", style: "italic" },
  ],
  variable: "--ff-playfair",
  display: "swap",
});
export const fontVars = [anton.variable, cinzel.variable, openSans.variable, playfair.variable].join(" ");
