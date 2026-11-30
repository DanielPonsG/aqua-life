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

const CHILE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Santiago',
  weekday: 'short',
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

export function getCutoffStatus(now: Date = new Date(), cutoffTime = '13:00'): CutoffStatus {
  const parts = CHILE_FORMATTER.formatToParts(now);
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number.parseInt(parts.find((p) => p.type === 'hour')?.value ?? '10', 10);
  const minute = Number.parseInt(parts.find((p) => p.type === 'minute')?.value ?? '0', 10);

  const currentMins = (hour === 24 ? 0 : hour) * 60 + minute;
  const cutoffMins = parseMinutes(cutoffTime);

  if (weekday === 'Sun') {
    return {
      state: 'closed',
      label: 'Planta cerrada hoy · Pedidos salen el próximo día hábil',
    };
  }

  if (currentMins < cutoffMins) {
    const remaining = cutoffMins - currentMins;
    return {
      state: 'same-day',
      label: `Pide dentro de ${formatRemaining(remaining)} (corte ${cutoffTime}) y normalmente llega hoy`,
    };
  }

  if (weekday === 'Sat') {
    return {
      state: 'next-day',
      label: `Corte del sábado (${cutoffTime}) pasado · Próximo reparto: lunes hábil`,
    };
  }

  return {
    state: 'next-day',
    label: `Corte de hoy (${cutoffTime}) pasado · Próximo reparto: día hábil siguiente`,
  };
}
