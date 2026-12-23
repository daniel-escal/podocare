import {
  formatDuration,
  formatPrice,
  formatTime,
  type PublicClinic,
  type Service,
} from '@podocare/contracts';
import { longDate } from '../dates';

interface Props {
  clinic: PublicClinic;
  service: Service;
  professionalName: string | null;
  date: string | null;
  time: string | null;
  onEdit?: (step: number) => void;
}

export function Summary({ clinic, service, professionalName, date, time, onEdit }: Props) {
  const rows: [string, string | null, number][] = [
    [
      'Servicio',
      `${service.name} · ${formatDuration(service.durationMinutes)} · ${formatPrice(service.priceCents)}`,
      1,
    ],
    ['Profesional', professionalName, 2],
    ['Fecha', date && longDate(date), 3],
    ['Hora', time && formatTime(time, clinic.timezone), 4],
  ];
  return (
    <section aria-label="Tu cita" className="border-y py-2">
      <dl className="divide-y">
        {rows
          .filter(([, value]) => value)
          .map(([label, value, step]) => (
            <div key={label} className="flex min-h-12 items-center gap-3 py-1">
              <div className="min-w-0 flex-1">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="font-medium tabular-nums">{value}</dd>
              </div>
              {onEdit && (
                <button
                  type="button"
                  className="min-h-11 min-w-11 rounded-md px-2 text-primary underline underline-offset-4 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  aria-label={`Cambiar ${label.toLowerCase()}`}
                  onClick={() => onEdit(step)}
                >
                  Cambiar
                </button>
              )}
            </div>
          ))}
        <div className="py-2">
          <dt className="text-sm text-muted-foreground">Dónde</dt>
          <dd>
            {clinic.address}, {clinic.postalCode} {clinic.city}
          </dd>
        </div>
      </dl>
    </section>
  );
}
