import { formatLongDate } from '@podocare/contracts';

// Fechas locales de la clínica como AAAA-MM-DD; la aritmética va en UTC para no depender del dispositivo.
const toUtc = (date: string) => new Date(`${date}T12:00:00Z`);
const toIso = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(date: string, days: number) {
  const d = toUtc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}
export const monthOf = (date: string) => date.slice(0, 7);
export function addMonths(month: string, months: number) {
  const d = toUtc(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return toIso(d).slice(0, 7);
}
export const lastDayOfMonth = (month: string) => addDays(`${addMonths(month, 1)}-01`, -1);
/** 1 = lunes … 7 = domingo */
export const isoWeekday = (date: string) => toUtc(date).getUTCDay() || 7;
export const longDate = (date: string) => formatLongDate(`${date}T12:00:00Z`, 'UTC');
export function monthLabel(month: string) {
  const label = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(toUtc(`${month}-01`));
  return label.charAt(0).toUpperCase() + label.slice(1);
}
export const isIsoDate = (value: string | null): value is string =>
  !!value &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(toUtc(value).getTime()) &&
  toIso(toUtc(value)) === value;
