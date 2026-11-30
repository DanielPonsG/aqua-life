/**
 * Genera los íconos PNG de la app (manifest y apple-touch-icon) desde `public/favicon.svg`.
 * Uso: `npm run icons` (solo hace falta al cambiar el logo). Usa `sharp`, que ya trae Astro.
 */
import { readFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const INK = '#0A1F2E';
const outDir = new URL('../public/icons/', import.meta.url);
const favicon = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8');

// Contenido del favicon sin su fondo redondeado: se recoloca sobre un cuadrado completo
// para los íconos "maskable" y de iOS (el sistema recorta las esquinas).
const inner = favicon.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<rect width="32" height="32"[^>]*\/>/, '');
const fullBleed = (scale) => {
  const offset = (32 - 32 * scale) / 2;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${INK}"/>` +
      `<g transform="translate(${offset} ${offset}) scale(${scale})">${inner}</g></svg>`,
  );
};

await mkdir(outDir, { recursive: true });
const jobs = [
  { file: 'icon-192.png', size: 192, svg: Buffer.from(favicon) },
  { file: 'icon-512.png', size: 512, svg: Buffer.from(favicon) },
  // Zona segura de un ícono maskable: el 80 % central.
  { file: 'icon-maskable-512.png', size: 512, svg: fullBleed(0.72) },
  { file: 'apple-touch-icon.png', size: 180, svg: fullBleed(0.86) },
];
for (const { file, size, svg } of jobs) {
  await sharp(svg, { density: Math.ceil((size / 32) * 72) })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(new URL(file, outDir).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  console.log(`icons: ${file} (${size}×${size})`);
}
