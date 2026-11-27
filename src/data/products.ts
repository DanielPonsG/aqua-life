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
    photo: { src: bidonesFila, alt: 'Bidones azules de 20 litros llenos de agua, en filas sobre la vereda' },
    featured: true,
  },
  {
    id: 'bidon-20',
    name: 'Bidón nuevo con agua',
    shortLabel: 'Bidón nuevo 20 L',
    volume: '20 L',
    description: 'Retornable, lleno y sellado. Para empezar o sumar uno más.',
    price: 7990,
    photo: { src: bidon20, alt: 'Bidón azul de 20 litros apoyado junto a una pared con luz de tarde' },
    featured: true,
  },
  {
    id: 'bidon-6',
    name: 'Bidón con manilla',
    shortLabel: 'Bidón 6 L',
    volume: '6 L',
    description: 'Liviano, para el auto o una oficina pequeña.',
    price: 1990,
    photo: { src: bidon6, alt: 'Bidones transparentes de agua con manilla y tapa naranja, vistos de cerca' },
    featured: true,
  },
  {
    id: 'pack-500',
    name: 'Pack de botellas',
    shortLabel: 'Pack 12 × 500 ml',
    volume: '12 × 500 ml',
    description: 'Para reuniones, colaciones o la mochila.',
    price: 5490,
    photo: { src: packBotellas, alt: 'Filas de botellas de agua con tapas blancas vistas desde arriba' },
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
