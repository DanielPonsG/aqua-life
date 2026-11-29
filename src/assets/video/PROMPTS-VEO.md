# Flujo Google AI para el video del Hero (Nano Banana + Google Flow / Veo)

Este proyecto ya cuenta con el **fotograma inicial generado con IA de Google** y con el motor `<canvas>` 2D listo para reproducir una secuencia de ~90 fotogramas `.webp` a 60 fps al hacer scroll.

## Paso 1 · Fotograma inicial (ya generado)

- Archivo listo para subir: `src/assets/video/keyframes/01-start-frame.png`
- Fondo exacto de estudio: **`#061D2F`** (coincide pixel a pixel con `--color-hero` en `src/styles/global.css`).

## Paso 2 · Generar el fotograma final en Google Nano Banana / Gemini

Sube `01-start-frame.png` como imagen de referencia y usa este prompt:

> Manteniendo exactamente el mismo bidón retornable de agua de 20 litros, material cristalino, manilla lateral integrada, tapa sellada azul celeste #2BB3E6, iluminación cinematográfica de estudio y fondo sólido uniforme color #061D2F de la imagen de referencia: muestra un acercamiento cinematográfico (dolly-in) con una órbita suave de 30 grados hacia la derecha enfocando los hombros y la parte superior del bidón ubicado a la derecha (dejando espacio negativo limpio a la izquierda). Muestra delicadas microgotas de condensación fresca sobre el envase, reflejos cristalinos azul #2BB3E6 en el agua interior y foco macro nítido sobre el sello higiénico intacto del cuello. Misma relación de aspecto 16:9, sin cortes, sin texto, sin logos y sin alterar el color sólido #061D2F del fondo.

Guarda el resultado como `src/assets/video/keyframes/02-end-frame.png`.

## Paso 3 · Generar el video de 5 segundos en Google Flow / Veo (Frames to Video)

Sube `01-start-frame.png` como **fotograma inicial** y `02-end-frame.png` como **fotograma final** en Google Flow / Veo y usa este prompt:

> Animación cinematográfica en una sola toma continua y fluida que va desde la imagen inicial hasta la imagen final. Movimiento de cámara de acercamiento lento tipo dolly-in con órbita suave de 30 grados hacia la derecha a velocidad completamente constante de principio a fin. El bidón de agua de 20 litros gira muy sutilmente mientras el agua cristalina en su interior genera un delicado brillo acuático y las microgotas reflejan la luz de contorno azul celeste #2BB3E6, manteniendo siempre el sello intacto. Iluminación de estudio estable sin parpadeos, fondo sólido azul marino profundo #061D2F completamente limpio e invariable. Prohibido hacer cortes de cámara, cambios de plano, aceleraciones bruscas, desenfoques excesivos o agregar texto. Duración de 5 segundos, alta definición.

## Paso 4 · Convertir el video a secuencia WebP (60 fps sin saltos)

1. Guarda el video descargado de Veo en:
   `src/assets/video/hero-bidon.mp4`
2. Ejecuta en la raíz del proyecto:
   ```sh
   npm run video:frames
   ```
3. El script extrae ~90 fotogramas `.webp` (versión desktop 1280×720 y móvil 720×405) en `public/assets/hero-frames/` y actualiza `src/data/hero-frames.json`. El Hero en `<canvas>` 2D comenzará a usar los fotogramas reales automáticamente sin editar ningún componente.
