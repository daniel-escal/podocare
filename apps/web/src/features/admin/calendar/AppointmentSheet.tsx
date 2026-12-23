import {
  formatDuration,
  formatLongDate,
  formatPrice,
  formatTime,
  fullName,
  PAYMENT_METHOD_LABEL,
  type Appointment,
} from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { PaymentBadge, StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { api } from '@/lib/api';
import { keys } from '../lib/queries';
import { formatDateTime } from '../lib/time';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { QueryState } from '../ui/QueryState';
import { AppointmentActions } from './AppointmentActions';
import { RescheduleDialog } from './RescheduleDialog';
import { useAppointmentActions } from './useAppointmentActions';

export function AppointmentSheet({
  appointmentId,
  tz,
  onClose,
}: {
  appointmentId: string | null;
  tz: string;
  onClose: () => void;
}) {
  const query = useQuery({
    queryKey: [...keys.appointments, 'one', appointmentId],
    queryFn: () => api.appointments.get(appointmentId ?? ''),
    enabled: !!appointmentId,
  });
  return (
    <Sheet open={!!appointmentId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        className="w-full gap-0 overflow-y-auto p-5 text-sm sm:max-w-md"
        showCloseButton={false}
      >
        <SheetClose asChild>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-3 right-3 size-11 md:size-9"
            aria-label="Cerrar"
          >
            <X aria-hidden />
          </Button>
        </SheetClose>
        <SheetTitle className="pr-12 text-lg">
          {query.data ? fullName(query.data.patient) : 'Cita'}
        </SheetTitle>
        <SheetDescription>
          {query.data
            ? `${formatLongDate(query.data.startsAt, tz)}, ${formatTime(query.data.startsAt, tz)}–${formatTime(query.data.endsAt, tz)}`
            : 'Detalle de la cita'}
        </SheetDescription>
        <div className="mt-4">
          {appointmentId && (
            <QueryState query={query}>
              {(a) => <Detail key={a.id} appointment={a} tz={tz} onClose={onClose} />}
            </QueryState>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Line({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-1.5">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function Detail({
  appointment: a,
  tz,
  onClose,
}: {
  appointment: Appointment;
  tz: string;
  onClose: () => void;
}) {
  const actions = useAppointmentActions(a.id);
  const [rescheduling, setRescheduling] = useState(false);
  const [confirmNoShow, setConfirmNoShow] = useState(false);
  const [confirmRefund, setConfirmRefund] = useState(false);
  return (
    <div className="space-y-4">
      <StatusBadge status={a.status} />
      <dl className="tabular-nums">
        <Line term="Paciente">
          <Link
            className="font-medium underline underline-offset-4"
            to={`/panel/pacientes/${a.patient.id}`}
            onClick={onClose}
          >
            {fullName(a.patient)}
          </Link>
        </Line>
        <Line term="Teléfono">
          <a
            className="underline underline-offset-4"
            href={`tel:${a.patient.phone.replace(/\s/g, '')}`}
          >
            {a.patient.phone}
          </a>
        </Line>
        <Line term="Servicio">
          {a.service.name} · {formatDuration(a.durationMinutes)}
        </Line>
        <Line term="Profesional">{fullName(a.professional)}</Line>
        <Line term="Precio">{formatPrice(a.priceCents)}</Line>
        {a.payment && (
          <Line term="Pago">
            <PaymentBadge status={a.payment.status} />
            {a.payment.method && (
              <span className="ml-2">{PAYMENT_METHOD_LABEL[a.payment.method]}</span>
            )}
            {a.payment.paidAt && (
              <span className="block text-muted-foreground">
                {formatDateTime(a.payment.paidAt, tz)}
              </span>
            )}
          </Line>
        )}
        {a.service.preparation && <Line term="Preparación">{a.service.preparation}</Line>}
        {a.cancelledAt && <Line term="Cancelada">{formatDateTime(a.cancelledAt, tz)}</Line>}
        {a.cancelReason && <Line term="Motivo">{a.cancelReason}</Line>}
      </dl>
      <AppointmentActions
        key={a.status}
        appointment={a}
        pending={actions.pending}
        onCancel={(reason) => actions.cancel(reason)}
        onReschedule={() => setRescheduling(true)}
        onComplete={actions.complete}
        onNoShow={() => setConfirmNoShow(true)}
        onPayment={actions.pay}
        onRefund={() => setConfirmRefund(true)}
      />
      <ConfirmDialog
        open={confirmRefund}
        title="Anotar devolución"
        description={`Confirma que ya has devuelto ${formatPrice(a.payment?.amountCents ?? 0)} a ${fullName(a.patient)}. PodoCare solo lo anota: no mueve dinero.`}
        confirmLabel="Anotar devolución"
        pending={actions.pending}
        onCancel={() => setConfirmRefund(false)}
        onConfirm={() => {
          actions.refund();
          setConfirmRefund(false);
        }}
      />
      {rescheduling && (
        <RescheduleDialog appointment={a} tz={tz} onClose={() => setRescheduling(false)} />
      )}
      <ConfirmDialog
        open={confirmNoShow}
        title="Marcar que no asistió"
        description={`${fullName(a.patient)} no acudió a la cita de las ${formatTime(a.startsAt, tz)}.`}
        confirmLabel="Marcar que no asistió"
        pending={actions.pending}
        onCancel={() => setConfirmNoShow(false)}
        onConfirm={() => {
          actions.noShow();
          setConfirmNoShow(false);
        }}
      />
    </div>
  );
}
