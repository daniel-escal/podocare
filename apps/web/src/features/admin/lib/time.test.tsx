import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { addDays, fromWall, localRange, localToIso, toWall } from './time';

const tz = 'Europe/Madrid';
// El dispositivo está en otra zona a propósito: el resultado no puede depender de ella.
const previous = process.env.TZ;
beforeAll(() => {
  process.env.TZ = 'America/Los_Angeles';
});
afterAll(() => {
  process.env.TZ = previous;
});

describe('hora de pared de la clínica', () => {
  it('el dispositivo de la prueba no está en Madrid', () => {
    expect(new Date('2026-01-15T12:00:00Z').getTimezoneOffset()).toBe(480);
  });

  it('convierte instantes en hora de Madrid, en invierno y en verano', () => {
    expect(toWall('2026-01-15T08:00:00Z', tz)).toBe('2026-01-15T09:00:00');
    expect(toWall('2026-07-15T08:00:00Z', tz)).toBe('2026-07-15T10:00:00');
  });

  it('deshace la conversión a partir de una fecha de FullCalendar', () => {
    expect(fromWall(new Date('2026-07-15T10:00:00Z'), tz)).toBe('2026-07-15T08:00:00.000Z');
  });

  it('respeta el cambio de hora del 29 de marzo de 2026', () => {
    expect(localToIso('2026-03-29', '01:00', tz)).toBe('2026-03-29T00:00:00.000Z');
    expect(localToIso('2026-03-29', '10:00', tz)).toBe('2026-03-29T08:00:00.000Z');
    expect(toWall('2026-03-29T01:00:00Z', tz)).toBe('2026-03-29T03:00:00');
    const day = localRange('2026-03-29', '2026-03-29', tz);
    expect((Date.parse(day.to) - Date.parse(day.from)) / 3_600_000).toBe(23);
  });

  it('el día del cambio de octubre dura 25 horas', () => {
    const day = localRange('2026-10-25', '2026-10-25', tz);
    expect(day.from).toBe('2026-10-24T22:00:00.000Z');
    expect((Date.parse(day.to) - Date.parse(day.from)) / 3_600_000).toBe(25);
  });

  it('suma días sin depender de la zona y admite las 24:00', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(localToIso('2026-01-15', '24:00', tz)).toBe('2026-01-15T23:00:00.000Z');
  });
});
