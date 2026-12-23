import { useSearchParams } from 'react-router';
import { isIsoDate } from '../dates';

export const ANY_PROFESSIONAL = 'cualquiera';
export const STEPS = [
  'Servicio',
  'Profesional',
  'Fecha',
  'Hora',
  'Tus datos',
  'Confirmar',
] as const;
const KEYS = {
  service: 'servicio',
  professional: 'profesional',
  date: 'fecha',
  time: 'hora',
  step: 'paso',
} as const;
type Selection = Partial<Record<keyof typeof KEYS, string | null>>;

/** Lo elegido vive en la URL: recargar y «atrás» no pierden nada. */
export function useBookingParams() {
  const [params, setParams] = useSearchParams();
  const date = params.get(KEYS.date);
  const time = params.get(KEYS.time);
  const values = {
    service: params.get(KEYS.service),
    professional: params.get(KEYS.professional),
    date: isIsoDate(date) ? date : null,
    time: time && !Number.isNaN(Date.parse(time)) ? time : null,
    step: Number(params.get(KEYS.step)) || null,
    confirmed: params.get('confirmada'),
  };
  function update(changes: Selection, replace = false) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(KEYS.step);
        for (const [key, value] of Object.entries(changes)) {
          const name = KEYS[key as keyof typeof KEYS];
          if (value) next.set(name, value);
          else next.delete(name);
        }
        return next;
      },
      { replace },
    );
  }
  return { ...values, update, setParams };
}
