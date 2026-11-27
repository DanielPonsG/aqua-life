/**
 * Rutas internas con la base del sitio (astro.config.mjs → `base`).
 * En GitHub Pages el sitio vive en /aqua-life/; con dominio propio la base es "/".
 *   url('/productos/') → "/aqua-life/productos/"
 *   url('/')           → "/aqua-life/"
 */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export const url = (path: string): string => `${BASE}${path.startsWith('/') ? path : `/${path}`}`;
