/**
 * «Cámara» del diagrama de purificación en móvil: encuadra una etapa del SVG.
 *
 * Recibe el rectángulo de la etapa (en unidades del viewBox) y devuelve un viewBox con la
 * proporción pedida (ancho / alto), centrado en la etapa y con margen. Si el encuadre cabe
 * dentro de `bounds` se desplaza para no mostrar zonas vacías fuera del dibujo.
 */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function chamberViewBox(rect: Rect, aspect: number, pad = 12, bounds?: Rect): Rect {
  if (!(aspect > 0)) throw new Error('aspect debe ser mayor que 0');

  let width = rect.width + pad * 2;
  let height = rect.height + pad * 2;
  if (width / height > aspect) height = width / aspect;
  else width = height * aspect;

  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  let x = cx - width / 2;
  let y = cy - height / 2;

  if (bounds) {
    if (width <= bounds.width) x = Math.min(Math.max(x, bounds.x), bounds.x + bounds.width - width);
    if (height <= bounds.height) y = Math.min(Math.max(y, bounds.y), bounds.y + bounds.height - height);
  }

  const round = (v: number) => Math.round(v * 100) / 100;
  return { x: round(x), y: round(y), width: round(width), height: round(height) };
}

/** Formato del atributo `viewBox`. */
export const toViewBox = (r: Rect): string => `${r.x} ${r.y} ${r.width} ${r.height}`;
