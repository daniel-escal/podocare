import type { Appointment, AppointmentStatus } from '@podocare/contracts';
import type { Actor } from '../common/access';
import type { Prisma } from '../generated/prisma/client';

export const appointmentInclude = {
  service: { select: { id: true, name: true, preparation: true } },
  professional: { select: { id: true, firstName: true, lastName: true, title: true, color: true } },
  patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
  payment: true,
  clinic: { select: { cancellationNoticeHours: true, rescheduleNoticeHours: true } },
} satisfies Prisma.AppointmentInclude;
export type AppointmentRow = Prisma.AppointmentGetPayload<{ include: typeof appointmentInclude }>;

const HOUR = 3_600_000;

/** Única fuente de verdad de qué puede hacer cada rol con una cita: la usan la respuesta y cada acción. */
export function appointmentPermissions(
  a: {
    status: AppointmentStatus;
    startsAt: Date;
    professionalId: string;
    patientId: string;
    payment: { status: string } | null;
    clinic: AppointmentRow['clinic'];
  },
  actor: Pick<Actor, 'role' | 'patientId' | 'professionalId'>,
  now = Date.now(),
): Appointment['permissions'] {
  const desk = actor.role === 'ADMIN' || actor.role === 'RECEPTIONIST';
  const owner = actor.role === 'PATIENT' && actor.patientId === a.patientId;
  const attending =
    desk || (actor.role === 'PODIATRIST' && actor.professionalId === a.professionalId);
  const confirmed = a.status === 'CONFIRMED';
  const started = a.startsAt.getTime() <= now;
  const hoursLeft = (a.startsAt.getTime() - now) / HOUR;
  return {
    canCancel:
      confirmed && (desk || (owner && !started && hoursLeft >= a.clinic.cancellationNoticeHours)),
    canReschedule:
      confirmed && (desk || (owner && !started && hoursLeft >= a.clinic.rescheduleNoticeHours)),
    // Se permite pasar de «no asistió» a «completada» y al revés para corregir errores.
    canComplete: attending && started && (confirmed || a.status === 'NO_SHOW'),
    canMarkNoShow:
      attending &&
      started &&
      (confirmed || a.status === 'COMPLETED') &&
      a.payment?.status !== 'PAID',
    canRecordPayment:
      desk && a.payment?.status === 'PENDING' && (confirmed || a.status === 'COMPLETED'),
    canRefund: desk && a.payment?.status === 'PAID',
  };
}

export function toAppointment(a: AppointmentRow, actor: Actor): Appointment {
  return {
    id: a.id,
    startsAt: a.startsAt.toISOString(),
    endsAt: a.endsAt.toISOString(),
    status: a.status,
    priceCents: a.priceCents,
    durationMinutes: a.durationMinutes,
    service: a.service,
    professional: a.professional,
    patient: a.patient,
    payment: a.payment && {
      status: a.payment.status,
      amountCents: a.payment.amountCents,
      method: a.payment.method,
      paidAt: a.payment.paidAt?.toISOString() ?? null,
    },
    cancelReason: a.cancelReason,
    cancelledAt: a.cancelledAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
    permissions: appointmentPermissions(a, actor),
  };
}
