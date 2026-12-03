# Imágenes: origen y reemplazo

- **Fotos reales de AquaLife mejoradas en estudio:** productos, «Quiénes somos» y la cabecera de
  `/empresas/`. Parten fielmente de las fotografías reales en `originales/` y fueron restauradas y
  encuadradas en 4:3/3:2 de alta nitidez con IA preservando envases, tapas y etiquetas reales.
- **Referenciales:** proceso, planta, reparto y ambiente. Son fotografías generadas con IA de
  Google (Nano Banana) bajo la dirección visual de AquaLife, más 3 de apoyo de Unsplash (licencia
  gratuita), mientras llegan fotos reales de la planta.

> **Para reemplazar una imagen:** guarda la nueva en la misma ruta y con el mismo nombre (`.webp`,
> `.jpg` o `.png`, ajustando la extensión en el import si cambia) y revisa su texto `alt` en
> `src/data/` o en el componente. Astro genera los tamaños y formatos en el build.

| Archivo | Dónde se ve | Origen |
|---|---|---|
| `productos/recarga-20l.webp` | Catálogo: Recarga de bidón 20 L | Real mejorada con IA (base: `originales/bidones-20l-planta.jpeg`) |
| `productos/bidon-20l-real.webp` | Catálogo: Bidón nuevo 20 L | Real mejorada con IA (base: `originales/bidones-20l-planta.jpeg`) |
| `productos/bidon-10l-desechable.webp` | Catálogo: Bidón 10 L | Real mejorada con IA (base: `originales/bidon-10l-nuevo-formato-promo.jpeg` y `bidones-10l-bodega.jpeg`) |
| `productos/eco-agua-box-10l.webp` | Catálogo: Eco Agua Box 10 L | Real mejorada con IA (base: `originales/evento-stand-productos.jpeg`) |
| `productos/dispensador-mesa.webp` | Catálogo: Dispensador de mesa | Real mejorada con IA (base: `originales/evento-stand-productos.jpeg`) |
| `productos/dispensador-electrico.webp` | Catálogo: Dispensador eléctrico | Real mejorada con IA (base: `originales/evento-stand-productos.jpeg`) |
| `planta/bidones-planta.webp` | Quiénes somos (portada) y cabecera de `/empresas/` | Real mejorada con IA (base: `originales/bidones-20l-planta.jpeg`) |
| `proceso/grifo-tuberia.webp` | Proceso, etapa 01 (filtros sedimentos/carbón) | IA de Google (Nano Banana) |
| `proceso/grifo-laboratorio.webp` | Proceso, etapa 02 (osmosis inversa) | IA de Google (Nano Banana) |
| `proceso/vaso-agua.webp` | Proceso, etapa 03 (cámara luz ultravioleta) | IA de Google (Nano Banana) |
| `proceso/sellado-tapa.webp` | Proceso, etapa 04 (ozono y sello 20 L) | IA de Google (Nano Banana) |
| `planta/planta.webp` | Nuestra planta en Graneros (`/reparto/`, `/proceso/`) | IA de Google (Nano Banana) |
| `reparto/reparto-carga.webp` | Reparto, paso 1 (carga en racks) | IA de Google (Nano Banana) |
| `reparto/reparto-camioneta.webp` | Reparto, paso 2 (furgón en ruta) | IA de Google (Nano Banana) |
| `ambiente/llenado-vaso.webp` | Cuidado del bidón (`/proceso/`) | IA de Google (Nano Banana) |
| `ambiente/llenado-alto.webp` | Preguntas frecuentes (vaso de agua azul) | Unsplash (referencia temporal) |
| `reparto/en-casa.webp` | Reparto, paso 3 (en casa) | Unsplash (referencia temporal) |
| `ambiente/cierre-vaso.webp` | Cierre de página (Final CTA) | Unsplash (referencia temporal, Brendan Church) |

## Originales (`originales/` y `marca/originales/`)

Fotos y logos tal como llegaron de AquaLife (por WhatsApp), con nombres descriptivos. No se
importan en la web: son la fuente para recortes y para mejorarlas con IA.

| Archivo | Contenido |
|---|---|
| `originales/evento-stand-productos.jpeg` | Mesa de un evento: bidón en dispensador de mesa, Eco Agua Box, bidón de 10 L y bidón con bomba eléctrica |
| `originales/bidones-20l-planta.jpeg` | Bidones de 20 L en la planta |
| `originales/bidones-10l-bodega.jpeg` | Bidones de 10 L en la bodega |
| `originales/bidon-10l-nuevo-formato-promo.jpeg` | Promoción del bidón de 10 L desechable (trae estrella y cartel) |
| `marca/originales/logo-aqualife-cuadrado.jpeg` | Logo sobre fondo (500 px) |
| `marca/originales/logo-aqualife-fondo-montana.jpeg` | Logo sobre fondo de montaña (340 px) |

## Marca (`src/assets/brand/`)

Vectorización oficial fiel desde el maestro restaurado (`src/assets/images/marca/logo-oficial-hd.png`,
basado en `marca/originales/logo-aqualife-cuadrado.jpeg` y `logo-aqualife-fondo-montana.jpeg`)
generada con `npm run logo` (`scripts/build-logo.mjs`): lockup completo a color, versión blanca para
fondos oscuros, wordmark `AQUA / LIFE`, isotipo (`Q` de ola), íconos SVG sin colisión de IDs en
`src/icons/` (`aqualife.svg`, `aqualife-mark.svg`) y `public/favicon.svg` (con `npm run icons` se
regeneran los PNG de `public/icons/`).

El Hero no usa foto: el bidón es un modelo 3D (three.js) con un SVG de respaldo
(`src/components/sections/HeroBottle.astro`).

## Otros archivos en `/public`

- `public/favicon.svg`: ícono de la pestaña del navegador.
- `public/share.jpg`: tarjeta Open Graph (1200 × 630).
