# AquaLife · Agua purificada a domicilio

Sitio web de **AquaLife**, planta purificadora de agua en **Graneros, Chile** (Región de O'Higgins), con reparto a domicilio. Los pedidos se hacen por WhatsApp con el mensaje ya escrito.

**Sitio publicado:** https://danielponsg.github.io/aqua-life/

Estado, convenciones y pendientes para seguir el desarrollo: [`DESARROLLO.md`](DESARROLLO.md).

> ⚠️ **Datos e imágenes de ejemplo.** WhatsApp, teléfono, dirección, precios, comunas, horario y etapas del proceso son de ejemplo. Las fotografías son de ejemplo generadas con IA de Google (y 3 de apoyo de Unsplash; detalle en `src/assets/images/CREDITOS.md`). El sitio va con `noindex` hasta tener los datos y fotos reales.

## Stack

- [Astro 7](https://astro.build) con `<ClientRouter />` (View Transitions + `prefetch`), sitio estático, mejora progresiva y code-splitting por ruta.
- [Tailwind CSS 4](https://tailwindcss.com) con `@tailwindcss/vite`.
- **GSAP 3.15** (`ScrollTrigger`, `DrawSVGPlugin`, `MotionPathPlugin`, `MorphSVGPlugin`) + **Lenis** dinámico solo en desktop (`(min-width: 1024px) and (pointer: fine)`).
- Fuentes autoalojadas (Archivo y Onest) con la Fonts API de Astro.
- Íconos con `astro-icon` (Lucide) y SVG propios en `src/icons/`.
- Imágenes optimizadas con `astro:assets` (AVIF + WebP), Hero híbrido 60 fps (GPU puro en móvil procedural / `<canvas>` 2D en desktop / secuencia WebP de Google Veo), Motion Graphics interactivo del proceso de purificación y mapa esquemático SVG de cobertura.

## Desarrollo

```sh
npm install
npx astro dev --background   # http://localhost:4321/aqua-life/
npx astro dev stop
npm run build                # genera dist/
npx astro check              # tipos y diagnósticos
npm test                     # tests (Vitest) de src/lib
npm run video:frames         # convierte src/assets/video/hero-bidon.mp4 a frames .webp
npm run icons                # regenera public/icons/*.png desde public/favicon.svg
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
.agents/skills/          skills de proyecto (aqualife-design-guard, astro-gsap-transitions)
public/                  favicon.svg, share.jpg, icons/ (PNG de la app, `npm run icons`)
scripts/
└─ extract-frames.mjs    convierte .mp4 de Google Veo en secuencia .webp (desktop + móvil)
src/
├─ assets/
│  ├─ images/            fotos de ejemplo (guía de reemplazo en CREDITOS.md)
│  └─ video/             keyframes/01-start-frame.png + PROMPTS-VEO.md
├─ components/
│  ├─ layout/            Header (adaptativo), Footer, WhatsAppFloat, Preloader, PageTransition
│  ├─ sections/          Hero, PurificationMotionGraphic, CoverageMap, ProcessRoute, Faq…
│  ├─ products/          ProductCard, OrderForm (presets, localStorage, estimador)
│  └─ ui/                Button, WhatsAppButton, SectionHeader, Badge, Photo…
├─ data/                 datos del negocio (TypeScript tipado + hero-frames.json)
├─ layouts/              BaseLayout (SEO, Open Graph, JSON-LD, ClientRouter)
├─ lib/                  whatsapp, format, cutoff (horario Chile), schema, url
├─ pages/                index, productos, proceso, reparto, 404, robots.txt
├─ scripts/
│  ├─ motion/            core, router, preloader, hero, sections, purification, coverage-map
│  ├─ cutoff-badge.ts    reloj vivo de hora de corte (America/Santiago)
│  └─ order-form.ts      lógica del formulario «Arma tu pedido» y estimador rápido
└─ styles/               global.css
```

## Publicación

Cada push a `main` compila y publica en GitHub Pages con `.github/workflows/deploy.yml`.

Para usar un dominio propio:

1. En `astro.config.mjs`, cambia `site` al dominio y `base` a `'/'`.
2. Configura el dominio en *Settings → Pages* del repositorio.
3. Con los datos reales cargados, pon `indexable: true` en `src/data/site.ts`.
