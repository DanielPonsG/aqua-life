# Aqua Life · Estado y guía para seguir el desarrollo

Última actualización: 28-11-2026. Léelo antes de retomar el trabajo, junto con `PRODUCT.md` (qué es el producto) y `README.md` (stack, comandos, dónde se edita cada dato).

## Estado actual

- **Publicado:** https://danielponsg.github.io/aqua-life/ (repo público `DanielPonsG/aqua-life`, rama `main`).
- **Despliegue:** cada push a `main` corre `.github/workflows/deploy.yml` (`npm ci` → `astro check` → `npm test` → `build` → GitHub Pages).
- **Páginas:** `/`, `/productos/` (con formulario «Arma tu pedido»), `/proceso/`, `/reparto/` y `404`.
- **Calidad medida:** Lighthouse móvil ≈ 97–99 rendimiento / 100 accesibilidad / 100 buenas prácticas / 100 SEO, CLS 0.
- **Tests:** Vitest en `src/lib/*.test.ts` (format y whatsapp, 21 tests).
- **Sin indexar:** `src/data/site.ts` → `indexable: false`. Todo el sitio lleva `noindex` mientras los datos sean de ejemplo.
- La web anterior (HTML plano) está en `Desktop/aqua-life`. Solo se rescataron el contenido y los datos; su CSS/JS **no** se reutiliza.

## Pendientes

### Del dueño (bloquean indexar el sitio)

1. **Datos reales** en `src/data/business.ts`: WhatsApp, teléfono, correo, dirección con número, horario, hora de corte y formas de pago.
2. **Precios y productos** en `src/data/products.ts`.
3. **Comunas de reparto** en `src/data/coverage.ts`.
4. **Confirmar textos** de `src/data/process.ts`: las 4 etapas, «Qué incluye la recarga» y los consejos de cuidado (sobre todo la limpieza del dispensador). No afirmar certificaciones ni resoluciones sanitarias sin respaldo.
5. **Fotos reales** de la planta y los productos. Las actuales son de Unsplash (créditos en `src/assets/images/CREDITOS.md`); las de producto miden solo 600 px.
6. **Dominio propio**, si se compra: en `astro.config.mjs`, `site` pasa a ser el dominio y `base` pasa a `'/'`. Luego se configura en *Settings → Pages*.
7. Con todo lo anterior listo: `indexable: true` en `src/data/site.ts`, y validar el JSON-LD en el Rich Results Test de Google.

### Técnicos (opcionales)

- `DESIGN.md` con el sistema de diseño (hoy vive en `src/styles/global.css` y en este archivo).
- Más tests: `schema.ts` (JSON-LD) y la lógica de `src/scripts/order-form.ts`.
- Si se agregan redes sociales en `business.social`, revisar el footer y el `sameAs` del JSON-LD.

## Sistema de diseño «Etiqueta de planta»

Toma el lenguaje de la etiqueta del bidón y del informe sanitario: tinta azul marino, el azul de la tapa, blanco clínico, datos tabulados y números grandes. El modo es *Persuade*: la página existe para que el visitante escriba por WhatsApp.

- **Reglas de color** (tokens en `@theme` de `global.css`; la paleta por defecto de Tailwind está desactivada):
  - `wa` (verde): **solo** acciones de WhatsApp.
  - `cap` (#2BB3E6): **solo** sobre `ink` o como relleno decorativo. Nunca como texto sobre blanco, porque no pasa contraste.
  - `brand` (#0757A8): enlaces y botón primario.
  - Sin gradientes, sin glassmorphism y sin sombras de tarjeta.
- **Tipografía:**
  - Archivo variable para títulos (peso 650) y para volúmenes y precios en ancho expandido (`font-expanded`, `font-wide`).
  - Onest variable para el texto.
  - Ambas son autoalojadas con la Fonts API de Astro y el provider local, porque el remoto no trae el eje `wdth`.
- **Forma:** radio de 6 px (`rounded-label`), botones de al menos 48 px de alto y bordes de 1 px `line`.
- **Pieza firma:** la ficha de producto tipo etiqueta, con volumen grande, divisor perforado (`rule-perforated`) y filas tabuladas.
- **Animación:** `tailwind-animations`, con un reveal al hacer scroll (`src/scripts/reveal.ts`). Respeta `prefers-reduced-motion`. El H1 y la imagen LCP no se animan.

## Convenciones técnicas (fáciles de romper)

- **Enlaces internos siempre con `url()`** (`src/lib/url.ts`), porque el sitio vive bajo `/aqua-life/`. Nunca escribas `href="/productos/"` a mano.
- **`trailingSlash: 'always'`:** las rutas terminan en `/` (`url('/productos/')`).
- **Datos solo en `src/data/`**, tipados en `types.ts`. Los componentes no repiten precios, horarios ni formas de pago: los leen de ahí.
- **Mensajes de WhatsApp solo con `src/lib/whatsapp.ts`.** Su formato está fijado por tests.
- **Imágenes con el componente `Photo`** (`<Picture>` en avif/webp con `fallbackFormat="webp"`). El fallback por defecto en PNG pesaba varios MB. Usa `priority` solo en la imagen LCP de cada página.
- **Zero-JS por defecto:**
  - el menú móvil usa la Popover API (el JS solo agrega `inert`);
  - la FAQ usa `<details name="faq">`;
  - la barra móvil de WhatsApp aparece con una animación por scroll en CSS;
  - el formulario funciona sin JS (GET a `wa.me`), y el JS reescribe el `text` y marca la comuna como `required`.
- **Espacios en Astro:** un salto de línea antes de una etiqueta inline se pierde («se sellaantes»). Usa `{' '}`.
- **JSON-LD:** se genera desde `src/lib/schema.ts` y se escapa `<` en `BaseLayout`.
- **Dev server:** `npx astro dev --background` (ver `AGENTS.md`). La URL local es http://localhost:4321/aqua-life/.

## Verificación antes de dar algo por terminado

```sh
npx astro check && npm test && npm run build
```

Además, revisa en el navegador a 390, 768 y 1440 px que no haya scroll horizontal ni textos cortados. Haz clic en los CTA de WhatsApp y comprueba que el mensaje salga bien escrito.
