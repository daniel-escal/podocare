import { DateTime } from 'luxon';

/** Cálculo de huecos. Funciones puras: sin base de datos ni reloj propio. Ver docs/MOTOR-DE-CITAS.md. */
export interface WeeklyRange {
  weekday: number;
  startMinute: number;
  endMinute: number;
}
/** Intervalo semiabierto [start, end) en milisegundos UTC. */
export interface Interval {
  start: number;
  end: number;
}

export interface SlotInput {
  timezone: string;
  /** Fechas locales de la clínica, AAAA-MM-DD, ambas incluidas. */
  from: string;
  to: string;
  openingHours: WeeklyRange[];
  workingHours: WeeklyRange[];
  closures: { startDate: string; endDate: string }[];
  /** Citas activas (con su margen) y bloqueos. */
  busy: Interval[];
  durationMinutes: number;
  bufferMinutes: number;
  slotIntervalMinutes: number;
  /** Límites para el inicio de la cita, en milisegundos UTC. */
  earliest: number;
  latest: number;
}

const MINUTE = 60_000;

export function intersect(a: WeeklyRange[], b: WeeklyRange[], weekday: number) {
  const out: { startMinute: number; endMinute: number }[] = [];
  for (const x of a) {
    if (x.weekday !== weekday) continue;
    for (const y of b) {
      if (y.weekday !== weekday) continue;
      const startMinute = Math.max(x.startMinute, y.startMinute);
      const endMinute = Math.min(x.endMinute, y.endMinute);
      if (startMinute < endMinute) out.push({ startMinute, endMinute });
    }
  }
  return out.sort((p, q) => p.startMinute - q.startMinute);
}

/** Minuto local de una fecha a instante. El minuto 1440 es la medianoche siguiente. */
function toInstant(day: DateTime, minute: number) {
  const base = minute === 1440 ? day.plus({ days: 1 }) : day;
  const m = minute % 1440;
  return base
    .set({ hour: Math.floor(m / 60), minute: m % 60, second: 0, millisecond: 0 })
    .toMillis();
}

/** Inicios válidos agrupados por fecha local. Solo incluye los días con algún hueco. */
export function computeSlots(input: SlotInput): Map<string, number[]> {
  const result = new Map<string, number[]>();
  const duration = input.durationMinutes * MINUTE;
  const occupied = duration + input.bufferMinutes * MINUTE;
  const step = input.slotIntervalMinutes * MINUTE;
  const last = DateTime.fromISO(input.to, { zone: input.timezone }).startOf('day');

  for (
    let day = DateTime.fromISO(input.from, { zone: input.timezone }).startOf('day');
    day <= last;
    day = day.plus({ days: 1 })
  ) {
    const date = day.toISODate();
    if (!date || input.closures.some((c) => c.startDate <= date && date <= c.endDate)) continue;
    const slots: number[] = [];
    for (const window of intersect(input.workingHours, input.openingHours, day.weekday)) {
      const end = toInstant(day, window.endMinute);
      for (let t = toInstant(day, window.startMinute); t + duration <= end; t += step) {
        if (t < input.earliest || t > input.latest) continue;
        if (!input.busy.some((b) => t < b.end && b.start < t + occupied)) slots.push(t);
      }
    }
    if (slots.length) result.set(date, slots);
  }
  return result;
}

export const localDate = (instant: Date | number, timezone: string) =>
  DateTime.fromMillis(typeof instant === 'number' ? instant : instant.getTime(), {
    zone: timezone,
  }).toISODate()!;

/** Instantes que abarcan de `from` a `to`, ambos días locales incluidos. */
export function dayRange(from: string, to: string, timezone: string) {
  return {
    start: DateTime.fromISO(from, { zone: timezone }).startOf('day').toJSDate(),
    end: DateTime.fromISO(to, { zone: timezone }).startOf('day').plus({ days: 1 }).toJSDate(),
  };
}
/** Las columnas `date` llegan como medianoche UTC. */
export const dateOnly = (d: Date) => d.toISOString().slice(0, 10);
