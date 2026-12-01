import { describe, expect, it } from 'vitest';
import { chamberViewBox, toViewBox } from './diagram-camera';

const DIAGRAM = { x: 0, y: 0, width: 960, height: 365 };
const STAGE_01 = { x: 76, y: 56, width: 174, height: 248 };

describe('chamberViewBox', () => {
  it('respeta la proporción pedida', () => {
    for (const aspect of [0.5, 0.88, 1, 1.6]) {
      const vb = chamberViewBox(STAGE_01, aspect, 14);
      expect(vb.width / vb.height).toBeCloseTo(aspect, 2);
    }
  });

  it('contiene la etapa completa con su margen', () => {
    const vb = chamberViewBox(STAGE_01, 0.88, 14);
    expect(vb.x).toBeLessThanOrEqual(STAGE_01.x - 14);
    expect(vb.y).toBeLessThanOrEqual(STAGE_01.y - 14);
    expect(vb.x + vb.width).toBeGreaterThanOrEqual(STAGE_01.x + STAGE_01.width + 14);
    expect(vb.y + vb.height).toBeGreaterThanOrEqual(STAGE_01.y + STAGE_01.height + 14);
  });

  it('queda centrado en la etapa cuando no hay límites', () => {
    const vb = chamberViewBox(STAGE_01, 0.88, 14);
    expect(vb.x + vb.width / 2).toBeCloseTo(STAGE_01.x + STAGE_01.width / 2, 1);
    expect(vb.y + vb.height / 2).toBeCloseTo(STAGE_01.y + STAGE_01.height / 2, 1);
  });

  it('se desplaza para no salirse del dibujo por la izquierda ni por la derecha', () => {
    const first = chamberViewBox({ x: 4, y: 56, width: 174, height: 248 }, 0.88, 14, DIAGRAM);
    expect(first.x).toBe(0);
    const last = chamberViewBox({ x: 780, y: 56, width: 178, height: 248 }, 0.88, 14, DIAGRAM);
    expect(last.x + last.width).toBeCloseTo(960, 1);
  });

  it('no fuerza el límite en el eje donde el encuadre es más grande que el dibujo', () => {
    const tall = chamberViewBox(STAGE_01, 0.3, 14, DIAGRAM);
    expect(tall.height).toBeGreaterThan(DIAGRAM.height);
    expect(tall.y + tall.height / 2).toBeCloseTo(STAGE_01.y + STAGE_01.height / 2, 1);
  });

  it('rechaza una proporción inválida', () => {
    expect(() => chamberViewBox(STAGE_01, 0)).toThrow();
  });

  it('formatea el atributo viewBox', () => {
    expect(toViewBox({ x: 1.5, y: 2, width: 300, height: 340.25 })).toBe('1.5 2 300 340.25');
  });
});
