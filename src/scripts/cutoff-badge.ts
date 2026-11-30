/**
 * Actualiza en vivo los badges con [data-cutoff-live] usando horario de Chile (America/Santiago).
 * Si no hay JS, el HTML conserva el texto estático referencial sin perder información.
 *
 * - Días hábiles y festivos salen de `src/data/business.ts`.
 * - Se refresca al cambiar el minuto (no 60 s después de cargar) y al volver a la pestaña.
 */
import { business } from '@/data/business';
import { getCutoffStatus, openDaysFromSchema } from '@/lib/cutoff';

const openDays = openDaysFromSchema(business.hours);

export function initCutoffBadges(): () => void {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-cutoff-live]'));
  if (!nodes.length) return () => undefined;

  const updateAll = () => {
    const now = new Date();
    nodes.forEach((node) => {
      const cutoff = node.dataset.cutoffTime || business.cutoffTime;
      const prefix = node.dataset.cutoffPrefix || '';
      const status = getCutoffStatus(now, cutoff, { openDays, holidays: business.holidays });
      node.dataset.cutoffState = status.state;
      node.textContent = `${prefix}${status.label}`;
    });
  };

  let timer = 0;
  const scheduleNext = () => {
    window.clearTimeout(timer);
    const msToNextMinute = 60_000 - (Date.now() % 60_000) + 50;
    timer = window.setTimeout(() => {
      updateAll();
      scheduleNext();
    }, msToNextMinute);
  };

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      updateAll();
      scheduleNext();
    }
  };

  updateAll();
  scheduleNext();
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
