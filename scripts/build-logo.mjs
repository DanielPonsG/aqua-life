/**
 * Genera el logo oficial de AquaLife en SVG desde el maestro limpio en alta resolución
 * (`src/assets/images/marca/logo-oficial-hd.png`, restaurado fielmente de los originales en
 * `src/assets/images/marca/originales/`).
 *
 * Algoritmo (100 % determinista, solo usa `sharp` que ya trae Astro):
 * 1. Supersampling 2× + suavizado ligero para obtener un campo de densidad sub-píxel limpio.
 * 2. Marching Squares con interpolación lineal exacta sobre cada arista → contornos cerrados
 *    (exteriores y huecos interiores, unidos con `fill-rule="evenodd"`).
 * 3. Detección de esquinas vivas (vértices agudos de «A», ángulos de «L/I/F/E», puntas de la «Q»)
 *    + rectas limpias (`L`) para tramos planos + curvas cúbicas Bézier (`C`) suaves para arcos.
 *
 * Uso: `npm run logo` y luego `npm run icons`.
 */
import { writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const masterFile = new URL('src/assets/images/marca/logo-oficial-hd.png', root).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const SCALE = 2; // 2048×2048 interno → precisión sub-píxel al llevar a coordenadas 1024
const THRESHOLD = 0.36; // distancia máxima al blanco (excelente contraste incluso en cian claro)

const { data, info } = await sharp(masterFile)
  .resize(1024 * SCALE, 1024 * SCALE, { kernel: 'lanczos3' })
  .blur(1.0)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const W = info.width;
const H = info.height;

// Campo escalar de tinta [0..1] por distancia máxima de canal al blanco (el cian claro tiene R bajo).
const field = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) {
  const p = i * 4;
  const minC = Math.min(data[p], data[p + 1], data[p + 2]);
  field[i] = (255 - minC) / 255;
}

// ---------------------------------------------------------------------------
// Marching Squares sub-píxel → polígonos cerrados
// ---------------------------------------------------------------------------
function extractContours(minYpx, maxYpx) {
  const segs = new Map();
  const keyOf = (x, y) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  const addSeg = (ax, ay, bx, by) => {
    const ka = keyOf(ax, ay);
    const kb = keyOf(bx, by);
    if (ka === kb) return;
    let list = segs.get(ka);
    if (!list) {
      list = [];
      segs.set(ka, list);
    }
    list.push({ ax, ay, bx, by, kb, used: false });
  };

  const interp = (v1, v2) => {
    const d = v2 - v1;
    if (Math.abs(d) < 1e-6) return 0.5;
    return Math.max(0.01, Math.min(0.99, (THRESHOLD - v1) / d));
  };

  // Tabla estándar de Marching Squares (aristas: 0=top, 1=right, 2=bottom, 3=left)
  // Orientación consistente: interior a la izquierda del segmento.
  const TABLE = [
    [],
    [[3, 2]],
    [[2, 1]],
    [[3, 1]],
    [[1, 0]],
    [[3, 0], [1, 2]],
    [[2, 0]],
    [[3, 0]],
    [[0, 3]],
    [[0, 2]],
    [[0, 1], [2, 3]],
    [[0, 1]],
    [[1, 3]],
    [[1, 2]],
    [[2, 3]],
    [],
  ];

  const y0 = Math.max(0, minYpx);
  const y1 = Math.min(H - 2, maxYpx);
  for (let y = y0; y <= y1; y++) {
    const row0 = y * W;
    const row1 = (y + 1) * W;
    for (let x = 0; x < W - 1; x++) {
      const tl = field[row0 + x];
      const tr = field[row0 + x + 1];
      const br = field[row1 + x + 1];
      const bl = field[row1 + x];
      const mask =
        (tl >= THRESHOLD ? 8 : 0) |
        (tr >= THRESHOLD ? 4 : 0) |
        (br >= THRESHOLD ? 2 : 0) |
        (bl >= THRESHOLD ? 1 : 0);
      if (mask === 0 || mask === 15) continue;

      const edgePt = (e) => {
        if (e === 0) return [x + interp(tl, tr), y];
        if (e === 1) return [x + 1, y + interp(tr, br)];
        if (e === 2) return [x + interp(bl, br), y + 1];
        return [x, y + interp(tl, bl)];
      };

      const pairs = TABLE[mask];
      for (const [e1, e2] of pairs) {
        const [ax, ay] = edgePt(e1);
        const [bx, by] = edgePt(e2);
        addSeg(ax / SCALE, ay / SCALE, bx / SCALE, by / SCALE);
      }
    }
  }

  // Encadenar segmentos en lazos cerrados.
  const loops = [];
  for (const list of segs.values()) {
    for (const seg of list) {
      if (seg.used) continue;
      seg.used = true;
      const pts = [[seg.ax, seg.ay]];
      let curK = seg.kb;
      let curX = seg.bx;
      let curY = seg.by;
      const startK = keyOf(seg.ax, seg.ay);
      let guard = 0;
      while (curK !== startK && guard++ < 50000) {
        pts.push([curX, curY]);
        const nextList = segs.get(curK);
        if (!nextList) break;
        const next = nextList.find((s) => !s.used);
        if (!next) break;
        next.used = true;
        curK = next.kb;
        curX = next.bx;
        curY = next.by;
      }
      if (pts.length >= 8) loops.push(pts);
    }
  }
  return loops;
}

