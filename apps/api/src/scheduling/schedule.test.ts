import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';
import { computeSlots, localDate, type SlotInput } from './schedule';

const TZ = 'Europe/Madrid';
const ms = (iso: string, zone = TZ) => DateTime.fromISO(iso, { zone }).toMillis();
const allWeek = (startMinute: number, endMinute: number) =>
  [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, startMinute, endMinute }));
const DATE = '2026-06-10';
const base: SlotInput = {
  timezone: TZ,
  from: DATE,
  to: DATE,
  openingHours: allWeek(540, 720),
  workingHours: allWeek(540, 720),
  closures: [],
  busy: [],
  durationMinutes: 30,
  bufferMinutes: 0,
  slotIntervalMinutes: 30,
  earliest: 0,
  latest: Infinity,
};
const times = (input: Partial<SlotInput>, date = DATE) =>
  (computeSlots({ ...base, ...input }).get(date) ?? []).map((t) =>
    DateTime.fromMillis(t, { zone: TZ }).toFormat('HH:mm'),
  );

describe('computeSlots', () => {
  it('llena la ventana y termina justo a la hora de cierre', () => {
    expect(times({})).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '11:30']);
  });
  it('no ofrece un inicio cuya duración se pase del cierre', () => {
    expect(times({ durationMinutes: 60 }).at(-1)).toBe('11:00');
  });
  it('usa la intersección entre la clínica y el profesional', () => {
    expect(times({ workingHours: allWeek(480, 600) })).toEqual(['09:00', '09:30']);
  });
  it('trata como descanso el hueco entre dos tramos', () => {
    const split = [...allWeek(540, 600), ...allWeek(660, 720)];
    expect(times({ workingHours: split })).toEqual(['09:00', '09:30', '11:00', '11:30']);
  });
  it('permite citas pegadas y evita las que se solapan', () => {
    const busy = [{ start: ms(`${DATE}T10:00`), end: ms(`${DATE}T10:30`) }];
    expect(times({ busy })).toEqual(['09:00', '09:30', '10:30', '11:00', '11:30']);
  });
  it('reserva el margen posterior antes de la cita siguiente, pero no lo exige al cierre', () => {
    const busy = [{ start: ms(`${DATE}T10:00`), end: ms(`${DATE}T10:30`) }];
    expect(times({ busy, bufferMinutes: 10 })).toEqual(['09:00', '10:30', '11:00', '11:30']);
  });
  it('no ofrece nada en un cierre', () => {
    expect(times({ closures: [{ startDate: '2026-06-09', endDate: DATE }] })).toEqual([]);
  });
  it('respeta la antelación mínima y la ventana máxima, límites incluidos', () => {
    expect(times({ earliest: ms(`${DATE}T10:00`), latest: ms(`${DATE}T11:00`) })).toEqual([
      '10:00',
      '10:30',
      '11:00',
    ]);
  });
  it('admite un tramo que llega a medianoche', () => {
    const late = allWeek(1380, 1440);
    expect(times({ openingHours: late, workingHours: late })).toEqual(['23:00', '23:30']);
  });
  it('mantiene la hora local antes y después del cambio de hora', () => {
    const slots = computeSlots({ ...base, from: '2026-03-28', to: '2026-03-30' });
    expect(new Date(slots.get('2026-03-28')![0]!).toISOString()).toBe('2026-03-28T08:00:00.000Z');
    expect(new Date(slots.get('2026-03-30')![0]!).toISOString()).toBe('2026-03-30T07:00:00.000Z');
  });
  it('un tramo que cruza el cambio de hora dura su tiempo real', () => {
    const night = {
      openingHours: allWeek(60, 240),
      workingHours: allWeek(60, 240),
      durationMinutes: 60,
      slotIntervalMinutes: 60,
    };
    expect(times({ ...night, from: '2026-03-29', to: '2026-03-29' }, '2026-03-29')).toEqual([
      '01:00',
      '03:00',
    ]);
    expect(times({ ...night, from: '2026-10-25', to: '2026-10-25' }, '2026-10-25')).toEqual([
      '01:00',
      '02:00',
      '02:00',
      '03:00',
    ]);
  });
  it('asigna la fecha local, no la UTC', () => {
    expect(localDate(ms('2026-06-10T00:30'), TZ)).toBe('2026-06-10');
  });
  it('nunca devuelve huecos solapados con lo ocupado (300 agendas aleatorias)', () => {
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 300; i++) {
      const busy = Array.from({ length: rnd(6) }, () => {
        const start = ms(`${DATE}T08:00`) + rnd(300) * 60_000;
        return { start, end: start + (5 + rnd(90)) * 60_000 };
      });
      const durationMinutes = 5 + rnd(80);
      const bufferMinutes = rnd(20);
      for (const t of computeSlots({
        ...base,
        busy,
        durationMinutes,
        bufferMinutes,
        slotIntervalMinutes: 5 + rnd(30),
      }).get(DATE) ?? []) {
        expect(t).toBeGreaterThanOrEqual(ms(`${DATE}T09:00`));
        expect(t + durationMinutes * 60_000).toBeLessThanOrEqual(ms(`${DATE}T12:00`));
        expect(
          busy.every(
            (b) => t + (durationMinutes + bufferMinutes) * 60_000 <= b.start || t >= b.end,
          ),
        ).toBe(true);
      }
    }
  });
});
