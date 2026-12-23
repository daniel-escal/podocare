import type { Appointment } from '@podocare/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  PastAppointment,
  UpcomingAppointment,
} from '@/features/portal/appointments/AppointmentItem';
import { CancelDialog } from '@/features/portal/appointments/CancelDialog';
import { RescheduleDialog } from '@/features/portal/appointments/RescheduleDialog';
import { ErrorState, ListSkeleton, PageTitle, tall, useTitle } from '@/features/portal/ui';
import { api } from '@/lib/api';
import { useClinic } from '@/lib/session';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 10;
const isUpcoming = (a: Appointment) =>
  a.status === 'CONFIRMED' && Date.parse(a.startsAt) >= Date.now();

export default function MyAppointmentsPage() {
  useTitle('Mis citas');
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<{
    type: 'cancel' | 'reschedule';
    appointment: Appointment;
  } | null>(null);
  const clinic = useClinic();
  const upcoming = useQuery({
    queryKey: ['appointments', 'upcoming'],
    queryFn: () =>
      api.appointments.list({
        from: new Date().toISOString(),
        status: 'CONFIRMED',
        order: 'asc',
        pageSize: 100,
      }),
  });
  const all = useQuery({
    queryKey: ['appointments', 'history', page],
    queryFn: () => api.appointments.list({ order: 'desc', page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const failed = [clinic, upcoming, all].find((q) => q.isError);
  if (failed)
    return (
      <ErrorState
        error={failed.error}
        onRetry={() => {
          void clinic.refetch();
          void upcoming.refetch();
          void all.refetch();
        }}
      />
    );
  if (!clinic.data || !upcoming.data || !all.data)
    return <ListSkeleton rows={3} className="h-32" />;

  const history = all.data.items.filter((a) => !isUpcoming(a));
  const pages = Math.max(1, Math.ceil(all.data.total / PAGE_SIZE));
  const close = () => setAction(null);

  return (
    <div className="max-w-2xl">
      <PageTitle>Mis citas</PageTitle>
      <section aria-labelledby="upcoming">
        <h2 id="upcoming" className="mb-3 text-xl font-semibold">
          Próximas
        </h2>
        {upcoming.data.items.length === 0 ? (
          <>
            <p className="mb-4">No tienes citas pendientes.</p>
            <Button asChild className={tall}>
              <Link to="/reservar">Reservar cita</Link>
            </Button>
          </>
        ) : (
          <ul className="space-y-4">
            {upcoming.data.items.map((a) => (
              <UpcomingAppointment
                key={a.id}
                appointment={a}
                clinic={clinic.data}
                onCancel={() => setAction({ type: 'cancel', appointment: a })}
                onReschedule={() => setAction({ type: 'reschedule', appointment: a })}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="history" className="mt-12">
        <h2 id="history" className="mb-1 text-xl font-semibold">
          Historial
        </h2>
        {history.length === 0 ? (
          <p className="text-muted-foreground">
            {pages > 1
              ? 'No hay citas anteriores en esta página.'
              : 'Aquí aparecerán tus citas pasadas y canceladas.'}
          </p>
        ) : (
          <ul className="divide-y border-y">
            {history.map((a) => (
              <PastAppointment key={a.id} appointment={a} clinic={clinic.data} />
            ))}
          </ul>
        )}
        {pages > 1 && (
          <nav
            aria-label="Páginas del historial"
            className="mt-4 flex items-center justify-between gap-2"
          >
            <Button
              variant="outline"
              className={cn(tall, 'border-input')}
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Anterior
            </Button>
            <span className="tabular-nums">
              Página {page} de {pages}
            </span>
            <Button
              variant="outline"
              className={cn(tall, 'border-input')}
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Siguiente
            </Button>
          </nav>
        )}
      </section>

      {action?.type === 'cancel' && (
        <CancelDialog appointment={action.appointment} clinic={clinic.data} onClose={close} />
      )}
      {action?.type === 'reschedule' && (
        <RescheduleDialog appointment={action.appointment} clinic={clinic.data} onClose={close} />
      )}
    </div>
  );
}