// ---------------------------------------------------------------------------
// Simplificación con preservación de esquinas + curvas cúbicas Bézier suaves
// ---------------------------------------------------------------------------
function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function pointLineDist(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-9) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function rdpOpen(pts, eps) {
  if (pts.length <= 2) return pts.slice();
  let maxD = 0;
  let idx = 0;
  const a = pts[0];
  const b = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointLineDist(pts[i], a, b);
    if (d > maxD) {
      maxD = d;
      idx = i;
    }
  }
  if (maxD > eps) {
    const left = rdpOpen(pts.slice(0, idx + 1), eps);
    const right = rdpOpen(pts.slice(idx), eps);
    return left.slice(0, -1).concat(right);
  }
  return [a, b];
}

/** Suaviza el polígono cerrado sin tocar puntos angulosos, luego ajusta rectas L y cúbicas C. */
function fitLoopToPath(rawPts, { cornerDeg = 36, lineTol = 0.55, curveEps = 0.6, windowPx = 3.5 } = {}) {
  const n = rawPts.length;
  // Paso 1: resampleado uniforme cada ~1.0 px en espacio 1024 para estabilizar ángulos.
  const pts = [rawPts[0]];
  for (let i = 1; i < n; i++) {
    if (dist(rawPts[i], pts[pts.length - 1]) >= 0.9) pts.push(rawPts[i]);
  }
  if (pts.length > 3 && dist(pts[0], pts[pts.length - 1]) < 0.7) pts.pop();
  const m = pts.length;
  if (m < 4) return '';

  // Paso 2: detectar esquinas mediante ángulo entre cuerdas atrás/adelante de longitud `windowPx`.
  const angles = new Float64Array(m);
  const stepPt = (idx, dir) => {
    let acc = 0;
    let cur = idx;
    for (let k = 0; k < m / 2; k++) {
      const next = (cur + dir + m) % m;
      acc += dist(pts[cur], pts[next]);
      cur = next;
      if (acc >= windowPx) break;
    }
    return pts[cur];
  };

  for (let i = 0; i < m; i++) {
    const prev = stepPt(i, -1);
    const next = stepPt(i, 1);
    const v1x = pts[i][0] - prev[0];
    const v1y = pts[i][1] - prev[1];
    const v2x = next[0] - pts[i][0];
    const v2y = next[1] - pts[i][1];
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 < 1e-6 || l2 < 1e-6) continue;
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
    angles[i] = (Math.acos(dot) * 180) / Math.PI;
  }

  // Supresión de no-máximos locales para ubicar exactamente el vértice de cada esquina.
  const corners = [];
  const win = Math.max(2, Math.round(windowPx));
  for (let i = 0; i < m; i++) {
    if (angles[i] < cornerDeg) continue;
    let isMax = true;
    for (let d = -win; d <= win; d++) {
      if (d === 0) continue;
      const j = (i + d + m) % m;
      if (angles[j] > angles[i] || (angles[j] === angles[i] && j < i)) {
        isMax = false;
        break;
      }
    }
    if (isMax) corners.push(i);
  }

  const f = (v) => Math.round(v * 10) / 10;

  /** Agrega un segmento cúbico suave con control de tangente acotado (evita picos/lazos). */
  const cubicSeg = (p0, p1, p2, p3) => {
    const segLen = dist(p1, p2);
    if (segLen < 1e-4) return '';
    const clampVec = (vx, vy, maxLen) => {
      const len = Math.hypot(vx, vy);
      if (len <= maxLen || len < 1e-6) return [vx, vy];
      const s = maxLen / len;
      return [vx * s, vy * s];
    };
    const [t1x, t1y] = clampVec((p2[0] - p0[0]) / 6, (p2[1] - p0[1]) / 6, segLen * 0.38);
    const [t2x, t2y] = clampVec((p3[0] - p1[0]) / 6, (p3[1] - p1[1]) / 6, segLen * 0.38);
    return `C${f(p1[0] + t1x)} ${f(p1[1] + t1y)} ${f(p2[0] - t2x)} ${f(p2[1] - t2y)} ${f(p2[0])} ${f(p2[1])}`;
  };

  // Sin esquinas (óvalo cerrado puro, p. ej. interior de una «O»): Catmull-Rom cerrado sobre RDP.
  if (corners.length === 0) {
    // 2 pasadas de suavizado Laplaciano suave en curvas puras cerradas.
    let sm = pts;
    for (let pass = 0; pass < 2; pass++) {
      sm = sm.map((p, i) => {
        const prev = sm[(i - 1 + sm.length) % sm.length];
        const next = sm[(i + 1) % sm.length];
        return [(prev[0] + p[0] * 2 + next[0]) / 4, (prev[1] + p[1] * 2 + next[1]) / 4];
      });
    }
    const half = Math.floor(sm.length / 2);
    const s1 = rdpOpen(sm.slice(0, half + 1), curveEps);
    const s2 = rdpOpen(sm.slice(half).concat([sm[0]]), curveEps);
    const simp = s1.slice(0, -1).concat(s2.slice(0, -1));
    const k = simp.length;
    if (k < 3) return '';
    let d = `M${f(simp[0][0])} ${f(simp[0][1])}`;
    for (let i = 0; i < k; i++) {
      d += cubicSeg(simp[(i - 1 + k) % k], simp[i], simp[(i + 1) % k], simp[(i + 2) % k]);
    }
    return d + 'Z';
  }

  // Con esquinas: construir cada tramo entre corners[c] y corners[c+1].
  let d = `M${f(pts[corners[0]][0])} ${f(pts[corners[0]][1])}`;
  for (let c = 0; c < corners.length; c++) {
    const startIdx = corners[c];
    const endIdx = corners[(c + 1) % corners.length];
    const seg = [];
    let idx = startIdx;
    while (true) {
      seg.push(pts[idx]);
      if (idx === endIdx) break;
      idx = (idx + 1) % m;
      if (seg.length > m + 1) break;
    }

    // Comprobar si el tramo es una recta limpia.
    let maxLineErr = 0;
    const a = seg[0];
    const b = seg[seg.length - 1];
    for (let i = 1; i < seg.length - 1; i++) {
      const err = pointLineDist(seg[i], a, b);
      if (err > maxLineErr) maxLineErr = err;
    }

    if (maxLineErr <= lineTol || seg.length <= 2) {
      d += `L${f(b[0])} ${f(b[1])}`;
    } else {
      // 3 pasadas de suavizado interior (extremos de esquina fijos) antes de RDP + cúbicas acotadas.
      let smooth = seg;
      for (let pass = 0; pass < 3; pass++) {
        smooth = smooth.map((p, i) => {
          if (i === 0 || i === smooth.length - 1) return p;
          const prev = smooth[i - 1];
          const next = smooth[i + 1];
          return [(prev[0] + p[0] * 2 + next[0]) / 4, (prev[1] + p[1] * 2 + next[1]) / 4];
        });
      }
      const simp = rdpOpen(smooth, curveEps);
      if (simp.length === 2) {
        d += `L${f(simp[1][0])} ${f(simp[1][1])}`;
      } else {
        for (let i = 0; i < simp.length - 1; i++) {
          const p0 = i === 0 ? simp[0] : simp[i - 1];
          const p1 = simp[i];
          const p2 = simp[i + 1];
          const p3 = i + 2 >= simp.length ? simp[simp.length - 1] : simp[i + 2];
          d += cubicSeg(p0, p1, p2, p3);
        }
      }
    }
  }
  return d + 'Z';
}

