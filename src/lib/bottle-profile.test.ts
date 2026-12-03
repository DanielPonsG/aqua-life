import { describe, expect, it } from 'vitest';
import {
  BODY_RADIUS,
  BOTTLE_HEIGHT,
  FULL_LEVEL,
  NECK_RADIUS,
  bottleProfile,
  fractionAtLevel,
  innerRadius,
  levelForFraction,
  levelTable,
  outerRadius,
  waterProfile,
} from './bottle-profile';

describe('perfil del bidón', () => {
  it('va de abajo arriba sin retroceder y cierra en el cuello', () => {
    const points = bottleProfile();
    for (let i = 1; i < points.length; i += 1) {
      expect(points[i].y).toBeGreaterThanOrEqual(points[i - 1].y);
    }
    expect(points.at(-1)?.y).toBe(BOTTLE_HEIGHT);
    expect(outerRadius(BOTTLE_HEIGHT)).toBeCloseTo(NECK_RADIUS, 5);
  });

  it('el cuerpo mide el radio nominal fuera de las costillas y se angosta en el hombro', () => {
    expect(outerRadius(1.4)).toBeCloseTo(BODY_RADIUS, 5);
    expect(outerRadius(0.62)).toBeLessThan(BODY_RADIUS);
    expect(outerRadius(2.9)).toBeLessThan(BODY_RADIUS);
    expect(outerRadius(2.9)).toBeGreaterThan(NECK_RADIUS);
  });

  it('el agua queda siempre por dentro de la pared', () => {
    for (const p of waterProfile()) {
      expect(p.r).toBeLessThanOrEqual(outerRadius(p.y));
    }
    expect(innerRadius(1.4)).toBeLessThan(outerRadius(1.4));
  });
});

describe('nivel del agua según el volumen', () => {
  it('0 % está en el fondo y 100 % en la base del cuello', () => {
    expect(levelForFraction(0)).toBeLessThan(0.06);
    expect(levelForFraction(1)).toBeCloseTo(FULL_LEVEL, 2);
  });

  it('es la inversa de la fracción por altura', () => {
    for (const f of [0.1, 0.25, 0.5, 0.75, 0.95]) {
      expect(fractionAtLevel(levelForFraction(f))).toBeCloseTo(f, 3);
    }
  });

  it('la mitad del volumen llega antes de la mitad de la altura (el hombro se angosta)', () => {
    expect(levelForFraction(0.5)).toBeLessThan(FULL_LEVEL / 2);
  });

  it('la tabla precalculada coincide con el cálculo exacto', () => {
    const sample = levelTable();
    for (const f of [0, 0.09, 0.33, 0.5, 0.8, 1]) {
      expect(sample(f)).toBeCloseTo(levelForFraction(f), 2);
    }
    expect(sample(-1)).toBeCloseTo(levelForFraction(0), 5);
    expect(sample(2)).toBeCloseTo(levelForFraction(1), 5);
  });
});
