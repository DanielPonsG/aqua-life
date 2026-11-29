# AquaLife · Estado y guía para seguir el desarrollo

Última actualización: 28-11-2026. Léelo antes de retomar el trabajo, junto con `PRODUCT.md` (qué es el producto) y `README.md` (stack, comandos, dónde se edita cada dato).

## Estado actual

- **Marca y ubicación:** **AquaLife** (sin espacio), planta purificadora en **Graneros, Región de O'Higgins, Chile** (reparto en Graneros y comunas cercanas).
- **Publicado:** https://danielponsg.github.io/aqua-life/ (repo público `DanielPonsG/aqua-life`, rama `main`).
- **Despliegue:** cada push a `main` corre `.github/workflows/deploy.yml` (`npm ci` → `astro check` → `npm test` → `build` → GitHub Pages).
- **Páginas:** `/`, `/productos/` (con formulario «Arma tu pedido»), `/proceso/`, `/reparto/` y `404`.
- **Hero cinematográfico:** `Hero.astro` + `src/scripts/hero-scrub.ts` sobre fondo `#061D2F` (`--color-hero`) con recorrido sticky (`220vh` móvil / `320vh` desktop), `<canvas>` 2D a 60 fps y 3 bloques sincronizados (`0–28 %`, `34–66 %`, `72–100 %`). Funciona en **Modo Dual**:
  - *Modo procedural (activo ahora):* anima el fotograma inicial LCP (`hero-bidones.webp`) con dolly-in hacia el sello azul `#2BB3E6`, cáusticas y microburbujas confinadas al bidón.
  - *Modo secuencia de video Google Veo:* al guardar el `.mp4` de 5 s en `src/assets/video/hero-bidon.mp4` y correr `npm run video:frames` (`scripts/extract-frames.mjs`), se extraen ~90 fotogramas `.webp` (desktop y móvil) en `public/assets/hero-frames/` y se actualiza `src/data/hero-frames.json` (`hasSequence: true`) para activar el scrubbing fotograma a fotograma automáticamente.
- **Imágenes de ejemplo:** 12 fotografías de ejemplo en alta resolución generadas con IA de Google (Nano Banana) + 3 de apoyo de Unsplash (detalle en `src/assets/images/CREDITOS.md`). `src/assets/video/keyframes/01-start-frame.png` y `src/assets/video/PROMPTS-VEO.md` contienen el fotograma inicial y los prompts listos para Google Flow / Veo.
- **Tests:** Vitest en `src/lib/*.test.ts` (`format` y `whatsapp`, incluido `communeWaLink` — **22 tests**).
- **Sin indexar:** `src/data/site.ts` → `indexable: false`. Todo el sitio lleva `noindex` mientras los datos sean de ejemplo.
- La web anterior (HTML plano) está en `Desktop/aqua-life`. Solo se rescataron el contenido y los datos; su CSS/JS **no** se reutiliza.

## Pendientes

### Del dueño (bloquean indexar el sitio)

1. **Datos reales** en `src/data/business.ts`: correo, dirección real en Graneros, horario, hora de corte y formas de pago (WhatsApp y teléfono `+56 9 7202 9505` ya cargados).
2. **Precios y productos** en `src/data/products.ts`.
3. **Comunas/sectores reales de reparto** en `src/data/coverage.ts` (hoy tiene comunas de ejemplo alrededor de Graneros: Graneros, Rancagua, Codegua, Mostazal, Machalí, Olivar, Doñihue, Requínoa).
4. **Confirmar textos** de `src/data/process.ts`: las 4 etapas, «Qué incluye la recarga» y los consejos de cuidado (sobre todo la limpieza del dispensador). No afirmar certificaciones ni resoluciones sanitarias sin respaldo.
5. **Fotos reales** de la planta y productos de AquaLife (reemplazar los archivos en `src/assets/images/` conservando los mismos nombres; ver `src/assets/images/CREDITOS.md`).
6. **Video del Hero en Google Flow / Veo (opcional):** subir `src/assets/video/keyframes/01-start-frame.png` (y el fotograma final `02-end-frame.png`) siguiendo `src/assets/video/PROMPTS-VEO.md`, guardar el `.mp4` en `src/assets/video/hero-bidon.mp4` y correr `npm run video:frames`.
7. **Dominio propio**, si se compra: en `astro.config.mjs`, `site` pasa a ser el dominio y `base` pasa a `'/'`. Luego se configura en *Settings → Pages*.
8. Con todo lo anterior listo: `indexable: true` en `src/data/site.ts`, y validar el JSON-LD en el Rich Results Test de Google.

### Técnicos (opcionales)

- `DESIGN.md` con el sistema de diseño (hoy vive en `src/styles/global.css` y en este archivo).
- Más tests: `schema.ts` (JSON-LD) y la lógica de `src/scripts/order-form.ts`.
- Si se agregan redes sociales en `business.social`, revisar el footer y el `sameAs` del JSON-LD.

