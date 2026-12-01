# AquaLife · Estado y guía para seguir el desarrollo

Última actualización: 30-11-2026 (Hero con bidón SVG, diagrama con cámara en móvil y pulido móvil; rama `mejoras/hero-movil`, sin commit). Léelo antes de retomar el trabajo, junto con `PRODUCT.md` (qué es el producto) y `README.md` (stack, comandos, dónde se edita cada dato).

## Estado actual

- **Marca y ubicación:** **AquaLife** (sin espacio), planta purificadora en **Graneros, Región de O'Higgins, Chile** (reparto en Graneros y comunas cercanas).
- **Publicado:** https://danielponsg.github.io/aqua-life/ (repo público `DanielPonsG/aqua-life`, rama `main`).
- **Despliegue:** cada push a `main` corre `.github/workflows/deploy.yml` (`npm ci` → `astro check` → `npm test` → `build` → GitHub Pages).
- **Páginas:** `/`, `/productos/` (con formulario «Arma tu pedido»), `/proceso/`, `/reparto/` y `404`.
- **Hero «bidón que se llena» y preloader:** `Hero.astro` + `HeroBottle.astro` + `Preloader.astro` + `src/scripts/motion/` (`core.ts`, `preloader.ts`, `hero.ts`, `sections.ts`) sobre fondo `#061D2F` (`--color-hero`).
  - El bidón es un **SVG en línea** (sin foto ni canvas; el LCP es el `<h1>`). Recorrido `h-[240svh]` móvil / `lg:h-[300svh]` con contenedor fijo `h-svh` (no salta con la barra del navegador).
  - Una sola línea de tiempo GSAP (duración 1 = progreso) con `ScrollTrigger` `scrub` (0,4 móvil / 0,6 escritorio): bloque 1 (0–0,28) bidón limpio con poca agua; bloque 2 (0,30–0,66) chorro, sube el agua y se encienden las 4 etapas; bloque 3 (0,70–0,84) baja la tapa, pulso y «SELLADO».
  - Escritorio: medidor de nivel junto al bidón (regla 0–20 L, marca que sube con el agua y lectura en litros con `Intl.NumberFormat('es-CL')`); oculto bajo 1024 px.
  - Pose por bloque medida en cada `refresh`: en móvil el bidón se escala al espacio libre bajo el texto (nunca se tapan) y en pantallas bajas aparece recién en el bloque 2. Ola, burbujas y flotación van aparte, en pausa fuera de pantalla.
  - Sin JS o con `prefers-reduced-motion`: bidón lleno y sellado por CSS (sin GSAP), en el flujo bajo el texto en móvil.
  - *Preloader «Etiqueta de planta»:* solo en la portada (`/`) en la primera visita de sesión (`sessionStorage`), vinculado a `document.fonts.ready` (timeout de seguridad `2000 ms`) y encadenado a la entrada del Bloque 1 del Hero.
- **Imágenes de ejemplo:** 11 fotografías de ejemplo generadas con IA de Google (Nano Banana) + 3 de apoyo de Unsplash (detalle en `src/assets/images/CREDITOS.md`). Se retiró el camino de video Google Veo (frames, script y prompts) porque el Hero ya no usa foto.
- **Tests:** Vitest en `src/lib/*.test.ts` (`format`, `cutoff` con festivos y horario de verano, `whatsapp`, `order`, `consumption`, `schema` y `diagram-camera` — **59 tests**).
- **Skills y reglas locales:** `AGENTS.md` actualizado con pautas anti-bloqueo Chrome/Windows; skills de proyecto en `.agents/skills/` (`aqualife-design-guard`, `astro-gsap-transitions`) y skill global `chrome-devtools-windows-audit`.
- **Sin indexar:** `src/data/site.ts` → `indexable: false`. Todo el sitio lleva `noindex` mientras los datos sean de ejemplo.
- La web anterior (HTML plano) está en `Desktop/aqua-life`. Solo se rescataron el contenido y los datos; su CSS/JS **no** se reutiliza.

## Último hito (30-11-2026 · Hero en móvil, diagrama con cámara y pulido móvil)

Salió de revisar la versión publicada a 390×844: el bidón del Hero se veía cortado y tapado por el velo oscuro, la transición era apenas un zoom de 1,24× y el diagrama de purificación se encogía a una franja de ~100 px.

