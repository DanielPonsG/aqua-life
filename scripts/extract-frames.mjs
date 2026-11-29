#!/usr/bin/env node
/**
 * Convierte el video de 5 s generado en Google Flow / Veo (src/assets/video/hero-bidon.mp4)
 * en una secuencia ligera de fotogramas .webp para renderizar a 60 fps en <canvas> 2D:
 *   - public/assets/hero-frames/desktop/frame-001.webp ... (1280×720, WebP q76)
 *   - public/assets/hero-frames/mobile/frame-001.webp  ... (720×405, WebP q72)
 * Y actualiza src/data/hero-frames.json para activar automáticamente el modo secuencia.
 *
 * Uso:
 *   npm run video:frames
 *   npm run video:frames -- ruta/a/mi-video.mp4
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const inputArg = process.argv[2] ?? 'src/assets/video/hero-bidon.mp4';
const inputPath = path.resolve(root, inputArg);
const FPS = 18; // 5 s × 18 fps ≈ 90 frames (fluido al retroceder/avanzar y < 2 MB total)

if (!fs.existsSync(inputPath)) {
  console.error(`\nNo se encontró el video en: ${inputPath}`);
  console.error('Guarda tu archivo .mp4 generado en Google Flow / Veo en src/assets/video/hero-bidon.mp4');
  console.error('Consulta src/assets/video/PROMPTS-VEO.md para los fotogramas y el prompt listo.\n');
  process.exit(1);
}

async function resolveFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {
    try {
      const mod = await import('ffmpeg-static');
      if (mod.default && fs.existsSync(mod.default)) return mod.default;
    } catch {
      // sigue al mensaje de ayuda
    }
  }
  console.error('\nNo se encontró ffmpeg en el sistema ni ffmpeg-static instalado.');
  console.error('Instala uno de los dos y vuelve a ejecutar:');
  console.error('  winget install Gyan.FFmpeg');
  console.error('  # o localmente: npm i -D ffmpeg-static\n');
  process.exit(1);
}

const ffmpegBin = await resolveFfmpeg();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aqualife-frames-'));

try {
  console.log(`Extrayendo fotogramas a ${FPS} fps desde ${path.relative(root, inputPath)}...`);
  execFileSync(
    ffmpegBin,
    ['-y', '-i', inputPath, '-vf', `fps=${FPS}`, '-q:v', '2', path.join(tmpDir, 'raw-%04d.png')],
    { stdio: 'inherit' },
  );

  const rawFiles = fs
    .readdirSync(tmpDir)
    .filter((f) => f.endsWith('.png'))
    .sort();

  if (!rawFiles.length) {
    throw new Error('ffmpeg no generó fotogramas. Verifica que el archivo .mp4 sea válido.');
  }

  const desktopOut = path.join(root, 'public/assets/hero-frames/desktop');
  const mobileOut = path.join(root, 'public/assets/hero-frames/mobile');
  fs.rmSync(desktopOut, { recursive: true, force: true });
  fs.rmSync(mobileOut, { recursive: true, force: true });
  fs.mkdirSync(desktopOut, { recursive: true });
  fs.mkdirSync(mobileOut, { recursive: true });

  let desktopBytes = 0;
  let mobileBytes = 0;

  for (let i = 0; i < rawFiles.length; i++) {
    const rawBuf = fs.readFileSync(path.join(tmpDir, rawFiles[i]));
    const name = `frame-${String(i + 1).padStart(3, '0')}.webp`;

    const dBuf = await sharp(rawBuf)
      .resize(1280, 720, { fit: 'cover', position: 'center' })
      .webp({ quality: 76, effort: 5 })
      .toBuffer();
    fs.writeFileSync(path.join(desktopOut, name), dBuf);
    desktopBytes += dBuf.length;

    const mBuf = await sharp(rawBuf)
      .resize(720, 405, { fit: 'cover', position: 'center' })
      .webp({ quality: 72, effort: 5 })
      .toBuffer();
    fs.writeFileSync(path.join(mobileOut, name), mBuf);
    mobileBytes += mBuf.length;
  }

  const manifest = {
    hasSequence: true,
    count: rawFiles.length,
    desktopDir: '/assets/hero-frames/desktop',
    mobileDir: '/assets/hero-frames/mobile',
  };
  fs.writeFileSync(path.join(root, 'src/data/hero-frames.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(`\nListo: ${rawFiles.length} fotogramas generados.`);
  console.log(`  Desktop (1280×720): ${(desktopBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`  Mobile  (720×405):  ${(mobileBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log('El Hero en <canvas> 2D activará la secuencia automáticamente al compilar o iniciar Astro.\n');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
