import { formatLongDate, formatTime, toLocalDate } from '@podocare/contracts';
import { DateTime } from 'luxon';

/** Cadenas AAAA-MM-DD en la zona de la clínica; el mediodía UTC evita saltos de día al formatear. */
const noon = (date: string) => `${date}T12:00:00Z`;
const iso = (d: DateTime) => d.toISODate() ?? '';
const utc = (date: string) => DateTime.fromISO(date, { zone: 'utc' });

export const todayIn = (tz: string) => toLocalDate(new Date(), tz);
export const addDays = (date: string, days: number) => iso(utc(date).plus({ days }));
export const addMonths = (month: string, months: number) =>
  iso(utc(month).plus({ months })).slice(0, 7) + '-01';
export const monthStart = (date: string) => date.slice(0, 7) + '-01';
export const weekStart = (date: string) => iso(utc(date).startOf('week'));
export const weekday = (date: string) => utc(date).weekday;
export const dayOfMonth = (date: string) => Number(date.slice(8, 10));
export const daysInMonth = (month: string) => utc(month).daysInMonth ?? 30;
export const longDate = (date: string) => formatLongDate(noon(date), 'UTC');
export const monthLabel = (month: string) => {
  const label = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(noon(month)));
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** Instante correspondiente a una hora local de la clínica. */
export const toInstant = (date: string, time: string, tz: string) =>
  DateTime.fromISO(`${date}T${time}`, { zone: tz }).toUTC().toISO() ?? '';
export const dayRange = (date: string, tz: string) => ({
  from: toInstant(date, '00:00', tz),
  to: toInstant(addDays(date, 1), '00:00', tz),
});
export const dateTimeLabel = (instant: string, tz: string) =>
  `${formatLongDate(instant, tz)} a las ${formatTime(instant, tz)}`;

/** Rango [from, to] partido en trozos de 42 días, que es el máximo que admite la API. */
export function availabilityChunks(today: string, maxAdvanceDays: number) {
  const last = addDays(today, maxAdvanceDays);
  const chunks: { from: string; to: string }[] = [];
  for (let from = today; from <= last; from = addDays(from, 42)) {
    const end = addDays(from, 41);
    chunks.push({ from, to: end < last ? end : last });
  }
  return chunks;
}
