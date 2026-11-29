/**
 * Los datos del negocio se leen de src/data/business.ts (no se fijan aquí),
 * así los tests siguen pasando al reemplazar los datos de ejemplo por los reales.
 */
import { describe, expect, it } from 'vitest';
import { business } from '@/data/business';
import { products } from '@/data/products';
import { communeWaLink, orderMessage, productWaLink, waBase, waLink } from './whatsapp';

const recarga = { name: 'Recarga de bidón', volume: '20 L', price: 2500 };
const dispensador = { name: 'Dispensador de piso', volume: 'Frío o natural', price: null };

/** Mensaje que lee WhatsApp al abrir el enlace. */
const textOf = (link: string): string | null => new URL(link).searchParams.get('text');

describe('waBase', () => {
  it('apunta a wa.me con solo los dígitos del número', () => {
    expect(waBase).toBe(`https://wa.me/${business.whatsapp.replace(/\D/g, '')}`);
    expect(waBase).toMatch(/^https:\/\/wa\.me\/\d+$/);
  });
});

describe('waLink', () => {
  it('usa el mensaje por defecto del negocio', () => {
    expect(textOf(waLink())).toBe(business.defaultMessage);
  });

  it('codifica tildes, ñ, saltos de línea, × y •', () => {
    const message = 'Hola, quiero pedir:\n• 2 × Recarga\nComuna: Doñihue\nDirección: Pasaje #12 & Co.';
    const link = waLink(message);

    expect(link.startsWith(`${waBase}?text=`)).toBe(true);
    expect(link).not.toMatch(/[\s\n×•ñÑáéíóú#&]/);
    expect(textOf(link)).toBe(message);
  });
});

describe('orderMessage', () => {
  it('arma el pedido completo con total por cantidad', () => {
    expect(orderMessage({ product: recarga, quantity: 2, commune: 'Graneros', address: 'Av. Compañía 1234' })).toBe(
      [
        `Hola ${business.name}, quiero pedir:`,
        '• 2 × Recarga de bidón (20 L)',
        'Comuna: Graneros',
        'Dirección: Av. Compañía 1234',
        'Total referencial: $5.000',
      ].join('\n'),
    );
  });

  it('usa 1 unidad por defecto y omite comuna y dirección', () => {
    expect(orderMessage({ product: recarga })).toBe(
      [`Hola ${business.name}, quiero pedir:`, '• 1 × Recarga de bidón (20 L)', 'Total referencial: $2.500'].join(
        '\n',
      ),
    );
  });

  it('recorta la dirección y la omite si viene en blanco', () => {
    expect(orderMessage({ product: recarga, address: '  Av. Siempre Viva 742  ' })).toContain(
      '\nDirección: Av. Siempre Viva 742\n',
    );
    expect(orderMessage({ product: recarga, address: '   ' })).not.toContain('Dirección');
  });

  it('dice "a consultar" para productos sin precio', () => {
    const message = orderMessage({ product: dispensador, quantity: 3 });

    expect(message).toContain('• 3 × Dispensador de piso (Frío o natural)');
    expect(message.endsWith('\nPrecio: a consultar')).toBe(true);
    expect(message).not.toContain('Total referencial');
  });

  it('omite el paréntesis si el producto no tiene volumen', () => {
    expect(orderMessage({ product: { ...recarga, volume: '' } })).toContain('• 1 × Recarga de bidón\n');
  });
});

describe('productWaLink', () => {
  it.each(products.map((p) => [p.id, p] as const))('%s abre WhatsApp con su pedido de 1 unidad', (_id, product) => {
    const link = productWaLink(product);

    expect(link.startsWith(`${waBase}?text=`)).toBe(true);
    expect(textOf(link)).toBe(orderMessage({ product, quantity: 1 }));
  });
});

describe('communeWaLink', () => {
  it('abre WhatsApp con la comuna prellenada', () => {
    const link = communeWaLink('Graneros');

    expect(link.startsWith(`${waBase}?text=`)).toBe(true);
    expect(textOf(link)).toBe(`Hola ${business.name}, quiero pedir agua purificada con reparto en Graneros.`);
  });
});
