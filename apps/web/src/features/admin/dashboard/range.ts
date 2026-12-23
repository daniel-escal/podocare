import { addDays, startOfMonth } from '../lib/time';

export const PRESETS = [
  { id: '7', label: '7 días' },
  { id: '30', label: '30 días' },
  { id: '90', label: '90 días' },
  { id: 'mes', label: 'Este mes' },
  { id: 'otro', label: 'Personalizado' },
] as const;
export type PresetId = (typeof PRESETS)[number]['id'];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Rango de fechas locales a partir de los parámetros de la URL. */
export function readRange(params: URLSearchParams, today: string) {
  const preset: PresetId = PRESETS.find((p) => p.id === params.get('periodo'))?.id ?? '30';
  if (preset === 'mes')
    return {
      preset,
      from: startOfMonth(today),
      to: addDays(startOfMonth(addDays(startOfMonth(today), 32)), -1),
    };
  if (preset === 'otro') {
    const from = params.get('desde');
    const to = params.get('hasta');
    return {
      preset,
      from: from && ISO.test(from) ? from : addDays(today, -29),
      to: to && ISO.test(to) ? to : today,
    };
  }
  return { preset, from: addDays(today, 1 - Number(preset)), to: today };
}

export function rangeError(from: string, to: string) {
  if (from > to) return 'La fecha inicial no puede ser posterior a la final.';
  if (addDays(from, 366) < to) return 'El rango máximo es de un año.';
  return null;
}
