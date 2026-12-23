import { minuteToTime, timeToMinute, weeklyHoursSchema, type TimeRange } from '@podocare/contracts';

/** Tramo en edición: horas como texto del control `time`. */
export interface DraftRange {
  key: number;
  weekday: number;
  start: string;
  end: string;
}

export const toDraft = (ranges: TimeRange[]): DraftRange[] =>
  [...ranges]
    .sort((a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute)
    .map((r, key) => ({
      key,
      weekday: r.weekday,
      start: minuteToTime(r.startMinute),
      end: minuteToTime(r.endMinute % 1440),
    }));

/** Un fin a las 00:00 significa medianoche al final del día. */
const toRange = (d: DraftRange): TimeRange => ({
  weekday: d.weekday,
  startMinute: d.start ? timeToMinute(d.start) : Number.NaN,
  endMinute: d.end ? timeToMinute(d.end) || 1440 : Number.NaN,
});

export function validate(draft: DraftRange[]) {
  const ranges = draft.map(toRange);
  const parsed = weeklyHoursSchema.safeParse({ ranges });
  const errors = new Map<number, string>();
  let general: string | null = null;
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const index = issue.path[1];
      const row = typeof index === 'number' ? draft[index] : undefined;
      if (row)
        errors.set(
          row.key,
          !row.start || !row.end ? 'Indica la hora de inicio y la de fin' : issue.message,
        );
      else general = issue.message;
    }
    // Se señala el día concreto del solape.
    for (const d of draft) {
      const overlaps = draft.some(
        (o) =>
          o.key !== d.key &&
          o.weekday === d.weekday &&
          o.start <= d.start &&
          d.start < (o.end === '00:00' ? '24:00' : o.end),
      );
      if (overlaps) errors.set(d.key, 'Este tramo se solapa con otro');
    }
    if (errors.size && !general) general = 'Revisa los tramos marcados';
  }
  return { ranges, errors, general, ok: parsed.success };
}
