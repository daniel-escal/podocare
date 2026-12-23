import { toLocalDate } from '@podocare/contracts';
import { DateTime } from 'luxon';

/*
 * FullCalendar sin plugin de zonas no entiende zonas con nombre: se le da la hora de pared
 * de la clínica como si fuera UTC (timeZone="UTC") y se deshace la conversión al interactuar.
 * La zona del dispositivo no interviene en ningún paso.
 */

/** Instante ISO → «AAAA-MM-DDTHH:mm:ss» en la zona de la clínica. */
export const toWall = (iso: string | Date, tz: string) =>
  DateTime.fromJSDate(new Date(iso), { zone: tz }).toFormat("yyyy-MM-dd'T'HH:mm:ss");

/** Fecha de FullCalendar (sus campos UTC son la hora de pared) → instante ISO real. */
export function fromWall(wall: Date, tz: string) {
  return localToIso(wall.toISOString().slice(0, 10), wall.toISOString().slice(11, 16), tz);
}

/** Fecha y hora locales de la clínica → instante ISO en UTC. */
export function localToIso(date: string, time: string, tz: string) {
  const [day, extra] = time === '24:00' ? [addDays(date, 1), '00:00'] : [date, time];
  return DateTime.fromISO(`${day}T${extra}`, { zone: tz }).toUTC().toISO() ?? '';
}

export const today = (tz: string) => toLocalDate(new Date(), tz);
export const addDays = (date: string, days: number) =>
  DateTime.fromISO(date, { zone: 'UTC' }).plus({ days }).toISODate() ?? date;
export const startOfMonth = (date: string) => `${date.slice(0, 8)}01`;

/** Instantes que cubren los días locales [from, to], ambos incluidos. */
export const localRange = (from: string, to: string, tz: string) => ({
  from: localToIso(from, '00:00', tz),
  to: localToIso(addDays(to, 1), '00:00', tz),
});

/** «5 ene 2026, 09:30» */
export function formatDateTime(iso: string, tz: string) {
  return DateTime.fromISO(iso, { zone: tz }).setLocale('es').toFormat('d LLL yyyy, HH:mm');
}
/** «2026-01-05» → «5 ene 2026» (fecha sin hora, sin zonas). */
export const formatDay = (date: string, format = 'd LLL yyyy') =>
  DateTime.fromISO(date, { zone: 'UTC' }).setLocale('es').toFormat(format);
