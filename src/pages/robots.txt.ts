/**
 * robots.txt generado desde `site` + `base` (astro.config.mjs): el dominio se cambia en un solo lugar.
 * Nota: en GitHub Pages de proyecto (/aqua-life/) los buscadores solo leen el robots.txt de la raíz
 * del dominio; este archivo cobra efecto al usar dominio propio. Mientras tanto, el noindex
 * va en cada página (src/data/site.ts).
 */
import type { APIRoute } from 'astro';
import { url } from '@/lib/url';
import { siteSettings } from '@/data/site';

export const GET: APIRoute = ({ site }) => {
  const sitemapPath = url('/sitemap-index.xml');
  const sitemap = site ? new URL(sitemapPath, site).href : sitemapPath;
  // Sin sitemap mientras el sitio sea noindex (datos de ejemplo): astro.config.mjs no lo genera.
  const sitemapLine = siteSettings.indexable ? `\nSitemap: ${sitemap}\n` : '';
  return new Response(`User-agent: *\nAllow: /\n${sitemapLine}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
