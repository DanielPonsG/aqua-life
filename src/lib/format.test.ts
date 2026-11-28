import { describe, expect, it } from 'vitest';
import { capitalize, formatCLP, joinList } from './format';

describe('formatCLP', () => {
  it('agrega el signo $ y separa miles con punto', () => {
    expect(formatCLP(2500)).toBe('$2.500');
    expect(formatCLP(7990)).toBe('$7.990');
    expect(formatCLP(1234567)).toBe('$1.234.567');
  });

  it('no agrega separador bajo mil', () => {
    expect(formatCLP(990)).toBe('$990');
    expect(formatCLP(0)).toBe('$0');
  });

  it('muestra "A consultar" cuando no hay precio', () => {
    expect(formatCLP(null)).toBe('A consultar');
  });
});

describe('joinList', () => {
  it('une con comas y la "y" final', () => {
    expect(joinList(['efectivo', 'transferencia', 'tarjeta'])).toBe('efectivo, transferencia y tarjeta');
  });

  it('une dos elementos solo con "y"', () => {
    expect(joinList(['efectivo', 'tarjeta'])).toBe('efectivo y tarjeta');
  });

  it('devuelve el único elemento o vacío', () => {
    expect(joinList(['efectivo'])).toBe('efectivo');
    expect(joinList([])).toBe('');
  });
});

describe('capitalize', () => {
  it('pone en mayúscula solo la primera letra', () => {
    expect(capitalize('efectivo y tarjeta')).toBe('Efectivo y tarjeta');
    expect(capitalize('ñuñoa')).toBe('Ñuñoa');
  });

  it('acepta un texto vacío', () => {
    expect(capitalize('')).toBe('');
  });
});
