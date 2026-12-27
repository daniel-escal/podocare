import type { AvailabilityDay, AvailabilitySlot } from './responses';

/** Formatos en español. Las horas se muestran siempre en la zona de la clínica, no en la del dispositivo. */
const cache = new Map<string, Intl.DateTimeFormat>();
function format(iso: string, timeZone: string, options: Intl.DateTimeFormatOptions) {
  const key = timeZone + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) cache.set(key, (f = new Intl.DateTimeFormat('es-ES', { timeZone, ...options })));
  return f.format(new Date(iso));
}
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const formatTime = (iso: string, tz: string) =>
  format(iso, tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** «Lunes, 5 de enero» */
export const formatLongDate = (iso: string, tz: string) =>
  capitalize(format(iso, tz, { weekday: 'long', day: 'numeric', month: 'long' }));
/** «5 ene 2026» */
export const formatShortDate = (iso: string, tz: string) =>
  format(iso, tz, { day: 'numeric', month: 'short', year: 'numeric' });
/** Fecha local AAAA-MM-DD de un instante. */
export function toLocalDate(iso: string | Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export const formatPrice = (cents: number) =>
  new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
/** 45 → «45 min», 90 → «1 h 30 min» */
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
}
/** 570 → «09:30» */
export const minuteToTime = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
export function timeToMinute(time: string) {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}
export const fullName = (p: { firstName: string; lastName: string }) =>
  `${p.firstName} ${p.lastName}`;

/** «10:15 de la mañana»: el reloj de 24 horas, sin dejar dudas. */
export function spokenTime(startsAt: string, timezone: string) {
  const time = formatTime(startsAt, timezone);
  return `${time} de la ${time < '14:00' ? 'mañana' : 'tarde'}`;
}

/** Tres citas en tres días distintos; la segunda, por la tarde si se puede. */
export function suggestSlots(days: AvailabilityDay[], timezone: string): AvailabilitySlot[] {
  return days
    .filter((d) => d.slots.length > 0)
    .slice(0, 3)
    .map(
      (d, i) =>
        (i === 1 && d.slots.find((s) => formatTime(s.startsAt, timezone) >= '14:00')) ||
        d.slots[0]!,
    );
}
