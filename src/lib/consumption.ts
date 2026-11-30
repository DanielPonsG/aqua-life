/**
 * Estimador de consumo de agua para el formulario de /productos/.
 * Supuesto referencial: 1,5 L de agua para beber al día por persona, en bidones de 20 L.
 */
export const LITERS_PER_PERSON_DAY = 1.5;
export const BIDON_LITERS = 20;
const DAYS_PER_MONTH = 30;

/** Bidones de 20 L al mes para `people` personas (redondeado hacia arriba). */
export const monthlyRefills = (people: number, litersPerDay = LITERS_PER_PERSON_DAY): number =>
  Math.ceil((people * litersPerDay * DAYS_PER_MONTH) / BIDON_LITERS);

/** «3–5 recargas / mes» para 1–2 personas; sin `maxPeople`, «16+ recargas / mes». */
export const monthlyRefillsLabel = (minPeople: number, maxPeople?: number): string =>
  maxPeople === undefined
    ? `${monthlyRefills(minPeople)}+ recargas / mes`
    : `${monthlyRefills(minPeople)}–${monthlyRefills(maxPeople)} recargas / mes`;
