const clp = new Intl.NumberFormat('es-CL');

/** 2500 → "$2.500" · null → "A consultar" */
export const formatCLP = (value: number | null): string => (value === null ? 'A consultar' : `$${clp.format(value)}`);

/** ["a", "b", "c"] → "a, b y c" */
export const joinList = (items: string[]): string =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;

/** Primera letra en mayúscula (para listas que empiezan una frase). */
export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
