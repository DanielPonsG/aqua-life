/**
 * Perfil del bidón retornable de 20 L para el modelo 3D del Hero (sólido de revolución).
 *
 * Unidades de escena: radio del cuerpo ≈ 1 (≈ 13,5 cm en el bidón real de 27 × 49 cm).
 * El perfil va de abajo (y = 0) hacia arriba y describe el contorno exterior; el agua usa el mismo
 * perfil angostado por el grosor de la pared. Con él se calcula a qué altura llega el agua para
 * cada fracción de volumen, así el medidor «X,X L» del Hero coincide con lo que se ve.
 *
 * Sin dependencias del DOM ni de three.js: se prueba en `bottle-profile.test.ts`.
 */

export interface ProfilePoint {
  /** Radio. */
  r: number;
  /** Altura. */
  y: number;
}

/** Radio del cuerpo. */
export const BODY_RADIUS = 1.05;
/** Altura total hasta el borde del cuello. */
export const BOTTLE_HEIGHT = 3.6;
/** Radio exterior del cuello. */
export const NECK_RADIUS = 0.25;
/** Grosor de la pared (el agua se dibuja por dentro). */
export const WALL = 0.045;
/** Altura del agua con el bidón lleno (20 L): la base del cuello. */
export const FULL_LEVEL = 3.12;
/** Altura del centro de la etiqueta y su alto. */
export const LABEL_CENTER = 1.42;
export const LABEL_HEIGHT = 1.1;

/** Hendiduras del cuerpo (costillas) con su altura y profundidad. */
const RIBS = [
  { y: 0.62, depth: 0.04 },
  { y: 2.3, depth: 0.04 },
  { y: 2.42, depth: 0.03 },
];
const RIB_HALF_WIDTH = 0.07;

const SHOULDER_START = 2.62;
const SHOULDER_END = 3.18;
const BASE_ROUND = 0.16;

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Radio exterior a una altura dada (0 ≤ y ≤ BOTTLE_HEIGHT). */
export function outerRadius(y: number): number {
  if (y <= 0) return BODY_RADIUS - BASE_ROUND;
  if (y < BASE_ROUND) {
    // Canto inferior redondeado (cuarto de círculo).
    const dy = BASE_ROUND - y;
    return BODY_RADIUS - BASE_ROUND + Math.sqrt(Math.max(0, BASE_ROUND ** 2 - dy ** 2));
  }
  if (y <= SHOULDER_START) {
    let r = BODY_RADIUS;
    for (const rib of RIBS) {
      const d = Math.abs(y - rib.y);
      if (d < RIB_HALF_WIDTH) r -= rib.depth * (1 - smooth(d / RIB_HALF_WIDTH));
    }
    return r;
  }
  if (y <= SHOULDER_END) {
    // Hombro: curva suave del cuerpo al cuello.
    const t = (y - SHOULDER_START) / (SHOULDER_END - SHOULDER_START);
    const eased = 1 - Math.cos((t * Math.PI) / 2);
    return BODY_RADIUS - (BODY_RADIUS - NECK_RADIUS) * eased;
  }
  // Cuello con un anillo (collarín) a media altura.
  const collar = Math.abs(y - 3.34) < 0.05 ? 0.07 : 0;
  return NECK_RADIUS + collar;
}

/** Radio interior (agua) a una altura dada. */
export function innerRadius(y: number): number {
  return Math.max(0, outerRadius(y) - WALL);
}

/** Puntos del perfil exterior, de abajo arriba (para `LatheGeometry`). */
export function bottleProfile(steps = 120): ProfilePoint[] {
  const points: ProfilePoint[] = [{ r: 0, y: 0 }];
  for (let i = 0; i <= steps; i += 1) {
    const y = (i / steps) * BOTTLE_HEIGHT;
    points.push({ r: outerRadius(y), y });
  }
  // Borde del cuello hacia adentro.
  points.push({ r: NECK_RADIUS - WALL, y: BOTTLE_HEIGHT });
  return points;
}

/** Puntos del perfil del agua hasta `top` (por defecto, lleno). */
export function waterProfile(top = FULL_LEVEL + 0.25, steps = 110): ProfilePoint[] {
  const bottom = WALL;
  const points: ProfilePoint[] = [{ r: 0, y: bottom }];
  for (let i = 0; i <= steps; i += 1) {
    const y = bottom + (i / steps) * (top - bottom);
    points.push({ r: innerRadius(y), y });
  }
  points.push({ r: 0, y: top });
  return points;
}

/** Volumen de agua (unidades³) desde el fondo interior hasta la altura `level`. */
export function volumeAt(level: number, steps = 400): number {
  const bottom = WALL;
  if (level <= bottom) return 0;
  const h = (level - bottom) / steps;
  let sum = 0;
  for (let i = 0; i < steps; i += 1) {
    const y = bottom + (i + 0.5) * h;
    sum += Math.PI * innerRadius(y) ** 2 * h;
  }
  return sum;
}

const FULL_VOLUME = volumeAt(FULL_LEVEL);

/** Fracción del bidón lleno (0–1) para una altura de agua. */
export function fractionAtLevel(level: number): number {
  return Math.min(1, Math.max(0, volumeAt(level) / FULL_VOLUME));
}

/** Altura del agua para una fracción de llenado (0 = vacío, 1 = 20 L). Búsqueda binaria. */
export function levelForFraction(fraction: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  let lo = WALL;
  let hi = FULL_LEVEL;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (fractionAtLevel(mid) < f) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Tabla precalculada fracción → altura (para usarla en cada frame sin integrar).
 * `sample(f)` interpola linealmente entre los puntos.
 */
export function levelTable(samples = 64): (fraction: number) => number {
  const table = Array.from({ length: samples + 1 }, (_, i) => levelForFraction(i / samples));
  return (fraction: number) => {
    const f = Math.min(1, Math.max(0, fraction)) * samples;
    const i = Math.min(samples - 1, Math.floor(f));
    return table[i] + (table[i + 1] - table[i]) * (f - i);
  };
}
