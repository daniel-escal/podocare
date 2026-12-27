import {
  formatDuration,
  formatPrice,
  spokenTime,
  toLocalDate,
  type PublicClinic,
  type Service,
} from '@podocare/contracts';
import { longDate } from '../dates';

interface Props {
  clinic: PublicClinic;
  service: Service;
  professionalName: string | null;
  time: string;
}

export function Summary({ clinic, service, professionalName, time }: Props) {
  return (
    <section aria-label="Tu cita" className="rounded-md border bg-card px-5 py-5">
      <p className="text-2xl font-semibold">{longDate(toLocalDate(time, clinic.timezone))}</p>
      <p className="text-2xl font-semibold tabular-nums">{spokenTime(time, clinic.timezone)}</p>
      <p className="mt-3">
        {service.name}
        {professionalName && ` con ${professionalName}`}, {formatDuration(service.durationMinutes)}
      </p>
      <p>
        {clinic.address}, {clinic.city}
      </p>
      <p className="mt-3">
        Pagarás <strong>{formatPrice(service.priceCents)}</strong> en la clínica. Puedes cancelar
        gratis hasta {clinic.cancellationNoticeHours} horas antes.
      </p>
      {service.preparation && (
        <p className="mt-3">
          <strong>Antes de venir:</strong> {service.preparation}
        </p>
      )}
    </section>
  );
}
