import { useSearchParams } from 'react-router';
import { isIsoDate } from '../dates';

const KEYS = {
  service: 'servicio',
  otherDays: 'otros-dias',
  professional: 'profesional',
  date: 'fecha',
  time: 'hora',
  notice: 'aviso',
} as const;
type Selection = Partial<Record<keyof typeof KEYS, string | null>>;

/** Lo elegido vive en la URL: recargar y «atrás» no pierden nada. */
export function useBookingParams() {
  const [params, setParams] = useSearchParams();
  const date = params.get(KEYS.date);
  const time = params.get(KEYS.time);
  const values = {
    service: params.get(KEYS.service),
    otherDays: params.has(KEYS.otherDays),
    professional: params.get(KEYS.professional),
    date: isIsoDate(date) ? date : null,
    time: time && !Number.isNaN(Date.parse(time)) ? time : null,
    notice: params.get(KEYS.notice),
    confirmed: params.get('confirmada'),
  };
  function update(changes: Selection, replace = false) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(KEYS.notice);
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