function loopBBox(pts) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY };
}

function loopArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

// Extraer contornos por banda vertical para mantener precisión y limpieza.
const granerosLoops = extractContours(230 * SCALE, 312 * SCALE).filter((l) => loopArea(l) > 8);
const mainLoops = extractContours(315 * SCALE, 712 * SCALE).filter((l) => loopArea(l) > 25);
const plantaLoops = extractContours(752 * SCALE, 814 * SCALE).filter((l) => loopArea(l) > 6);

// Separar la Q (x: 318..505, y: 318..560) del resto de letras (A, U, A, L, I, F, E).
const qLoops = [];
const letterLoops = [];
for (const l of mainLoops) {
  const b = loopBBox(l);
  const isQ = b.minX >= 316 && b.maxX <= 504 && b.minY >= 318 && b.maxY <= 562;
  if (isQ) qLoops.push(l);
  else letterLoops.push(l);
}

// Cajas globales reales
const allMain = [...qLoops, ...letterLoops].flat();
const wordBox = loopBBox(allMain);
const qBox = loopBBox(qLoops.flat());
const lockBox = loopBBox([...granerosLoops, ...qLoops, ...letterLoops, ...plantaLoops].flat());

// Ajustar paths con tolerancias afinadas por escala (curvas de la Q ultra limpias, aristas rectas nítidas).
const granerosD = granerosLoops
  .map((l) => fitLoopToPath(l, { cornerDeg: 44, lineTol: 0.42, curveEps: 0.45, windowPx: 2.6 }))
  .join('');