- **Hero:** bidón SVG que se llena y se sella con el scroll (ver «Estado actual»). Se borraron `hero-frames.json`, `scripts/extract-frames.mjs`, `src/assets/video/`, `hero-bidones.webp` y el script `video:frames`. El preloader ya no espera una imagen.
- **Diagrama (`PurificationMotionGraphic` + `purification.ts`):**
  - Línea de tiempo maestra de 4 tramos de 3,6 s: un pulso de agua recorre la planta en orden (`data-pmg-route`), la etapa donde está queda destacada (las demás al 55 %), su pestaña se va llenando (`data-pmg-tab-bar`) y el bidón se llena y sella en la etapa 04. Elegir una etapa repite su tramo.
  - Móvil (< 640 px): «cámara» que anima el `viewBox` hacia la etapa activa (`chamberViewBox()` en `src/lib/diagram-camera.ts`, con tests), encuadre 22:25 con los textos del SVG legibles, y cambio de etapa deslizando el dedo.
  - Textos: «Planta en vivo · 4 etapas» (cabecera en una línea), «MEMBRANA», «SALES FUERA» y detalle de la etapa 02 sin «semipermeable».
- **Pulido móvil:** fichas de producto en horizontal bajo 640 px (foto angosta + etiqueta), y la portada en móvil bajó de ~11.500 a ~9.800 px. Salida suave del Hero en todos los tamaños.
- **Pendientes menores cerrados:** `border-line-strong` en chips, presets y estimador; menú móvil que se cierra al navegar y con «Armar mi pedido»; cantidad sobre 50 corregida mientras se escribe; `shrink-0` en el ícono de `Badge`.
- **Verificado:** `astro check` (0 errores, 72 archivos), `npm test` (59/59), `npm run build` (5 páginas). Chrome a 390×844, 360×640, 768×1024, 1280×800 y 1440×900 (portada completa en escritorio y `/proceso/`) (0 scroll horizontal); Hero recorrido por código a 390 px: 82 frames, máx. 17,2 ms, 0 frames largos; modo sin JS en móvil y escritorio; ida y vuelta `/` → `/proceso/` → `/` desde el menú móvil sin errores de consola.
- **Abierto:** confirmar con el dueño si la dirección del formulario queda obligatoria. Sigue abierta la decisión sobre la etiqueta en mayúsculas (ver hito anterior).

## Hito anterior (30-11-2026 · Revisión UX y técnica)

Salió de una revisión con Impeccable (diseño 20/36, técnico 13/20). Publicado en `main` el 30-11-2026.

