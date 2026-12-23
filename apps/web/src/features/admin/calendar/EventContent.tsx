import type { EventContentArg } from '@fullcalendar/core';
import { APPOINTMENT_STATUS_LABEL, type Appointment } from '@podocare/contracts';
import { STATUS_STYLE } from '@/components/StatusBadge';

/** Icono y texto además del color: el estado no depende solo de él. */
export function EventContent({ event, timeText, view }: EventContentArg) {
  const appointment = event.extendedProps.appointment as Appointment | undefined;
  if (!appointment) return <span className="bloqueo-titulo">{event.title}</span>;
  const Icon = STATUS_STYLE[appointment.status].icon;
  const month = view.type === 'dayGridMonth';
  return (
    <div
      className="cita-contenido"
      title={`${timeText} ${event.title} · ${appointment.service.name} · ${APPOINTMENT_STATUS_LABEL[appointment.status]}`}
    >
      <span className="cita-linea">
        <Icon className="size-3 shrink-0" aria-hidden />
        <span className="sr-only">{APPOINTMENT_STATUS_LABEL[appointment.status]}.</span>
        <span className="tabular-nums">{timeText.slice(0, 5)}</span>
        <span className="cita-nombre">{event.title}</span>
      </span>
      {!month && <span className="cita-servicio">{appointment.service.name}</span>}
    </div>
  );
}
