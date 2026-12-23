import {
  formatLongDate,
  formatPrice,
  formatShortDate,
  formatTime,
  fullName,
  type Appointment,
  type PublicClinic,
} from '@podocare/contracts';
import { CalendarPlus } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { buildIcs, downloadFile } from '../ics';
import { tall } from '../ui';

interface Props {
  appointment: Appointment;
  clinic: PublicClinic;
  onCancel: () => void;
  onReschedule: () => void;
}

/** Explica con la política de la clínica por qué falta un botón. */
function policyNotice({ permissions }: Appointment, clinic: PublicClinic) {
  const { canCancel, canReschedule } = permissions;
  if (canCancel && canReschedule) return null;
  const rules = [
    !canReschedule && `cambiarla hasta ${clinic.rescheduleNoticeHours} horas antes`,
    !canCancel && `cancelarla hasta ${clinic.cancellationNoticeHours} horas antes`,
  ]
    .filter(Boolean)
    .join(' y ');
  return `Online solo se puede ${rules}. Si lo necesitas, llámanos al ${clinic.phone}.`;
}

export function UpcomingAppointment({ appointment: a, clinic, onCancel, onReschedule }: Props) {
  const notice = policyNotice(a, clinic);
  return (
    <li className="rounded-lg border bg-card p-5">
      <p className="text-2xl font-semibold tracking-tight tabular-nums">
        {formatLongDate(a.startsAt, clinic.timezone)}, {formatTime(a.startsAt, clinic.timezone)}
      </p>
      <p className="mt-2 font-medium">{a.service.name}</p>
      <p className="text-muted-foreground">
        {fullName(a.professional)} · {formatPrice(a.priceCents)}
      </p>
      {a.service.preparation && (
        <p className="mt-3">
          <strong>Antes de venir:</strong> {a.service.preparation}
        </p>
      )}
      {notice && <p className="mt-3 rounded-md bg-warning-soft px-3 py-2 text-warning">{notice}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {a.permissions.canReschedule && (
          <Button variant="outline" className={cn(tall, 'border-input')} onClick={onReschedule}>
            Cambiar fecha
          </Button>
        )}
        {a.permissions.canCancel && (
          <Button
            variant="outline"
            className={cn(
              tall,
              'border-input text-destructive hover:bg-destructive-soft hover:text-destructive',
            )}
            onClick={onCancel}
          >
            Cancelar cita
          </Button>
        )}
        <Button
          variant="ghost"
          className={tall}
          onClick={() =>
            downloadFile('cita-podocare.ics', buildIcs(a, clinic), 'text/calendar;charset=utf-8')
          }
        >
          <CalendarPlus aria-hidden />
          Añadir al calendario
        </Button>
      </div>
    </li>
  );
}

export function PastAppointment({
  appointment: a,
  clinic,
}: {
  appointment: Appointment;
  clinic: PublicClinic;
}) {
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="font-medium tabular-nums">
          {formatShortDate(a.startsAt, clinic.timezone)}, {formatTime(a.startsAt, clinic.timezone)}
        </p>
        <StatusBadge status={a.status} />
      </div>
      <p>{a.service.name}</p>
      <p className="text-muted-foreground">
        {fullName(a.professional)} · {formatPrice(a.priceCents)}
      </p>
      {a.cancelReason && <p className="text-muted-foreground">Motivo: {a.cancelReason}</p>}
    </li>
  );
}
