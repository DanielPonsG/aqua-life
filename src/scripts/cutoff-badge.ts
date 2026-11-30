/**
 * Actualiza en vivo los badges con [data-cutoff-live] usando horario de Chile (America/Santiago).
 * Si no hay JS, el HTML conserva el texto estático referencial sin perder información.
 */
import { getCutoffStatus } from '@/lib/cutoff';

export function initCutoffBadges(): () => void {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-cutoff-live]'));
  if (!nodes.length) return () => undefined;

  const updateAll = () => {
    const now = new Date();
    nodes.forEach((node) => {
      const cutoff = node.dataset.cutoffTime || '13:00';
      const prefix = node.dataset.cutoffPrefix || '';
      const status = getCutoffStatus(now, cutoff);
      node.dataset.cutoffState = status.state;
      node.textContent = `${prefix}${status.label}`;
    });
  };

  updateAll();
  const timer = window.setInterval(updateAll, 60_000);

  return () => {
    window.clearInterval(timer);
  };
}
