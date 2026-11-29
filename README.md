# AquaLife · Agua purificada a domicilio

Sitio web de **AquaLife**, planta purificadora de agua en **Graneros, Chile** (Región de O'Higgins), con reparto a domicilio. Los pedidos se hacen por WhatsApp con el mensaje ya escrito.

**Sitio publicado:** https://danielponsg.github.io/aqua-life/

Estado, convenciones y pendientes para seguir el desarrollo: [`DESARROLLO.md`](DESARROLLO.md).

> ⚠️ **Datos e imágenes de ejemplo.** WhatsApp, teléfono, dirección, precios, comunas, horario y etapas del proceso son de ejemplo. Las fotografías son de ejemplo generadas con IA de Google (y 3 de apoyo de Unsplash; detalle en `src/assets/images/CREDITOS.md`). El sitio va con `noindex` hasta tener los datos y fotos reales.

## Stack

- [Astro 7](https://astro.build): sitio estático, mejora progresiva y mínimo JS.
- [Tailwind CSS 4](https://tailwindcss.com) con `@tailwindcss/vite`, más [tailwind-animations](https://github.com/midudev/tailwind-animations).
- Fuentes autoalojadas (Archivo y Onest) con la Fonts API de Astro.
- Íconos con `astro-icon` (Lucide) y SVG propios en `src/icons/`.
- Imágenes optimizadas con `astro:assets` (AVIF + WebP) y Hero scroll-scrubbing en `<canvas>` 2D compatible con secuencia WebP de Google Veo.

## Desarrollo

```sh
npm install
npx astro dev --background   # http://localhost:4321/aqua-life/
npx astro dev stop
npm run build                # genera dist/
npx astro check              # tipos y diagnósticos
npm test                     # tests (Vitest) de src/lib
npm run video:frames         # convierte src/assets/video/hero-bidon.mp4 a frames .webp
```

## Dónde se edita cada cosa

| Qué | Archivo |
|---|---|
| WhatsApp, teléfono, correo, dirección, horario, hora de corte, pago | `src/data/business.ts` |
| Productos y precios | `src/data/products.ts` |
| Etapas del proceso, frase de garantía, cuidado del bidón | `src/data/process.ts` |
| Comunas y pasos del reparto | `src/data/coverage.ts` |
| Preguntas frecuentes | `src/data/faq.ts` |
| Menú y enlaces del footer | `src/data/navigation.ts` |
| Mostrar el sitio en Google (`indexable`) | `src/data/site.ts` |
| Keyframes, prompts de Google Veo y manifiesto del Hero | `src/assets/video/PROMPTS-VEO.md` · `src/data/hero-frames.json` |
| Dominio y ruta base | `astro.config.mjs` (`site`, `base`) |
| Colores, tipografía y tokens | `src/styles/global.css` (`@theme`) |

## Estructura

```
scripts/
└─ extract-frames.mjs   convierte .mp4 de Google Veo en secuencia .webp (desktop + móvil)
src/
├─ assets/
│  ├─ images/           fotos de ejemplo (guía de reemplazo en CREDITOS.md)
│  └─ video/            keyframes/01-start-frame.png + PROMPTS-VEO.md
├─ components/
│  ├─ layout/           Header (adaptativo), Footer, WhatsAppFloat
│  ├─ sections/         Hero (Canvas 2D), ProductsPreview, ProcessRoute, Faq…
│  ├─ products/         ProductCard, OrderForm
│  └─ ui/               Button, WhatsAppButton, SectionHeader, Badge, Photo…
├─ data/                datos del negocio (TypeScript tipado + hero-frames.json)
├─ layouts/             BaseLayout (SEO, Open Graph, JSON-LD)
├─ lib/                 whatsapp, format, schema, url
├─ pages/               index, productos, proceso, reparto, 404, robots.txt
├─ scripts/             hero-scrub, order-form, reveal
└─ styles/              global.css
```

## Publicación

Cada push a `main` compila y publica en GitHub Pages con `.github/workflows/deploy.yml`.

Para usar un dominio propio:

1. En `astro.config.mjs`, cambia `site` al dominio y `base` a `'/'`.
2. Configura el dominio en *Settings → Pages* del repositorio.
3. Con los datos reales cargados, pon `indexable: true` en `src/data/site.ts`.