const plantaD = plantaLoops
  .map((l) => fitLoopToPath(l, { cornerDeg: 44, lineTol: 0.36, curveEps: 0.38, windowPx: 2.2 }))
  .join('');
const qD = qLoops
  .map((l) => fitLoopToPath(l, { cornerDeg: 54, lineTol: 0.75, curveEps: 0.75, windowPx: 5.5 }))
  .join('');
const lettersD = letterLoops
  .map((l) => fitLoopToPath(l, { cornerDeg: 42, lineTol: 0.95, curveEps: 0.65, windowPx: 4.5 }))
  .join('');

// Onda diagonal tonal sobre las letras (A, U, A, L, I, F, E) que reproduce el juego de azules oficial.
const waveOverlayD =
  'M140 508 C220 458 295 456 365 480 C445 506 508 420 582 462 C645 498 690 505 742 548 C775 576 792 642 855 660 L855 712 L140 712 Z';

// ---------------------------------------------------------------------------
// Ensamblado de variantes oficiales
// ---------------------------------------------------------------------------
const r = (n) => Math.round(n * 10) / 10;
const vb = (b, pad = 10) => `${r(b.minX - pad)} ${r(b.minY - pad)} ${r(b.w + pad * 2)} ${r(b.h + pad * 2)}`;

const colorDefs = (id) =>
  `<defs>` +
  `<linearGradient id="${id}-ink" x1="0" y1="0" x2="0" y2="1">` +
  `<stop offset="0" stop-color="#0D3B73"/><stop offset="0.58" stop-color="#154791"/><stop offset="1" stop-color="#1C46A0"/></linearGradient>` +
  `<linearGradient id="${id}-sheen" x1="0" y1="0" x2="1" y2="1">` +
  `<stop offset="0" stop-color="#278AE3" stop-opacity="0.55"/><stop offset="0.55" stop-color="#1E62C4" stop-opacity="0.42"/><stop offset="1" stop-color="#2972D4" stop-opacity="0.32"/></linearGradient>` +
  `<linearGradient id="${id}-q" x1="0.15" y1="0" x2="0.85" y2="1">` +
  `<stop offset="0" stop-color="#5FD0F9"/><stop offset="0.48" stop-color="#1E9AE6"/><stop offset="1" stop-color="#1657B8"/></linearGradient>` +
  `<clipPath id="${id}-clip"><path d="${lettersD}" fill-rule="evenodd"/></clipPath>` +
  `</defs>`;

const whiteDefs = (id) =>
  `<defs>` +
  `<linearGradient id="${id}-q" x1="0.15" y1="0" x2="0.85" y2="1">` +
  `<stop offset="0" stop-color="#8FE8FF"/><stop offset="0.55" stop-color="#2BB3E6"/><stop offset="1" stop-color="#1C8AD6"/></linearGradient>` +
  `</defs>`;

