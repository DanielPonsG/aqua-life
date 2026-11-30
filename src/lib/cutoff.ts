/**
 * Cálculo horario de reparto para Chile (America/Santiago) sin dependencias externas.
 * Determina si un pedido entra normalmente el mismo día según la hora de corte (ej. 13:00).
 */

export interface CutoffStatus {
  /** Estado semántico del reparto en el instante consultado. */
  state: 'same-day' | 'next-day' | 'closed';
  /** Mensaje conciso para mostrar en badges o notas del Hero. */
  label: string;
}

export interface CutoffOptions {
  /** Días con reparto (0 = domingo … 6 = sábado). Por defecto, lunes a sábado. */
  openDays?: number[];
  /** Festivos en formato `YYYY-MM-DD` (fecha de Chile): la planta no reparte. */
  holidays?: string[];
}

const SCHEMA_DAY_INDEX: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const WEEKDAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Días hábiles a partir del horario (`business.hours[].schemaDays`). */
export function openDaysFromSchema(hours: Array<{ schemaDays: readonly string[] }>): number[] {
  const days = new Set<number>();
  hours.forEach((h) => h.schemaDays.forEach((d) => days.add(SCHEMA_DAY_INDEX[d])));
  return [...days].filter((d) => d !== undefined).sort((a, b) => a - b);
}

const CHILE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Santiago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function parseMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number.parseInt(hStr ?? '13', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  return (Number.isNaN(h) ? 13 : h) * 60 + (Number.isNaN(m) ? 0 : m);
}

function formatRemaining(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

/** Fecha civil de Chile (medianoche UTC del mismo día) para iterar días sin efectos de DST. */
const isoDate = (d: Date): string => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number): Date => new Date(d.getTime() + n * 86_400_000);

export function getCutoffStatus(
  now: Date = new Date(),
  cutoffTime = '13:00',
  { openDays = [1, 2, 3, 4, 5, 6], holidays = [] }: CutoffOptions = {},
): CutoffStatus {
  const parts = CHILE_FORMATTER.formatToParts(now);
  const part = (type: string, fallback: string) => parts.find((p) => p.type === type)?.value ?? fallback;
  const today = new Date(
    Date.UTC(Number(part('year', '2026')), Number(part('month', '1')) - 1, Number(part('day', '1'))),
  );
  const hour = Number.parseInt(part('hour', '10'), 10);
  const minute = Number.parseInt(part('minute', '0'), 10);

  const currentMins = (hour === 24 ? 0 : hour) * 60 + minute;
  const cutoffMins = parseMinutes(cutoffTime);

  const isOpen = (day: Date): boolean => openDays.includes(day.getUTCDay()) && !holidays.includes(isoDate(day));
  const nextOpenDay = (): Date => {
    let day = addDays(today, 1);
    for (let i = 0; i < 14 && !isOpen(day); i++) day = addDays(day, 1);
    return day;
  };

  if (!isOpen(today)) {
    const isHoliday = holidays.includes(isoDate(today));
    return {
      state: 'closed',
      label: `${isHoliday ? 'Festivo: planta' : 'Planta'} cerrada hoy · Pedidos salen el ${WEEKDAY_NAMES[nextOpenDay().getUTCDay()]}`,
    };
  }

  if (currentMins < cutoffMins) {
    const remaining = cutoffMins - currentMins;
    return {
      state: 'same-day',
      label: `Pide dentro de ${formatRemaining(remaining)} (corte ${cutoffTime}) y normalmente llega hoy`,
    };
  }

  const next = nextOpenDay();
  if (isoDate(next) === isoDate(addDays(today, 1))) {
    return {
      state: 'next-day',
      label: `Corte de hoy (${cutoffTime}) pasado · Próximo reparto: día hábil siguiente`,
    };
  }

  return {
    state: 'next-day',
    label: `Corte del ${WEEKDAY_NAMES[today.getUTCDay()]} (${cutoffTime}) pasado · Próximo reparto: ${WEEKDAY_NAMES[next.getUTCDay()]} hábil`,
  };
}
