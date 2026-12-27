import type { PublicClinic } from '@podocare/contracts';
import { formatLongDate, formatPrice, fullName, spokenTime } from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus, CircleCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { buildIcs, downloadFile } from '../ics';
import { ErrorState, ListSkeleton, tall } from '../ui';

export function Confirmation({ id, clinic }: { id: string; clinic: PublicClinic }) {
  const appointment = useQuery({
    queryKey: ['appointment', id],
    queryFn: () => api.appointments.get(id),
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const ready = !!appointment.data;
  useEffect(() => {
    heading.current?.focus();
  }, [ready]);

  if (appointment.isError)
    return <ErrorState error={appointment.error} onRetry={() => void appointment.refetch()} />;
  if (!appointment.data) return <ListSkeleton />;
  const a = appointment.data;
  return (
    <div className="mx-auto max-w-xl">
      <CircleCheck className="mb-3 size-10 text-accent-foreground" aria-hidden />
      <h1
        ref={heading}
        tabIndex={-1}
        className="text-3xl font-semibold tracking-tight outline-none md:text-4xl"
      >
        {a.status === 'CONFIRMED' ? 'Cita confirmada' : 'Detalles de la cita'}
      </h1>
      <p className="mt-4 text-2xl font-medium tabular-nums">
        {formatLongDate(a.startsAt, clinic.timezone)}, {spokenTime(a.startsAt, clinic.timezone)}
      </p>
      <p className="mt-2">
        {a.service.name} con {fullName(a.professional)}
      </p>
      <p className="text-muted-foreground">
        {formatPrice(a.priceCents)} · {clinic.address}, {clinic.postalCode} {clinic.city}
      </p>
      {a.service.preparation && (
        <div className="mt-6 rounded-md bg-accent px-4 py-3 text-accent-foreground">
          <h2 className="font-semibold">Antes de venir</h2>
          <p>{a.service.preparation}</p>
        </div>
      )}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button asChild className={tall}>
          <Link to="/mis-citas">Ver mis citas</Link>
        </Button>
        <Button
          variant="outline"
          className={cn(tall, 'border-input')}
          onClick={() =>
            downloadFile('cita-podocare.ics', buildIcs(a, clinic), 'text/calendar;charset=utf-8')
          }
        >
          <CalendarPlus aria-hidden />
          Añadir al calendario
        </Button>
      </div>
    </div>
  );
}
