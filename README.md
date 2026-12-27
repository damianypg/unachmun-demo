# UNACHMUN IV · Demo de la plataforma de comités

Demo **estática** de la fase 2 (plataforma privada de comités) para mostrarla sin servidor.

**Ver la demo:** https://damianypg.github.io/unachmun-demo/

> Demo con datos ficticios, no guarda información real. Ningún nombre corresponde a una persona real,
> los correos usan el dominio reservado `.test` y no se envía ningún correo.

## Qué se puede probar

En la pantalla de entrada se elige un rol (no hay contraseñas):

- **Presidencia** (cualquiera de los 9 comités; `/?presidencia=5` entra directo al comité V): empieza en la lista de asistencia,
  sigue con oradores, cronómetro, mociones y votaciones, aprueba los mensajes entre delegaciones, recibe enmiendas en la etapa de
  anteproyectos, registra amonestaciones, asigna adhocs y elige en «Presentar» lo que ve la sala, con notas privadas de la mesa.
- **Delegado** (todos los comités): entra con el QR o el código de la sala (`/sala/?c=CÓDIGO`), pide la palabra, vota, escribe
  mensajes y enmiendas, sube un PDF (no sale del navegador) y ve sus propias amonestaciones.
- **Comité organizador**: panel de los 9 comités con alertas, amonestaciones (solo Secretaría General y Dirección Académica),
  personas, asignación de países, premiaciones, bitácora y exportaciones a CSV.

Provisional hasta tener el estatuto: 3 verbales equivalen a una escrita (`src/lib/f2/amonestaciones.ts`), los abogados de la CIJ no
votan, los países de 1984 y del Politburó, y las mociones, tiempos y mayorías.

Truco: abre la mesa del comité II en una pestaña y un delegado del mismo comité en otra. Lo que hace uno aparece
al instante en la otra pestaña (las pestañas comparten los datos por `localStorage`). Dos dispositivos distintos no se ven entre sí:
eso necesita el servidor de la plataforma real.

## Cómo funciona

- Next.js con `output: "export"` y `basePath: "/unachmun-demo"`: solo HTML, CSS y JS.
- No hay base de datos, API ni correos. `src/demo/` reemplaza al backend:
  - `semilla.ts`: los datos de ejemplo (mismos comités, países y situación que `prisma/seed.ts`, con nombres ficticios).
  - `db.ts`: los datos en memoria, guardados en `localStorage` del navegador. Cada cambio es "todo o nada".
  - `api.ts`: intercepta `fetch("/api/…")` y responde con la misma forma JSON que la API real, así los componentes
    de la plataforma se usan casi sin cambios. También genera las descargas (`descargas.ts`).
  - `sesion.ts` y `hooks.tsx`: la cuenta elegida en la entrada y la protección de páginas por permisos.
- `src/lib/f2/` tiene la lógica de la sala (quórum, mayorías, cronómetro, votaciones, permisos) portada desde la
  plataforma real para que corra en el navegador.
- Los datos se vuelven a cargar solos cada día (para que los plazos tengan sentido) o con **Reiniciar datos**.

## Actualizar la demo

Cualquier push a `main` la vuelve a publicar con la GitHub Action `.github/workflows/pages.yml`
(compila y despliega en ~2 minutos). También se puede lanzar a mano en la pestaña **Actions → Publicar en GitHub Pages → Run workflow**.

```bash
cd ~/proyectos/unachmun-demo
npm install
npm run dev            # http://localhost:3000/unachmun-demo/
# … cambios …
npm run typecheck && npm run build   # comprueba que compile (genera out/)
git add -A && git commit -m "Demo: …" && git push
```

### Traer cambios de la plataforma real (rama `fase2-plataforma`)

La demo no depende del repositorio principal; los cambios se copian a mano:

1. **Componentes de pantalla** (`src/components/f2/**`): se pueden copiar casi tal cual. Excepciones adaptadas para la demo
   (revisar el diff en vez de sobrescribir): `Bandera.tsx` (ruta con `conBase`), `EnVivo.tsx` (escucha los datos locales en
   vez de SSE), `Refresco.tsx` y `org/RefrescoGlobal.tsx` (vacíos), `MenuPersona.tsx` y `BotonSalir.tsx` («Cambiar de rol»),
   `delegado/Subir.tsx` (sin subida real), `TablaBitacora.tsx` (lee los datos locales) y el texto de `org/FormPersonas.tsx`.
2. **Lógica pura** (`src/lib/f2/calculos.ts`, `fechas.ts`, `permisos.ts`): se copian tal cual.
3. **Lógica con base de datos** (`sala.ts`, `acciones-sala.ts`, `delegado.ts`, `panel.ts`, `comite.ts`, `puntajes.ts`):
   aplicar el mismo cambio a la versión de la demo, que trabaja sobre `leer()` / `mutar()` en vez de Prisma.
4. **Rutas de API nuevas**: añadir su manejador en `src/demo/api.ts` con la misma respuesta JSON.
5. **Páginas** (`src/app/plataforma/**`): en la demo son componentes cliente que leen los datos con `useYo()` y `leer()`.
6. **Datos de ejemplo**: cambiar `src/demo/semilla.ts` y subir `ESQUEMA` en `src/demo/db.ts` para que los navegadores
   que ya abrieron la demo carguen los datos nuevos.

Antes de publicar, revisar que no entren secretos, `.env`, correos reales ni datos personales reales.
