// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';
import { siteSettings } from './src/data/site.ts';

// Fuentes autoalojadas desde los paquetes de Fontsource (solo el subset latin: cubre tildes, ñ, ¿, ¡ y ×).
// Se usa el provider local para conservar el eje de ancho (wdth) de Archivo, que el provider remoto no entrega.
const fontsDir = './node_modules/@fontsource-variable';

// https://astro.build/config
export default defineConfig({
  // Publicado en GitHub Pages: https://danielponsg.github.io/aqua-life/
  // Con dominio propio: site: 'https://www.aqualife.cl' y base: '/' (canonical, Open Graph,
  // sitemap, robots.txt y todos los enlaces internos lo toman de estas dos líneas).
  site: 'https://danielponsg.github.io',
  base: '/aqua-life',
  // URLs con barra final (/productos/): coinciden con canonical y sitemap, sin redirecciones 301.
  trailingSlash: 'always',

  // Precarga automática de enlaces visibles para transiciones instantáneas entre páginas.
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },

  fonts: [
    {
      name: 'Archivo',
      cssVariable: '--font-archivo',
      provider: fontProviders.local(),
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          {
            src: [`${fontsDir}/archivo/files/archivo-latin-wdth-normal.woff2`],
            weight: '100 900',
            style: 'normal',
            stretch: '62% 125%',
            display: 'swap',
          },
        ],
      },
    },
    {
      name: 'Onest',
      cssVariable: '--font-onest',
      provider: fontProviders.local(),
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          {
            src: [`${fontsDir}/onest/files/onest-latin-wght-normal.woff2`],
            weight: '100 900',
            style: 'normal',
            display: 'swap',
          },
        ],
      },
    },
  ],

  image: {
    // Tailwind controla el tamaño de las imágenes; Astro solo genera srcset y formatos.
    responsiveStyles: false,
  },

  integrations: [
    // Sitio estático: astro-icon inyecta en el HTML solo los íconos que se usan (sin JS).
    icon(),
    // Mientras el sitio lleve noindex (datos de ejemplo), el sitemap no lista ninguna página.
    sitemap({ filter: (page) => siteSettings.indexable && !page.includes('/404') }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
