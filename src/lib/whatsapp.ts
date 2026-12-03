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


export interface CompanyInquiryInput {
  company: string;
  sector?: string;
  commune?: string;
  /** Rango de bidones de 20 L al mes, p. ej. «10 a 30». */
  volume?: string;
  contact?: string;
  comment?: string;
}

/** Saludo que se envía si el formulario de empresas no alcanza a armar el mensaje (sin JS). */
export const companyDefaultMessage = `Hola ${business.name}, quiero cotizar un convenio para mi empresa.`;

/**
 * Solicitud de convenio para empresas (/empresas/):
 *   Hola AquaLife, quiero cotizar un convenio para mi empresa:
 *   Empresa: Ferretería Los Andes
 *   Rubro: Comercio
 *   Comuna: Graneros
 *   Consumo estimado: 10 a 30 bidones de 20 L al mes
 *   Contacto: María Pérez
 *   Comentario: …
 * Los campos vacíos se omiten y los espacios repetidos o saltos de línea se compactan.
 */
export const companyInquiryMessage = ({ company, sector, commune, volume, contact, comment }: CompanyInquiryInput): string => {
  const lines = [`Hola ${business.name}, quiero cotizar un convenio para mi empresa:`];
  const add = (label: string, value?: string): void => {
    const clean = value?.replace(/\s+/g, ' ').trim();
    if (clean) lines.push(`${label}: ${clean}`);
  };
  add('Empresa', company);
  add('Rubro', sector);
  add('Comuna', commune);
  add('Consumo estimado', volume?.trim() ? `${volume.trim()} bidones de 20 L al mes` : undefined);
  add('Contacto', contact);
  add('Comentario', comment);
  return lines.join('\n');
};

/** Consulta por un producto sin precio fijo (p. ej. el dispensador). */
export const productInquiryWaLink = (product: Pick<Product, 'name'>): string =>
  waLink(`Hola ${business.name}, quiero consultar por el ${product.name.toLowerCase()}.`);

/** Consulta de cobertura: la frase queda abierta para que el cliente escriba su comuna. */
export const otherCommuneWaLink = (): string => waLink(`Hola ${business.name}, ¿reparten en mi comuna? Estoy en `);
