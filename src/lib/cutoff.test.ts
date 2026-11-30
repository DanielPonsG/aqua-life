import { describe, expect, it } from 'vitest';
import { getCutoffStatus, openDaysFromSchema } from './cutoff';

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

  it('respeta el límite exacto del corte (12:59 abierto, 13:00 cerrado)', () => {
    // Miércoles 2026-07-15 en invierno (UTC-4)
    const before = getCutoffStatus(new Date('2026-07-15T16:59:00Z'), '13:00');
    expect(before.state).toBe('same-day');
    expect(before.label).toContain('1 min');
    const at = getCutoffStatus(new Date('2026-07-15T17:00:00Z'), '13:00');
    expect(at.state).toBe('next-day');
  });

  it('usa el horario de verano de Chile (UTC-3) en diciembre', () => {
    // Miércoles 2026-12-02 12:30 CLST -> 15:30Z
    const status = getCutoffStatus(new Date('2026-12-02T15:30:00Z'), '13:00');
    expect(status.state).toBe('same-day');
    expect(status.label).toContain('30 min');
  });

  it('indica planta cerrada en un festivo de día hábil', () => {
    // Martes 2026-12-08 10:00 CLST (Inmaculada Concepción) -> 13:00Z
    const status = getCutoffStatus(new Date('2026-12-08T13:00:00Z'), '13:00', { holidays: ['2026-12-08'] });
    expect(status.state).toBe('closed');
    expect(status.label).toContain('cerrada');
    expect(status.label).toContain('miércoles');
  });

  it('salta el festivo al calcular el próximo reparto después del corte', () => {
    // Lunes 2026-12-07 15:00 CLST -> 18:00Z; el martes 8 es festivo
    const status = getCutoffStatus(new Date('2026-12-07T18:00:00Z'), '13:00', { holidays: ['2026-12-08'] });
    expect(status.state).toBe('next-day');
    expect(status.label).toContain('miércoles hábil');
  });

  it('trata el sábado como cerrado si el horario no lo incluye', () => {
    // Sábado 2026-07-18 10:00 CLT -> 14:00Z; solo abre de lunes a viernes
    const status = getCutoffStatus(new Date('2026-07-18T14:00:00Z'), '13:00', { openDays: [1, 2, 3, 4, 5] });
    expect(status.state).toBe('closed');
    expect(status.label).toContain('lunes');
  });
});

describe('openDaysFromSchema', () => {
  it('convierte los días de schema.org a números de día (0 = domingo)', () => {
    expect(
      openDaysFromSchema([
        { schemaDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] },
        { schemaDays: ['Saturday'] },
        { schemaDays: [] },
      ]),
    ).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
