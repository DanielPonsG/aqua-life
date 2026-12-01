# Imágenes de ejemplo (temporales)

Las imágenes principales de esta carpeta son **fotografías de ejemplo de alta resolución generadas con IA de Google (Nano Banana)** bajo la dirección visual de **AquaLife**, junto con 3 imágenes de apoyo de Unsplash (licencia gratuita).

> **Para reemplazarlas por fotos reales de AquaLife:** guarda cada foto real en la misma ruta con el mismo nombre de archivo (`.webp`, `.jpg` o `.png`, ajustando la extensión en el import si cambia) y actualiza su texto `alt` en `src/data/` o en el componente correspondiente. Astro optimiza automáticamente los tamaños y genera AVIF + WebP en el build.

| Archivo | Dónde se ve | Origen (temporal) |
|---|---|---|
| `productos/bidones-fila.webp` | Catálogo: Recarga de bidón 20 L | IA de Google (Nano Banana) |
| `productos/producto-bidon-20l.webp` | Catálogo: Bidón nuevo 20 L | IA de Google (Nano Banana) |
| `productos/producto-botella.webp` | Catálogo: Bidón con manilla 6 L | IA de Google (Nano Banana) |
| `productos/pack-botellas.webp` | Catálogo: Pack 12 × 500 ml | IA de Google (Nano Banana) |
| `proceso/grifo-tuberia.webp` | Proceso, etapa 01 (filtros sedimentos/carbón) | IA de Google (Nano Banana) |
| `proceso/grifo-laboratorio.webp` | Proceso, etapa 02 (ósmosis inversa) | IA de Google (Nano Banana) |
| `proceso/vaso-agua.webp` | Proceso, etapa 03 (cámara luz ultravioleta) | IA de Google (Nano Banana) |
| `proceso/sellado-tapa.webp` | Proceso, etapa 04 (ozono y sello 20 L) | IA de Google (Nano Banana) |
| `planta/planta.webp` | Nuestra planta en Graneros | IA de Google (Nano Banana) |
| `reparto/reparto-carga.webp` | Reparto, paso 1 (carga en racks) | IA de Google (Nano Banana) |
| `reparto/reparto-camioneta.webp` | Reparto, paso 2 (furgón en ruta) | IA de Google (Nano Banana) |
| `ambiente/llenado-vaso.webp` | Cuidado del bidón (`/proceso/`) | IA de Google (Nano Banana) |
| `ambiente/llenado-alto.webp` | Preguntas frecuentes (vaso de agua azul) | Unsplash (referencia temporal) |
| `reparto/en-casa.webp` | Reparto, paso 3 (en casa) | Unsplash (referencia temporal) |
| `ambiente/cierre-vaso.webp` | Cierre de página (Final CTA) | Unsplash (referencia temporal, Brendan Church) |

El Hero no usa foto: el bidón es un SVG animado (`src/components/sections/HeroBottle.astro`).

## Otros archivos en `/public`

- `public/favicon.svg`: ícono de la pestaña del navegador.
- `public/share.jpg`: tarjeta Open Graph (1200 × 630) generada desde el nuevo fotograma del Hero.
