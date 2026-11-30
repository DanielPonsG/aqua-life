/**
 * Lógica pura del formulario «Arma tu pedido» (sin DOM): límites de cantidad,
 * comuna escrita a mano, preselección por URL y enlaces al formulario.
 */
import { url } from './url';

export const MIN_QTY = 1;
export const MAX_QTY = 50;

/** Cantidad entera entre MIN_QTY y MAX_QTY; lo que no es número vale MIN_QTY. */
export const clampQuantity = (raw: string | number): number => {
  const n = typeof raw === 'number' ? Math.trunc(raw) : Number.parseInt(raw, 10);
  return Number.isNaN(n) ? MIN_QTY : Math.min(MAX_QTY, Math.max(MIN_QTY, n));
};

/**
 * Comuna que va en el mensaje. Con «Otra comuna» se usa lo que escribió el cliente,
 * marcado para que la planta confirme la cobertura; sin dato, no se inventa nada.
 */
export const resolveCommune = (selected: string, otherText: string, otherValue: string): string | undefined => {
  if (!selected) return undefined;
  if (selected !== otherValue) return selected;
  const typed = otherText.trim();
  return typed ? `${typed} (consultar cobertura)` : undefined;
};

export interface OrderPrefill {
  productId?: string;
  quantity?: number;
  commune?: string;
}

/** Lee `?producto=&cantidad=&comuna=` y descarta cualquier valor que no exista en el formulario. */
export const parsePrefill = (
  search: string,
  allowed: { productIds: readonly string[]; communes: readonly string[] },
): OrderPrefill => {
  const params = new URLSearchParams(search);
  const prefill: OrderPrefill = {};

  const productId = params.get('producto');
  if (productId && allowed.productIds.includes(productId)) prefill.productId = productId;

  const quantity = Number.parseInt(params.get('cantidad') ?? '', 10);
  if (!Number.isNaN(quantity) && quantity >= MIN_QTY && quantity <= MAX_QTY) prefill.quantity = quantity;

  const commune = params.get('comuna');
  if (commune && allowed.communes.includes(commune)) prefill.commune = commune;

  return prefill;
};

/** Enlace al formulario de /productos/ con producto o comuna ya elegidos. */
export const orderFormHref = ({ productId, commune }: { productId?: string; commune?: string } = {}): string => {
  const params = new URLSearchParams();
  if (productId) params.set('producto', productId);
  if (commune) params.set('comuna', commune);
  const query = params.toString();
  return `${url('/productos/')}${query ? `?${query}` : ''}#pedido`;
};