- **Flujo de pedido:** «Pedir por WhatsApp» queda solo para el envío del formulario (único que manda el pedido completo). Los CTA genéricos dicen «Escríbenos (por WhatsApp)»; Hero, cierre y barra móvil llevan como primario «Armar mi pedido» (`orderFormHref()` en `src/lib/order.ts`). Las fichas de producto y las comunas (lista y mapa) abren el formulario con `?producto=` / `?comuna=` ya elegidos; en `/productos/` el «Pedir» de la ficha preselecciona sin navegar. La barra móvil se oculta mientras el formulario está en pantalla.
- **Formulario:** «Otra comuna» pide la comuna escrita (sale como «X (consultar cobertura)»), dirección obligatoria con JS, la cantidad corregida se ve en el campo (999 → 50, con aviso), vista previa «Ver el mensaje que se enviará», borrador en `sessionStorage` y envío con `waLink()`. Lógica pura en `src/lib/order.ts` (testeada).
- **Fallos corregidos:** barras de progreso del Hero y del preloader (la clase `scale-x-*` de Tailwind se multiplicaba con el `transform` del script); respaldo de 3,5 s del preloader en el script inline (y no se re-ejecuta al navegar a `/`); anclas en desktop (`anchors: false` en Lenis y `scrollToElement` con posición numérica); carga directa con `#ancla` (Lenis cortaba el salto suave); reloj de corte con festivos (`business.holidays`) y días hábiles desde `business.hours`; estimador de consumo (`src/lib/consumption.ts`: 3–4 personas = 7–9 recargas/mes); nota del mapa bajo Graneros; menú móvil sin Popover API (iOS 16) y foco al cerrar; cada módulo se monta aislado (`mountStep` en `router.ts`).
- **Portada:** sin `ProcessRoute` (sigue en `/proceso/`); el reparto sube justo después de los precios. Móvil: 14.311 → 11.483 px y las comunas empiezan a ~4.800 px.
- **Accesibilidad:** token `line-strong` para bordes de campos (3,8:1), total animado oculto al lector de pantalla con un `<output>` que anuncia el valor final, diagrama sin anuncios mientras avanza solo y con botones `aria-pressed`, textos del SVG ocultos bajo 640 px, «20 L» con contorno, bloques 2 y 3 del Hero con `inert`, controles de 44–48 px.
- **Limpieza:** borrados `reveal.ts` y `hero-scrub.ts`; manifest generado en `src/pages/manifest.webmanifest.ts` con íconos PNG (`npm run icons`); etapas del diagrama (`shortLabel`, `tag`) en `process.ts`; comunas del mapa desde `coverage.ts` (el build falla si falta una coordenada); sin sitemap mientras `indexable: false`; `theme-color` claro en páginas internas; correo vacío hasta confirmarlo.
- **Abierto:** el detector de Impeccable marca la etiqueta en mayúsculas sobre cada título (`SectionHeader`, `PageHero`, Hero) como patrón genérico; se dejó a propósito como parte del lenguaje «etiqueta». Decidir si se mantiene.
- **Revisión independiente y QA en vivo (30-11-2026 · sin commit ni push todavía):**
  - Verificado en `mejoras/revision-ux`: `astro check` (0 errores en 70 archivos), `npm test` (52/52), `npm run build` (5 páginas, 0 enlaces rotos/IDs duplicados/warnings JSON-LD), Chrome real en `1440×900`, `768×1024`, `390×844` y `360×800` (0 errores de consola, 0 scroll horizontal), `prefers-reduced-motion: reduce` (preloader omitido, Hero colapsado, `WhatsAppFloat` suprimida en `#pedido`) y recorrido de teclado (`#contenido`, `inert` en Hero y foco en `#menu-movil`).
  - Sus pendientes menores (contraste de chips, menú móvil, cantidad > 50, jerga del diagrama y `Badge`) se cerraron en el hito siguiente.

## Hito previo (29-11-2026 · v2 Motion Graphics, ClientRouter y Conversión)

- **Transiciones fluidas entre páginas (`<ClientRouter />` + `prefetch`):**
  - `astro.config.mjs` habilita `prefetch` automático en viewport; `BaseLayout.astro` integra `<ClientRouter />`, `PageTransition.astro` y `src/scripts/motion/router.ts`.
  - Transición híbrida sin cortes: crossfade editorial rápido (~240 ms) entre páginas claras (`Productos` ↔ `Proceso` ↔ `Reparto`) con indicador activo deslizante en el `Header` (`transition:name="nav-active-bar"`), cortina fluida `#061D2F` vía `clip-path` al cruzar hacia/desde el Hero oscuro (`/`), y micro-barra `#2BB3E6` solo si la red supera 190 ms.
  - Limpieza determinista en `astro:before-swap` (`ScrollTrigger.getAll().kill()`, teardown de contextos GSAP/observers/listeners) y code-splitting dinámico por ruta en `astro:page-load` (verificado estable en 4 MB de heap tras múltiples navegaciones).
- **Motion Graphics interactivo del proceso de purificación:**
  - `PurificationMotionGraphic.astro` + `src/scripts/motion/purification.ts` usando los plugins gratuitos incluidos en `gsap@3.15.1` (`DrawSVGPlugin`, `MotionPathPlugin`, `MorphSVGPlugin`) sobre plano sanitario SVG (0 dependencias nuevas).
  - Montado en `/proceso/` (`variant="full"`) y en portada `/` (`variant="compact"`), con pestañas táctiles (`01 Filtros`, `02 Ósmosis`, `03 Luz UV`, `04 Ozono y sello`), pausa automática fuera del viewport (`IntersectionObserver`) y fallback estático para `prefers-reduced-motion`.
