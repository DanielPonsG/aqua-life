import { describe, expect, it } from 'vitest';
import { LITERS_PER_PERSON_DAY, monthlyRefills, monthlyRefillsLabel } from './consumption';

describe('monthlyRefills', () => {
  it('redondea hacia arriba los bidones de 20 L de un mes (1,5 L diarios por persona)', () => {
    expect(LITERS_PER_PERSON_DAY).toBe(1.5);
    expect(monthlyRefills(1)).toBe(3);
    expect(monthlyRefills(2)).toBe(5);
    expect(monthlyRefills(4)).toBe(9);
  });
});

describe('monthlyRefillsLabel', () => {
  it('muestra el rango de recargas para un rango de personas', () => {
    expect(monthlyRefillsLabel(1, 2)).toBe('3–5 recargas / mes');
    expect(monthlyRefillsLabel(3, 4)).toBe('7–9 recargas / mes');
    expect(monthlyRefillsLabel(5, 6)).toBe('12–14 recargas / mes');
  });

  it('usa «+» cuando el rango no tiene tope', () => {
    expect(monthlyRefillsLabel(7)).toBe('16+ recargas / mes');
  });
});
