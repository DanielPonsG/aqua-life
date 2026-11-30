import { describe, expect, it } from 'vitest';
import { getCutoffStatus } from './cutoff';

describe('getCutoffStatus (America/Santiago)', () => {
  it('informa tiempo restante en día hábil antes de las 13:00', () => {
    // Miércoles 2026-07-15 10:45 CLT (UTC-4 en invierno) -> 14:45Z
    const status = getCutoffStatus(new Date('2026-07-15T14:45:00Z'), '13:00');
    expect(status.state).toBe('same-day');
    expect(status.label).toContain('2 h 15 min');
    expect(status.label).toContain('13:00');
  });

  it('muestra solo minutos cuando falta menos de una hora', () => {
    // Miércoles 2026-07-15 12:25 CLT -> 16:25Z
    const status = getCutoffStatus(new Date('2026-07-15T16:25:00Z'), '13:00');
    expect(status.state).toBe('same-day');
    expect(status.label).toContain('35 min');
    expect(status.label).not.toContain('0 h');
  });

  it('pasa a día hábil siguiente después del corte en día laboral', () => {
    // Miércoles 2026-07-15 15:10 CLT -> 19:10Z
    const status = getCutoffStatus(new Date('2026-07-15T19:10:00Z'), '13:00');
    expect(status.state).toBe('next-day');
    expect(status.label).toContain('día hábil siguiente');
  });

  it('indica próximo reparto lunes hábil el sábado después del corte', () => {
    // Sábado 2026-07-18 14:30 CLT -> 18:30Z
    const status = getCutoffStatus(new Date('2026-07-18T18:30:00Z'), '13:00');
    expect(status.state).toBe('next-day');
    expect(status.label).toContain('lunes hábil');
  });

  it('indica planta cerrada en domingo', () => {
    // Domingo 2026-07-19 11:00 CLT -> 15:00Z
    const status = getCutoffStatus(new Date('2026-07-19T15:00:00Z'), '13:00');
    expect(status.state).toBe('closed');
    expect(status.label).toContain('cerrada');
  });
});
