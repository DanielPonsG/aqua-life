# Mejorar las fotos reales con Gemini (agy)

Las fotos reales de AquaLife están en `originales/` (archivo fuente: no se importan en la web).
La web ya usa **recortes** de ellas con los nombres de la tabla. Para mejorarlas con IA, genera
cada imagen con su prompt y **guárdala con el mismo nombre y ruta**: la web la toma sola, sin
cambiar código (Astro la recorta y comprime en el build).

> Regla para todas: conservar el producto **tal como es** (forma del envase, tapa, etiqueta
> AQUA LIFE con su texto y colores). No inventar texto, sellos, certificaciones ni personas.

## Cómo correrlo con agy

Desde la raíz del proyecto, con una imagen a la vez:

```sh
agy -p "<prompt de la tabla>. Imagen de entrada: src/assets/images/originales/<archivo>. Guarda el resultado en src/assets/images/<salida>" \
  --add-dir src/assets/images --print-timeout 600s
```

- En modo `-p` (sin interfaz) agy **rechaza solo** las herramientas que piden permiso de
  «command», y así falló el intento desde Claude Code. Para que funcione, ejecútalo en modo
  interactivo (`agy` sin `-p`, aprobando cuando pregunte) o agrega una regla de permiso en su
  configuración. No hace falta `--dangerously-skip-permissions`.
- También sirve la app de Gemini: sube el original, pega el prompt y descarga el resultado.
- Formato de salida: WebP (o PNG/JPG cambiando la extensión en `src/data/products.ts`).

## Imágenes

| Salida (en `src/assets/images/`) | Original | Tamaño | Prompt |
|---|---|---|---|
| `productos/recarga-20l.webp` | `originales/bidones-20l-planta.jpeg` | 1600 × 1200 | Fotografía de producto realista de tres bidones de agua AquaLife de 20 litros, azules y transparentes, llenos y con tapa azul, en el piso gris de una planta purificadora luminosa. Misma etiqueta AQUA LIFE, nítida y legible. Luz suave de ventana, foco en el bidón central, fondo levemente desenfocado. Sin texto agregado. |
| `productos/bidon-20l-real.webp` | `originales/bidones-20l-planta.jpeg` | 1200 × 1600 | Fotografía de producto de un solo bidón AquaLife de 20 litros, de frente, lleno de agua y con tapa azul, sobre fondo gris claro de estudio con reflejo suave en el piso. Conservar la etiqueta AQUA LIFE exacta (GRANEROS, PLANTA PURIFICADORA) y corregir el texto de contacto para que no se vea deformado. Luz de estudio limpia. |
| `productos/bidon-10l-desechable.webp` | `originales/bidon-10l-nuevo-formato-promo.jpeg` | 1200 × 1600 | Quitar la estrella blanca y el cartel naranja con texto. Dejar el bidón AquaLife de 10 litros con manilla y tapa azul sobre el mesón de acero, con el fondo desenfocado de la planta. Mejorar nitidez, balance de blancos y reflejos del plástico. Conservar la etiqueta tal cual. |
| `productos/eco-agua-box-10l.webp` | `originales/evento-stand-productos.jpeg` | 1200 × 1200 | Aislar la caja «Eco Agua Box» de 10 litros (la caja blanca y celeste con llave negra) y presentarla de frente sobre fondo gris claro de estudio, con sombra suave. Conservar todo el diseño y texto de la caja. Aumentar resolución y nitidez. |
| `productos/dispensador-mesa.webp` | `originales/evento-stand-productos.jpeg` | 1200 × 1600 | Aislar el dispensador blanco de mesa con llave azul que tiene encima un bidón AquaLife de 20 litros invertido, y presentarlo completo sobre fondo gris claro de estudio con sombra suave. Conservar la etiqueta y la forma. Aumentar resolución. |
| `productos/dispensador-electrico.webp` | `originales/evento-stand-productos.jpeg` | 1200 × 1600 | Aislar el bidón azul de 20 litros con la bomba eléctrica verde instalada arriba, y presentarlo completo y derecho sobre fondo gris claro de estudio con sombra suave. Aumentar resolución y nitidez. Sin texto agregado. |
| `planta/bidones-planta.webp` | `originales/bidones-20l-planta.jpeg` | 2400 × 1260 | Misma escena (bidones AquaLife de 20 litros en el piso de la planta, estanques de acero al fondo). Aumentar resolución, corregir el texto deformado de las etiquetas para que diga exactamente lo de la etiqueta real y mantener la luz natural. |

Mientras tanto, `productos/bidon-10l-desechable.webp` es un recorte de
`originales/bidones-10l-bodega.jpeg` (la foto del nuevo formato trae la estrella y el cartel).

## Logo

El logo de la web es una **recreación vectorial** (`src/assets/brand/`, generada con
`npm run logo` desde `scripts/build-logo.mjs`). Si el diseñador de AquaLife tiene el archivo
original (AI, PDF o SVG), conviene reemplazar `src/assets/brand/aqualife-logo.svg` y las demás
variantes por ese vector.
