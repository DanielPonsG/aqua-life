# AquaLife · Sistema de diseño «Etiqueta de planta»

Toma el lenguaje de la etiqueta del bidón y del informe sanitario: tinta azul marino, el azul de
la tapa, blanco clínico, datos tabulados y números grandes. Modo *Persuade*: la página existe
para que el visitante arme su pedido o escriba por WhatsApp. Los tokens viven en
`src/styles/global.css` (`@theme`; la paleta por defecto de Tailwind está desactivada).

## Color (Claro y Oscuro)

El sitio soporta **Modo Claro y Modo Oscuro** (`html[data-theme='light'|'dark']` + `prefers-color-scheme`,
persistido en `localStorage: aqualife:theme`, sin FOUC) preservando la identidad corporativa:

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#071826` | Fondo base de página |
| `surface` | `#EEF6FB` | `#0C2234` | Secciones alternas y cabeceras internas |
| `elevated` | `#FFFFFF` | `#102C42` | Tarjetas, formularios, campos, drawer móvil y barra flotante |
| `line` / `line-strong` | `#D3E3EE` / `#78848C` | `#1D3F59` / `#5C84A3` | Divisores / bordes de campos (WCAG 1.4.11) |
| `fg` / `fg-muted` | `#0A1F2E` / `#4A5B68` | `#F0F7FC` / `#A4BED1` | Texto principal y secundario (WCAG AA) |
| `brand` / `accent` | `#0757A8` / `#0757A8` | `#1569C7` / `#54C8F5` | Botón primario / enlaces, íconos e indicador activo |
| `hero` / `ink` / `ink-soft` | `#061D2F` / `#0A1F2E` / `#1D3647` | fijos | Bandas acuáticas oscuras (Hero, purificación, footer) |
| `cap` | `#2BB3E6` | fijo | Azul tapa: **solo** sobre `ink`/`hero` o relleno decorativo |
| `wa` / `wa-text` | `#0E7A5F` / `#0E7A5F` | `#0E7F63` / `#3AD1A2` | **Solo** acciones y enlaces de WhatsApp |

## Tipografía

- **Funnel Display** (títulos, peso 600, tracking negativo) y **Funnel Sans** (texto), variables y
  autoalojadas con la Fonts API de Astro (`astro.config.mjs`).
- Escala: `text-display` (Hero), `text-h2`, `text-h3`; `text-label` para rótulos de datos.
- `numeral`: cifras tabulares en Funnel Display (precios, volúmenes, contadores).
- **Sin etiquetas en mayúsculas sobre los títulos** (eyebrow/kicker). Los números de sección solo
  donde la secuencia es información (las 4 etapas).

## Marca

- Logo oficial vectorizado (`src/assets/brand/`, `npm run logo`): trazos fieles al original (puntas
  agudas de «A», «Q» maciza con corte de ola y cola, «LIFE» sin compresión, degradado azul y rótulos
  `GRANEROS` / `PLANTA PURIFICADORA`). Header usa `<Icon name="aqualife">` en `currentColor` + `Q`
  en azul tapa; Footer muestra el lockup blanco completo (`aqualife-logo-blanco.svg`) sin recortes;
  Preloader, cortina, favicon e íconos PWA usan el isotipo `Q`.

## Firma visual

- **Luz de agua en loop** (`.water-light` + `.water-caustics`): doble capa cáustica SVG periódica
  (`stitchTiles="stitch"`) a contracorriente con desplazamiento continuo GPU y máscara vertical suave,
  solo en las bandas oscuras (Hero, purificación, footer). Quieta con movimiento reducido.
- **Transiciones suaves de agua (`WaterSeam.astro`):** desvanecido tonal multipaso + doble onda
  arquitectónica sutil en todas las uniones entre secciones de contenido y bandas acuáticas oscuras
  (adaptable a Claro y Oscuro).
- **Bidón 3D** en el Hero (three.js) con respaldo SVG y etiqueta con el logo oficial completo.
- **Motion graphics de purificación (`PurificationTubes.astro`):** flujo autónomo en bucle continuo
  al entrar en pantalla con conductos animados (`01 → 02 → 03 → 04`), selección directa por etapa y
  botón Pausar/Reproducir.
- **Ficha tipo etiqueta (`.product-card`) y marcos editoriales (`.photo-frame`):** radio de 10 px
  (`rounded-card`), bordes 1 px con aro interior sutil y sombras ópticas suaves en capas.

## Forma

Radio de 6 px (`rounded-label`) en botones/chips/inputs y 10 px (`rounded-card`) en fichas, paneles
y marcos de foto; botones de al menos 48 px de alto. Sombras ópticas limpias y sutiles (sin sombras
pesadas ni texto con degradado).

## Movimiento

GSAP + ScrollTrigger (`scrub`, duración 1 = progreso) y Lenis solo en escritorio. Se anima solo
`transform`, `opacity` y `clip-path`; todo se pausa fuera de pantalla y respeta
`prefers-reduced-motion` (queda el estado final). Sin JS, cada módulo muestra su estado final.

## Copy

Lo esencial: un título y una línea. «Pedir por WhatsApp» solo en el envío del formulario de pedido;
los botones genéricos dicen «Escríbenos». No se afirman certificaciones, años, equipo ni cifras sin
respaldo en `PRODUCT.md`.
