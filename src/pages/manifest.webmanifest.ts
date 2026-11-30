/**
 * Manifest de la app generado desde `base` (astro.config.mjs) y `src/data/`: al pasar a dominio
 * propio las rutas se actualizan solas. Íconos PNG en `public/icons/` (`npm run icons`).
 */
import type { APIRoute } from 'astro';
import { business } from '@/data/business';
import { url } from '@/lib/url';

export const GET: APIRoute = () => {
  const manifest = {
    name: `${business.name} · Agua purificada a domicilio`,
    short_name: business.name,
    description: `Recarga de bidones de 20 L, bidones nuevos y botellas de agua purificada en ${business.address.commune} y alrededores.`,
    start_url: url('/'),
    scope: url('/'),
    display: 'standalone',
    background_color: '#061D2F',
    theme_color: '#061D2F',
    lang: 'es-CL',
    icons: [
      { src: url('/favicon.svg'), sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: url('/icons/icon-192.png'), sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: url('/icons/icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: url('/icons/icon-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