## Sistema de diseño «Etiqueta de planta»

Toma el lenguaje de la etiqueta del bidón y del informe sanitario: tinta azul marino, el azul de la tapa, blanco clínico, datos tabulados y números grandes. El modo es *Persuade*: la página existe para que el visitante escriba por WhatsApp.

- **Reglas de color** (tokens en `@theme` de `global.css`; la paleta por defecto de Tailwind está desactivada):
  - `hero` (#061D2F): fondo de estudio del Hero cinematográfico (coincide pixel a pixel con `hero-bidones.webp` / `01-start-frame.png`).
  - `ink` (#0A1F2E): texto principal, bandas invertidas y footer.
  - `wa` (verde): **solo** acciones de WhatsApp.
  - `cap` (#2BB3E6): **solo** sobre `ink` / `hero` o como relleno decorativo. Nunca como texto sobre blanco, porque no pasa contraste.
  - `brand` (#0757A8): enlaces y botón primario.
  - Sin glassmorphism ni sombras pesadas de tarjeta.
- **Tipografía:**
  - Archivo variable para títulos (peso 650) y para volúmenes y precios en ancho expandido (`font-expanded`, `font-wide`).
  - Onest variable para el texto.
  - Ambas son autoalojadas con la Fonts API de Astro y el provider local, porque el remoto no trae el eje `wdth`.
- **Forma:** radio de 6 px (`rounded-label`), botones de al menos 48 px de alto y bordes de 1 px `line`.
- **Pieza firma:** la ficha de producto tipo etiqueta, con volumen grande, divisor perforado (`rule-perforated`) y filas tabuladas.
- **Animación:**
  - Hero: `<canvas>` 2D controlado por scroll (`src/scripts/hero-scrub.ts`) con máscara radial de bordes, pausa automática fuera del viewport y fallback estático limpio con `<noscript>` y `prefers-reduced-motion: reduce`.
  - Resto de la landing: `tailwind-animations` + `src/scripts/reveal.ts`, animaciones CSS puras ligadas al scroll (`animation-timeline: view()` en `QualityBand` y `ProcessRoute`), micro-zoom suave en `ProductCard` y acordeón progresivo `<details>` (`interpolate-size: allow-keywords`).

## Convenciones técnicas (fáciles de romper)

- **Enlaces internos siempre con `url()`** (`src/lib/url.ts`), porque el sitio vive bajo `/aqua-life/`. Nunca escribas `href="/productos/"` a mano (también aplica a rutas de frames en `public/assets/...`).
- **`trailingSlash: 'always'`:** las rutas terminan en `/` (`url('/productos/')`).
- **Datos solo en `src/data/`**, tipados en `types.ts`. Los componentes no repiten precios, horarios ni formas de pago: los leen de ahí.
- **Mensajes de WhatsApp solo con `src/lib/whatsapp.ts`.** Su formato está fijado por tests (`waLink`, `orderMessage`, `productWaLink`, `communeWaLink`).
- **Header adaptativo:** solo la portada (`index.astro`) pasa `headerTheme="dark-over-hero"` a `BaseLayout` para flotar sobre `#061D2F` y cambiar a blanco al salir del Hero; las páginas internas usan el header claro `sticky`.
- **Imágenes con el componente `Photo`** (`<Picture>` en avif/webp con `fallbackFormat="webp"`). El fallback por defecto en PNG pesaba varios MB. Usa `priority` solo en la imagen LCP de cada página.
- **Mejora progresiva / Zero-JS por defecto:**
  - el menú móvil usa la Popover API (el JS solo agrega `inert`);
  - la FAQ usa `<details name="faq">`;
  - la barra móvil de WhatsApp aparece con una animación por scroll en CSS (retrasada en la portada para no tapar el Hero);
  - el formulario funciona sin JS (GET a `wa.me`), y el JS reescribe el `text` y marca la comuna como `required`;
  - el Hero funciona sin JS mostrando el Bloque 1 y la imagen LCP estática.
- **Espacios en Astro:** un salto de línea antes de una etiqueta inline se pierde («se sellaantes»). Usa `{' '}`.
- **JSON-LD:** se genera desde `src/lib/schema.ts` y se escapa `<` en `BaseLayout`.
- **Dev server:** `npx astro dev --background` (ver `AGENTS.md`). La URL local es http://localhost:4321/aqua-life/.

## Verificación antes de dar algo por terminado

```sh
npx astro check && npm test && npm run build
```

Además, revisa en el navegador a 390, 768 y 1440 px que no haya scroll horizontal ni textos cortados. Haz clic en los CTA de WhatsApp (incluidas las comunas) y comprueba que el mensaje salga bien escrito.