- **Conversión y mejoras UX:**
  - Reloj vivo de hora de corte para Chile (`America/Santiago`, 0 dependencias) en `src/lib/cutoff.ts` + `src/scripts/cutoff-badge.ts` (cubierto por `src/lib/cutoff.test.ts`).
  - `OrderForm.astro` + `src/scripts/order-form.ts`: presets rápidos de cantidad (`×1`, `×2`, `×3`, `×5`), memoria de última comuna en `localStorage`, preselección por URL (`?producto=...&cantidad=...`), total animado con GSAP y estimador rápido de consumo mensual en `/productos/`.
  - `CoverageMap.astro` + `src/scripts/motion/coverage-map.ts`: mapa esquemático SVG (< 5 KB) de Graneros y comunas cercanas con rutas animadas (`DrawSVGPlugin`) sincronizado con `CoverageList.astro`.
  - `public/manifest.webmanifest` para acceso directo móvil tipo app.
- **Verificado:** `npx astro check` (0 errores en 65 archivos), `npm test` (27/27), `npm run build` (1,24 s), traza Chrome en `/` (**LCP 246 ms**, **CLS 0.00**), auditoría móvil `390 px` / desktop `1440 px` y 0 errores de consola.

## Pendientes

### Del dueño (bloquean indexar el sitio)

1. **Datos reales** en `src/data/business.ts`: correo (hoy vacío a propósito: `aqualife.cl` ya tiene correo activo y podría no ser del dueño), dirección real en Graneros, horario, hora de corte, festivos sin reparto (`holidays`) y formas de pago (WhatsApp y teléfono `+56 9 7202 9505` ya cargados). Falta también definir costo de despacho y pedido mínimo, que hoy no se muestran.
2. **Precios y productos** en `src/data/products.ts`.
3. **Comunas/sectores reales de reparto** en `src/data/coverage.ts` (hoy tiene comunas de ejemplo alrededor de Graneros: Graneros, Rancagua, Codegua, Mostazal, Machalí, Olivar, Doñihue, Requínoa).
4. **Confirmar textos** de `src/data/process.ts`: las 4 etapas, «Qué incluye la recarga» y los consejos de cuidado (sobre todo la limpieza del dispensador). No afirmar certificaciones ni resoluciones sanitarias sin respaldo.
5. **Fotos reales** de la planta y productos de AquaLife (reemplazar los archivos en `src/assets/images/` conservando los mismos nombres; ver `src/assets/images/CREDITOS.md`).
6. **Dominio propio**, si se compra: en `astro.config.mjs`, `site` pasa a ser el dominio y `base` pasa a `'/'`. Luego se configura en *Settings → Pages*.
7. Con todo lo anterior listo: `indexable: true` en `src/data/site.ts`, y validar el JSON-LD en el Rich Results Test de Google.

### Técnicos (opcionales / limpieza rápida)

- `DESIGN.md` con el sistema de diseño (hoy vive en `src/styles/global.css` y en este archivo).
- Tests de DOM (formulario, router) si se agrega un entorno tipo `happy-dom`; hoy se verifican en el navegador.
- Si se agregan redes sociales en `business.social`, revisar el footer y el `sameAs` del JSON-LD.

## Sistema de diseño «Etiqueta de planta»

Toma el lenguaje de la etiqueta del bidón y del informe sanitario: tinta azul marino, el azul de la tapa, blanco clínico, datos tabulados y números grandes. El modo es *Persuade*: la página existe para que el visitante escriba por WhatsApp.

