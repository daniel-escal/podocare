import type { PublicClinic } from '@podocare/contracts';
import { formatLongDate, formatPrice, fullName } from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Footprints } from '../Beach';
import { buildIcs, downloadFile } from '../ics';
import { ErrorState, ListSkeleton, tall } from '../ui';
import { BigTime } from './BigTime';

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
      <div className="overflow-hidden rounded-3xl bg-primary px-7 pb-8 text-primary-foreground">
        <Footprints className="-mx-7 mb-7 h-36 w-[calc(100%+3.5rem)] max-w-none md:h-44" />
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-4xl font-bold tracking-tight outline-none md:text-5xl"
        >
          {a.status === 'CONFIRMED' ? 'Cita confirmada' : 'Detalles de la cita'}
        </h1>
        <p className="mt-5 text-2xl font-semibold">{formatLongDate(a.startsAt, clinic.timezone)}</p>
        <BigTime startsAt={a.startsAt} timezone={clinic.timezone} />
        <p className="mt-4">
          {a.service.name} con {fullName(a.professional)}
        </p>
        <p>
          {formatPrice(a.priceCents)} · {clinic.address}, {clinic.postalCode} {clinic.city}
        </p>
      </div>
      {a.service.preparation && (
        <div className="mt-6 rounded-3xl bg-sand px-6 py-5">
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
