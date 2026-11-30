import { describe, expect, it } from 'vitest';
import { url } from './url';
import { MAX_QTY, MIN_QTY, clampQuantity, orderFormHref, parsePrefill, resolveCommune } from './order';

describe('clampQuantity', () => {
  it('deja pasar cantidades válidas', () => {
    expect(clampQuantity('3')).toBe(3);
    expect(clampQuantity(12)).toBe(12);
  });

  it('ajusta a los límites del pedido', () => {
    expect(clampQuantity('999')).toBe(MAX_QTY);
    expect(clampQuantity('0')).toBe(MIN_QTY);
    expect(clampQuantity('-4')).toBe(MIN_QTY);
  });

  it('trunca decimales y usa el mínimo si no es un número', () => {
    expect(clampQuantity('2.5')).toBe(2);
    expect(clampQuantity('')).toBe(MIN_QTY);
    expect(clampQuantity('abc')).toBe(MIN_QTY);
  });
});

describe('resolveCommune', () => {
  it('devuelve la comuna elegida', () => {
    expect(resolveCommune('Rancagua', '', 'Otra comuna')).toBe('Rancagua');
  });

  it('usa el texto escrito cuando se elige «Otra comuna»', () => {
    expect(resolveCommune('Otra comuna', '  San Francisco de Mostazal ', 'Otra comuna')).toBe(
      'San Francisco de Mostazal (consultar cobertura)',
    );
  });

  it('no inventa comuna si falta el dato', () => {
    expect(resolveCommune('', '', 'Otra comuna')).toBeUndefined();
    expect(resolveCommune('Otra comuna', '   ', 'Otra comuna')).toBeUndefined();
  });
});

describe('parsePrefill', () => {
  const allowed = { productIds: ['recarga-20', 'bidon-20'], communes: ['Graneros', 'Machalí'] };

  it('lee producto, cantidad y comuna válidos', () => {
    expect(parsePrefill('?producto=bidon-20&cantidad=3&comuna=Machal%C3%AD', allowed)).toEqual({
      productId: 'bidon-20',
      quantity: 3,
      commune: 'Machalí',
    });
  });

  it('ignora valores desconocidos o fuera de rango', () => {
    expect(parsePrefill('?producto=agua-gratis&cantidad=500&comuna=Marte', allowed)).toEqual({});
    expect(parsePrefill('?cantidad=0', allowed)).toEqual({});
  });
});

describe('orderFormHref', () => {
  it('apunta al formulario de /productos/ con la preselección', () => {
    expect(orderFormHref({ productId: 'bidon-20' })).toBe(`${url('/productos/')}?producto=bidon-20#pedido`);
    expect(orderFormHref({ commune: 'Machalí' })).toBe(`${url('/productos/')}?comuna=Machal%C3%AD#pedido`);
    expect(orderFormHref()).toBe(`${url('/productos/')}#pedido`);
  });
});
