/**
 * Enlaces de WhatsApp con el mensaje ya escrito.
 * Sin dependencias del DOM: se usa en componentes (build) y en scripts del navegador.
 */
import { business } from '@/data/business';
import type { Product } from '@/data/types';
import { formatCLP } from './format';

const digits = (value: string): string => value.replace(/\D/g, '');

/** URL base del chat (sin texto). */
export const waBase = `https://wa.me/${digits(business.whatsapp)}`;

/** Enlace con mensaje prellenado. */
export const waLink = (message: string = business.defaultMessage): string =>
  `${waBase}?text=${encodeURIComponent(message)}`;

export interface OrderInput {
  product: Pick<Product, 'name' | 'volume' | 'price'>;
  quantity?: number;
  commune?: string;
  address?: string;
}

/**
 * Mensaje de pedido:
 *   Hola AquaLife, quiero pedir:
 *   • 2 × Recarga de bidón (20 L)
 *   Comuna: Graneros
 *   Dirección: …
 *   Total referencial: $5.000
 */
export const orderMessage = ({ product, quantity = 1, commune, address }: OrderInput): string => {
  const lines = [`Hola ${business.name}, quiero pedir:`];
  lines.push(`• ${quantity} × ${product.name}${product.volume ? ` (${product.volume})` : ''}`);
  if (commune) lines.push(`Comuna: ${commune}`);
  if (address?.trim()) lines.push(`Dirección: ${address.trim()}`);
  lines.push(
    product.price === null ? 'Precio: a consultar' : `Total referencial: ${formatCLP(product.price * quantity)}`,
  );
  return lines.join('\n');
};

/** Enlace de pedido rápido para un producto (1 unidad). */
export const productWaLink = (product: Product): string => waLink(orderMessage({ product }));

/** Enlace rápido para pedir reparto indicando la comuna seleccionada. */
export const communeWaLink = (commune: string): string =>
  waLink(`Hola ${business.name}, quiero pedir agua purificada con reparto en ${commune}.`);
