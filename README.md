# Aqua Life · Agua purificada a domicilio

Sitio web de **Aqua Life**, planta purificadora con reparto en Santiago. Los pedidos se hacen por WhatsApp con el mensaje ya escrito.

**Sitio publicado:** https://danielponsg.github.io/aqua-life/

Estado, convenciones y pendientes para seguir el desarrollo: [`DESARROLLO.md`](DESARROLLO.md).

> ⚠️ **Datos de ejemplo.** WhatsApp, teléfono, dirección, precios, comunas, horario y etapas del proceso son de ejemplo. Las fotos son temporales de Unsplash. El sitio va con `noindex` hasta tener los datos reales.

## Stack

- [Astro 7](https://astro.build): sitio estático, sin JS por defecto.
- [Tailwind CSS 4](https://tailwindcss.com) con `@tailwindcss/vite`, más [tailwind-animations](https://github.com/midudev/tailwind-animations).
- Fuentes autoalojadas (Archivo y Onest) con la Fonts API de Astro.
- Íconos con `astro-icon` (Lucide) y SVG propios en `src/icons/`.
- Imágenes optimizadas con `astro:assets` (AVIF + WebP).

## Desarrollo

```sh
npm install
npx astro dev --background   # http://localhost:4321/aqua-life/
npx astro dev stop
npm run build                # genera dist/
npx astro check              # tipos y diagnósticos
npm test                     # tests (Vitest) de src/lib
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
| Dominio y ruta base | `astro.config.mjs` (`site`, `base`) |
| Colores, tipografía y tokens | `src/styles/global.css` (`@theme`) |

## Estructura

```
src/
├─ assets/images/   fotos (créditos en CREDITOS.md)
├─ components/
│  ├─ layout/       Header, Footer, WhatsAppFloat
│  ├─ sections/     Hero, ProductsPreview, ProcessRoute, Faq…
│  ├─ products/     ProductCard, OrderForm
│  └─ ui/           Button, WhatsAppButton, SectionHeader, Badge, Photo…
├─ data/            datos del negocio (TypeScript tipado)
├─ layouts/         BaseLayout (SEO, Open Graph, JSON-LD)
├─ lib/             whatsapp, format, schema, url
├─ pages/           index, productos, proceso, reparto, 404, robots.txt
├─ scripts/         order-form, reveal
└─ styles/          global.css
```

## Publicación

Cada push a `main` compila y publica en GitHub Pages con `.github/workflows/deploy.yml`.

Para usar un dominio propio:

1. En `astro.config.mjs`, cambia `site` al dominio y `base` a `'/'`.
2. Configura el dominio en *Settings → Pages* del repositorio.
3. Con los datos reales cargados, pon `indexable: true` en `src/data/site.ts`.
