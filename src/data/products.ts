/* Catálogo. ⚠️ Precios de ejemplo (CLP): confirmar con AquaLife. price: null muestra "A consultar".
   Fotos: recortes de las fotos reales de AquaLife (`assets/images/originales/`). Si se mejoran con IA
   (ver `assets/images/PROMPTS-GEMINI.md`), se reemplazan con el mismo nombre de archivo. */
import type { Product } from './types';
import recarga20 from '@/assets/images/productos/recarga-20l.webp';
import bidon20 from '@/assets/images/productos/bidon-20l-real.webp';
import bidon10 from '@/assets/images/productos/bidon-10l-desechable.webp';
import ecoBox from '@/assets/images/productos/eco-agua-box-10l.webp';
import dispensadorMesa from '@/assets/images/productos/dispensador-mesa.webp';
import dispensadorElectrico from '@/assets/images/productos/dispensador-electrico.webp';

export const products: Product[] = [
  {
    id: 'recarga-20',
    name: 'Recarga de bidón',
    shortLabel: 'Recarga 20 L',
    volume: '20 L',
    description: 'Tu bidón lavado, sanitizado y lleno de agua purificada.',
    price: 2500,
    photo: { src: recarga20, alt: 'Bidones AquaLife de 20 litros llenos y sellados con tapa azul en la planta' },
    featured: true,
  },
  {
    id: 'bidon-20',
    name: 'Bidón nuevo con agua',
    shortLabel: 'Bidón nuevo 20 L',
    volume: '20 L',
    description: 'Retornable, lleno y sellado. Para empezar o sumar uno más.',
    price: 7990,
    photo: { src: bidon20, alt: 'Etiqueta AquaLife Graneros, planta purificadora, en un bidón de 20 litros' },
    featured: true,
  },
  {
    id: 'bidon-10',
    name: 'Bidón desechable con manilla',
    shortLabel: 'Bidón 10 L',
    volume: '10 L',
    description: 'Nuevo formato. Liviano y sin devolución de envase.',
    price: 2490,
    photo: { src: bidon10, alt: 'Bidones AquaLife de 10 litros con manilla y tapa azul en la bodega' },
    featured: true,
  },
  {
    id: 'eco-box-10',
    name: 'Eco Agua Box',
    shortLabel: 'Eco Agua Box 10 L',
    volume: '10 L',
    description: 'Caja con llave dosificadora, para la mesa o un paseo.',
    price: 3490,
    photo: { src: ecoBox, alt: 'Caja Eco Agua Box de 10 litros con llave para servir' },
    featured: true,
  },
  {
    id: 'dispensador-mesa',
    name: 'Dispensador de mesa',
    shortLabel: 'Dispensador de mesa',
    volume: 'Con llave',
    description: 'Base con llave para bidones de 20 L.',
    price: null,
    photo: { src: dispensadorMesa, alt: 'Bidón AquaLife de 20 litros sobre un dispensador blanco de mesa con llave' },
    featured: false,
  },
  {
    id: 'dispensador-electrico',
    name: 'Dispensador eléctrico',
    shortLabel: 'Dispensador eléctrico',
    volume: 'Recargable',
    description: 'Bomba con botón que va sobre el bidón.',
    price: null,
    photo: { src: dispensadorElectrico, alt: 'Bomba eléctrica recargable instalada sobre un bidón de 20 litros' },
    featured: false,
  },
];

export const getProduct = (id: string): Product | undefined => products.find((p) => p.id === id);

/** Producto de recarga de 20 L: lo citan el Hero, la franja de datos y el estimador de consumo. */
export const RECHARGE_PRODUCT_ID = 'recarga-20';
