import { formatTime } from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { keys } from '../lib/queries';
import { QueryState, Rows } from '../ui/QueryState';

/** Huecos libres de un día según el servidor. */
export function SlotPicker({
  serviceId,
  professionalId,
  date,
  excludeAppointmentId,
  tz,
  value,
  onChange,
  error,
}: {
  serviceId: string;
  professionalId: string;
  date: string;
  excludeAppointmentId?: string;
  tz: string;
  value: string;
  onChange: (startsAt: string) => void;
  error?: string;
}) {
  const ready = !!serviceId && !!date;
  const query = useQuery({
    queryKey: [...keys.availability, serviceId, professionalId, date, excludeAppointmentId],
    queryFn: () =>
      api.availability({
        serviceId,
        from: date,
        to: date,
        ...(professionalId && { professionalId }),
        ...(excludeAppointmentId && { excludeAppointmentId }),
      }),
    enabled: ready,
    staleTime: 0,
  });
  return (
    <fieldset aria-describedby={error ? 'slot-error' : undefined}>
      <legend className="mb-1.5 text-sm font-medium">Hora</legend>
      {!ready ? (
        <p className="text-sm text-muted-foreground">
          Elige servicio y fecha para ver las horas libres.
        </p>
      ) : (
        <QueryState query={query} skeleton={<Rows count={2} />}>
          {(data) => {
            const slots = data.days.find((d) => d.date === date)?.slots ?? [];
            if (!slots.length)
              return (
                <p className="text-sm text-muted-foreground">
                  No quedan huecos ese día. Prueba otra fecha u otro profesional.
                </p>
              );
            return (
              <div className="grid max-h-44 grid-cols-4 gap-1.5 overflow-y-auto p-0.5 sm:grid-cols-6">
                {slots.map((slot) => (
                  <Button
                    key={slot.startsAt}
                    type="button"
                    variant={value === slot.startsAt ? 'default' : 'outline'}
                    className="h-11 px-1 tabular-nums md:h-9"
                    aria-pressed={value === slot.startsAt}
                    onClick={() => onChange(slot.startsAt)}
                  >
                    {formatTime(slot.startsAt, tz)}
                  </Button>
                ))}
              </div>
            );
          }}
        </QueryState>
      )}
      {error && (
        <p id="slot-error" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
