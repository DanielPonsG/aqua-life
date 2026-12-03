# AquaLife · Agua purificada a domicilio

Sitio web de **AquaLife**, planta purificadora de agua en **Graneros, Chile** (Región de O'Higgins), con reparto a domicilio. Los pedidos se hacen por WhatsApp con el mensaje ya escrito.

**Sitio publicado:** https://danielponsg.github.io/aqua-life/

Estado, convenciones y pendientes para seguir el desarrollo: [`DESARROLLO.md`](DESARROLLO.md).

> ⚠️ **Datos de ejemplo.** WhatsApp, teléfono, dirección, precios, comunas, horario, etapas del proceso y beneficios para empresas son de ejemplo. Las fotos de productos y bidones en planta son fotos reales de AquaLife mejoradas en calidad con IA; las de proceso, planta y reparto son referenciales (IA de Google y Unsplash; detalle en `src/assets/images/CREDITOS.md`). El sitio va con `noindex` hasta tener los datos reales.

## Stack

- [Astro 7](https://astro.build) con `<ClientRouter />` (View Transitions + `prefetch`), sitio estático, mejora progresiva y code-splitting por ruta.
- [Tailwind CSS 4](https://tailwindcss.com) con `@tailwindcss/vite`.
- **GSAP 3.15** (`ScrollTrigger`, `DrawSVGPlugin`, `MotionPathPlugin`) + **Lenis** dinámico solo en desktop (`(min-width: 1024px) and (pointer: fine)`).
- **three.js** para el bidón 3D del Hero, cargado con `import()` solo en la portada y con respaldo SVG.
- Fuentes autoalojadas (Funnel Display y Funnel Sans) con la Fonts API de Astro.
- Íconos con `astro-icon` (Lucide) y SVG propios en `src/icons/`.
- Tema Claro / Oscuro automático (`prefers-color-scheme`) con selector manual en el Header, persistencia en `localStorage` y cero parpadeo FOUC en `<ClientRouter />`.
- Imágenes optimizadas con `astro:assets` (AVIF + WebP), motion graphics continuo del proceso de purificación, transiciones líquidas suaves (`WaterSeam`) y mapa esquemático SVG de cobertura.

## Desarrollo

```sh
npm install
npx astro dev --background   # http://localhost:4321/aqua-life/
npx astro dev stop
npm run build                # genera dist/
npx astro check              # tipos y diagnósticos
npm test                     # tests (Vitest) de src/lib
npm run icons                # regenera public/icons/*.png desde public/favicon.svg
npm run logo                 # regenera el logo vectorial (src/assets/brand/, src/icons/aqualife.svg, favicon)
```

## Dónde se edita cada cosa

| Qué | Archivo |
|---|---|
| WhatsApp, teléfono, correo, dirección, horario, hora de corte, pago | `src/data/business.ts` |
| Productos y precios | `src/data/products.ts` |
| Etapas del proceso, «Y cada bidón…», cuidado del bidón | `src/data/process.ts` |
| Beneficios y opciones del formulario de empresas | `src/data/companies.ts` |
| Comunas y pasos del reparto | `src/data/coverage.ts` |
| Preguntas frecuentes | `src/data/faq.ts` |
| Menú y enlaces del footer | `src/data/navigation.ts` |
| Mostrar el sitio en Google (`indexable`) | `src/data/site.ts` |
| Bidón del Hero (3D, respaldo SVG) y su coreografía de scroll | `src/scripts/motion/hero-bottle-3d.ts` · `src/components/sections/HeroBottle.astro` · `src/scripts/motion/hero.ts` |
| Logo y fotos reales (originales, prompts para mejorarlas con IA) | `src/assets/brand/` · `src/assets/images/PROMPTS-GEMINI.md` |
| Dominio y ruta base | `astro.config.mjs` (`site`, `base`) |
| Colores, modo Claro/Oscuro, tipografía y tokens | `src/styles/global.css` (`@theme` y `html[data-theme='dark']`) · `src/scripts/theme.ts` |

## Estructura

```
.agents/skills/          skills de proyecto (aqualife-design-guard, astro-gsap-transitions)
public/                  favicon.svg, share.jpg, icons/ (PNG de la app, `npm run icons`)
scripts/
├─ build-logo.mjs        recrea el logo en SVG (`npm run logo`)
└─ generate-icons.mjs    genera public/icons/*.png desde public/favicon.svg
src/
├─ assets/
│  ├─ brand/             logo vectorial (completo, blanco, wordmark, isotipo)
│  └─ images/            fotos (originales/, CREDITOS.md, PROMPTS-GEMINI.md)
├─ components/
│  ├─ layout/            Header (adaptativo), Footer, WhatsAppFloat, Preloader, PageTransition
│  ├─ sections/          Hero + HeroBottle, PurificationTubes, CoverageMap, ProcessRoute, CompanyBand, Faq…
│  ├─ products/          ProductCard, OrderForm (presets, localStorage, estimador)
│  ├─ companies/         CompanyForm («Solicitar convenio»)
│  └─ ui/                Button, WhatsAppButton, SectionHeader, Badge, Photo, ThemeToggle, WaterSeam
├─ data/                 datos del negocio (TypeScript tipado)
├─ layouts/              BaseLayout (SEO, Open Graph, JSON-LD, tema sin FOUC, ClientRouter)
├─ lib/                  whatsapp, format, cutoff (horario Chile), schema, url, bottle-profile
├─ pages/                index, productos, proceso, reparto, empresas, 404, robots.txt
├─ scripts/
│  ├─ motion/            core, router, preloader, hero, hero-bottle-3d, sections, purification-tubes, coverage-map
│  ├─ theme.ts           gestión Claro/Oscuro y sincronización con ClientRouter
│  ├─ cutoff-badge.ts    reloj vivo de hora de corte (America/Santiago)
│  ├─ company-form.ts    formulario «Solicitar convenio» de /empresas/
│  └─ order-form.ts      lógica del formulario «Arma tu pedido» y estimador rápido
└─ styles/               global.css
```

## Publicación

Cada push a `main` compila y publica en GitHub Pages con `.github/workflows/deploy.yml`.

Para usar un dominio propio:

1. En `astro.config.mjs`, cambia `site` al dominio y `base` a `'/'`.
2. Configura el dominio en *Settings → Pages* del repositorio.
3. Con los datos reales cargados, pon `indexable: true` en `src/data/site.ts`.