- **Reglas de color** (tokens en `@theme` de `global.css`; la paleta por defecto de Tailwind está desactivada):
  - `hero` (#061D2F): fondo de estudio del Hero y del diagrama de proceso.
  - `ink` (#0A1F2E): texto principal, bandas invertidas y footer.
  - `line-strong` (#78848C): borde de los campos de formulario (3,8:1, WCAG 1.4.11); `line` queda para divisores.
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
- **Animación y scroll suave:**
  - Stack: **GSAP + ScrollTrigger** (`ignoreMobileResize: true`, `gsap.matchMedia()`) y **Lenis** cargado dinámicamente **solo en desktop** (`(min-width: 1024px) and (pointer: fine)`) sincronizado con `gsap.ticker` y `lagSmoothing(0)`. Móvil conserva el scroll táctil nativo sin descargar Lenis.
  - Hero: una línea de tiempo con `scrub` en `src/scripts/motion/hero.ts` sobre el SVG de `HeroBottle.astro` (solo `transform`/`opacity`), fallback estático `<noscript>` y `prefers-reduced-motion: reduce`.
  - Módulos (`src/scripts/motion/sections.ts`): coreografía declarativa GPU (`transform`, `opacity`, `clip-path`) con `header-cascade`, `stagger-group`, `clip-media` (con parallax sutil solo desktop), `scrub-line` cross-browser en `QualityBand` y `ProcessRoute`, `Header` adaptativo y `WhatsAppFloat` con `ScrollTrigger` + acordeón progresivo `<details>` (`interpolate-size: allow-keywords` + refresco automático de triggers).

## Convenciones técnicas (fáciles de romper)

- **Enlaces internos siempre con `url()`** (`src/lib/url.ts`), porque el sitio vive bajo `/aqua-life/`. Nunca escribas `href="/productos/"` a mano (también aplica a rutas de frames en `public/assets/...`).
- **`trailingSlash: 'always'`:** las rutas terminan en `/` (`url('/productos/')`).
- **Datos solo en `src/data/`**, tipados en `types.ts`. Los componentes no repiten precios, horarios ni formas de pago: los leen de ahí.
- **Mensajes de WhatsApp solo con `src/lib/whatsapp.ts`.** Su formato está fijado por tests (`waLink`, `orderMessage`, `productInquiryWaLink`, `otherCommuneWaLink`).
- **«Pedir por WhatsApp» es solo el envío del formulario.** Los botones genéricos de WhatsApp dicen «Escríbenos»; cualquier «Pedir»/«Armar pedido» lleva al formulario con `orderFormHref({ productId, commune })` (`src/lib/order.ts`).
- **Anclas:** Lenis va con `anchors: false`; el salto lo resuelve el navegador con `scroll-padding-top` y `router.ts` lo repite en cargas directas con `#ancla`. Para desplazar por código usa `scrollToElement()` de `core.ts`.
- **Header adaptativo:** solo la portada (`index.astro`) pasa `headerTheme="dark-over-hero"` a `BaseLayout` para flotar sobre `#061D2F` y cambiar a blanco al salir del Hero; las páginas internas usan el header claro `sticky`.
- **Imágenes con el componente `Photo`** (`<Picture>` en avif/webp con `fallbackFormat="webp"`). El fallback por defecto en PNG pesaba varios MB. Usa `priority` solo en la imagen LCP de cada página.
- **Mejora progresiva / Zero-JS por defecto:**
  - el menú móvil usa la Popover API (el JS solo agrega `inert`);
  - la FAQ usa `<details name="faq">`;
  - la barra móvil de WhatsApp aparece con GSAP ScrollTrigger al salir del Hero (con fallback visible por defecto sin JS o con movimiento reducido);
  - el formulario funciona sin JS (GET a `wa.me`), y el JS reescribe el `text` y marca la comuna como `required`;
  - el Hero funciona sin JS mostrando el Bloque 1 y la imagen LCP estática.
- **Espacios en Astro:** un salto de línea antes de una etiqueta inline se pierde («se sellaantes»). Usa `{' '}`.
- **JSON-LD:** se genera desde `src/lib/schema.ts` y se escapa `<` en `BaseLayout`.
- **Triggers globales (`ScrollTrigger`):** cualquier toggle persistente tras pasar el Hero (`Header` adaptativo, `WhatsAppFloat`) debe llevar `end: 'max'` para no perder `onEnter` en saltos rápidos o anclas; no activar `limitCallbacks: true`.
- **Dev server y auditoría Chrome en Windows:** para pruebas locales con Chrome DevTools MCP, levantar `npx astro preview --port 4321 --host 127.0.0.1` (o `npm run dev`) como daemon fuera del sandbox; pasar siempre `waitForStableDom: false` y callbacks síncronos en `evaluate_script` (sin `setTimeout` largos) para evitar bloqueos sobre páginas animadas. La URL local es http://localhost:4321/aqua-life/. Con Claude in Chrome (la ventana no baja de ~500 px), los anchos de 390 y 768 px se revisan con un `<iframe>` del mismo origen.

## Verificación antes de dar algo por terminado

```sh
npx astro check && npm test && npm run build
```

Además, revisa en el navegador a 390, 768 y 1440 px que no haya scroll horizontal ni textos cortados. Haz clic en los CTA de WhatsApp (incluidas las comunas) y comprueba que el mensaje salga bien escrito.
