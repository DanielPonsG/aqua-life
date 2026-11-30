/* Catálogo. ⚠️ Precios de ejemplo (CLP). price: null muestra "A consultar". */
import type { Product } from './types';
import bidonesFila from '@/assets/images/productos/bidones-fila.webp';
import bidon20 from '@/assets/images/productos/producto-bidon-20l.webp';
import bidon6 from '@/assets/images/productos/producto-botella.webp';
import packBotellas from '@/assets/images/productos/pack-botellas.webp';

export const products: Product[] = [
  {
    id: 'recarga-20',
    name: 'Recarga de bidón',
    shortLabel: 'Recarga 20 L',
    volume: '20 L',
    description: 'Tu bidón lavado, sanitizado y lleno de agua purificada.',
    price: 2500,
    photo: { src: bidonesFila, alt: 'Dos bidones cristalinos de 20 litros recién higienizados y sellados con tapa azul' },
    featured: true,
  },
  {
    id: 'bidon-20',
    name: 'Bidón nuevo con agua',
    shortLabel: 'Bidón nuevo 20 L',
    volume: '20 L',
    description: 'Retornable, lleno y sellado. Para empezar o sumar uno más.',
    price: 7990,
    photo: { src: bidon20, alt: 'Bidón retornable nuevo de 20 litros lleno de agua purificada con sello celeste' },
    featured: true,
  },
  {
    id: 'bidon-6',
    name: 'Bidón con manilla',
    shortLabel: 'Bidón 6 L',
    volume: '6 L',
    description: 'Liviano, para el auto o una oficina pequeña.',
    price: 1990,
    photo: { src: bidon6, alt: 'Bidones transparentes de 6 litros con manilla ergonómica y tapa azul' },
    featured: true,
  },
  {
    id: 'pack-500',
    name: 'Pack de botellas',
    shortLabel: 'Pack 12 × 500 ml',
    volume: '12 × 500 ml',
    description: 'Para reuniones, colaciones o la mochila.',
    price: 5490,
    photo: { src: packBotellas, alt: 'Pack ordenado de 12 botellas transparentes de 500 ml con tapas azules' },
    featured: true,
  },
  {
    id: 'dispensador',
    name: 'Dispensador de piso',
    shortLabel: 'Dispensador',
    volume: 'Frío o natural',
    description: 'Para bidones de 20 L. Consulta por arriendo o venta.',
    price: null,
    featured: false,
  },
];

export const getProduct = (id: string): Product | undefined => products.find((p) => p.id === id);

/** Producto de recarga de 20 L: lo citan el Hero, la franja de datos y el estimador de consumo. */
export const RECHARGE_PRODUCT_ID = 'recarga-20';