const wrapSvg = (viewBox, body, label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${label ? ` role="img" aria-label="${label}"` : ''}>${body}</svg>\n`;

const files = {
  // 1. Logo completo oficial a color (etiqueta del bidón 3D/SVG, documentos, redes).
  'src/assets/brand/aqualife-logo.svg': wrapSvg(
    vb(lockBox, 12),
    colorDefs('al') +
      `<path d="${granerosD}" fill="#0E3B72" fill-rule="evenodd"/>` +
      `<path d="${lettersD}" fill="url(#al-ink)" fill-rule="evenodd"/>` +
      `<path d="${waveOverlayD}" fill="url(#al-sheen)" clip-path="url(#al-clip)"/>` +
      `<path d="${qD}" fill="url(#al-q)" fill-rule="evenodd"/>` +
      `<path d="${plantaD}" fill="#0E3B72" fill-rule="evenodd"/>`,
    'AquaLife, planta purificadora, Graneros',
  ),

  // 2. Logo completo oficial en blanco + Q cian degradada (Footer y fondos oscuros).
  'src/assets/brand/aqualife-logo-blanco.svg': wrapSvg(
    vb(lockBox, 12),
    whiteDefs('alb') +
      `<path d="${granerosD}" fill="#FFFFFF" fill-opacity="0.92" fill-rule="evenodd"/>` +
      `<path d="${lettersD}" fill="#FFFFFF" fill-rule="evenodd"/>` +
      `<path d="${qD}" fill="url(#alb-q)" fill-rule="evenodd"/>` +
      `<path d="${plantaD}" fill="#FFFFFF" fill-opacity="0.9" fill-rule="evenodd"/>`,
    'AquaLife, planta purificadora, Graneros',
  ),

  // 3. Solo wordmark oficial AQUA / LIFE a color.
  'src/assets/brand/aqualife-wordmark.svg': wrapSvg(
    vb(wordBox, 8),
    colorDefs('aw') +
      `<path d="${lettersD}" fill="url(#aw-ink)" fill-rule="evenodd"/>` +
      `<path d="${waveOverlayD}" fill="url(#aw-sheen)" clip-path="url(#aw-clip)"/>` +
      `<path d="${qD}" fill="url(#aw-q)" fill-rule="evenodd"/>`,
    'AquaLife',
  ),

  // 4. Isotipo oficial: la Q con ola sola.
  'src/assets/brand/aqualife-isotipo.svg': wrapSvg(
    vb(qBox, 12),
    `<defs><linearGradient id="ai-q" x1="0.15" y1="0" x2="0.85" y2="1">` +
      `<stop offset="0" stop-color="#5FD0F9"/><stop offset="0.5" stop-color="#1E9AE6"/><stop offset="1" stop-color="#1657B8"/></linearGradient></defs>` +
      `<path d="${qD}" fill="url(#ai-q)" fill-rule="evenodd"/>`,
    'AquaLife',
  ),

  // 5. Ícono para astro-icon (Header y transiciones): sin IDs url(#...) para evitar colisiones
  //    cuando astro-icon reutiliza símbolos en popovers ocultos o View Transitions.
  'src/icons/aqualife.svg': wrapSvg(
    vb(wordBox, 6),
    `<path d="${lettersD}" fill="currentColor" fill-rule="evenodd"/>` +
      `<path d="${qD}" fill="#2BB3E6" fill-rule="evenodd"/>`,
    null,
  ),

  // 5b. Isotipo Q para astro-icon (Preloader y cortina de transición): sin IDs url(#...).
  'src/icons/aqualife-mark.svg': wrapSvg(
    vb(qBox, 10),
    `<path d="${qD}" fill="currentColor" fill-rule="evenodd"/>`,
    null,
  ),
};

// 6. Favicon (32 × 32): isotipo Q oficial centrado sobre fondo marino oscuro #061D2F.
const qDim = Math.max(qBox.w, qBox.h);
const favScale = 23 / qDim;
const favTx = 16 - qBox.cx * favScale;
const favTy = 16 - qBox.cy * favScale;
files['public/favicon.svg'] =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
  `<defs><linearGradient id="fq" x1="0.15" y1="0" x2="0.85" y2="1">` +
  `<stop offset="0" stop-color="#7EE2FF"/><stop offset="0.55" stop-color="#2BB3E6"/><stop offset="1" stop-color="#197AD4"/></linearGradient></defs>` +
  `<rect width="32" height="32" rx="7" fill="#061D2F"/>` +
  `<g transform="translate(${r(favTx)} ${r(favTy)}) scale(${Math.round(favScale * 10000) / 10000})">` +
  `<path d="${qD}" fill="url(#fq)" fill-rule="evenodd"/></g></svg>\n`;

await mkdir(new URL('src/assets/brand/', root), { recursive: true });
for (const [path, content] of Object.entries(files)) {
  await writeFile(new URL(path, root), content);
  console.log(`logo: ${path} (${(content.length / 1024).toFixed(1)} KB)`);
}
