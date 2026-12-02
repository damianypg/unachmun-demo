// Copia las banderas 4x3 del paquete flag-icons (MIT) a public/flags/4x3 para servirlas desde el propio
// servidor (sin CDN). Se ejecuta antes de `next dev` y de `next build`. La carpeta está en .gitignore.
import fs from "node:fs";
import path from "node:path";

const origen = path.join(process.cwd(), "node_modules", "flag-icons", "flags", "4x3");
const destino = path.join(process.cwd(), "public", "flags", "4x3");
fs.mkdirSync(destino, { recursive: true });
let n = 0;
for (const f of fs.readdirSync(origen)) {
  if (!/^[a-z]{2}\.svg$/.test(f)) continue; // solo códigos ISO 3166-1 alfa-2
  fs.copyFileSync(path.join(origen, f), path.join(destino, f));
  n++;
}
fs.copyFileSync(path.join(origen, "..", "..", "LICENSE"), path.join(destino, "..", "LICENSE-flag-icons.txt"));
console.log(`[banderas] ${n} banderas copiadas a public/flags/4x3`);
