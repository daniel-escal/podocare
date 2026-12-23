import { Injectable } from '@nestjs/common';
import type { Appointment, Paginated } from '@podocare/contracts';
import type { Actor } from '../common/access';
import { audit } from '../common/audit';
import { AppError, conflict, forbidden, hasPgCode, notFound } from '../common/errors';
import { PrismaService, type Tx } from '../common/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { AvailabilityService } from '../scheduling/availability.service';
import { lockClinic, lockPatient, lockProfessionals } from '../scheduling/locks';
import { dayRange, localDate } from '../scheduling/schedule';
import {
  appointmentInclude,
  appointmentPermissions,
  toAppointment,
  type AppointmentRow,
} from './appointment.mapper';
import type {
  AppointmentQueryDto,
  CreateAppointmentDto,
  RecordPaymentDto,
  RescheduleDto,
} from './appointments.dto';

const slotTaken = () => conflict('SLOT_TAKEN', 'Ese hueco ya no está disponible. Elige otra hora.');

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availability: AvailabilityService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(actor: Actor, q: AppointmentQueryDto): Promise<Paginated<Appointment>> {
    const where: Prisma.AppointmentWhereInput = {
      AND: [
        this.scope(actor),
        {
          ...(q.professionalId && { professionalId: q.professionalId }),
          ...(q.patientId && { patientId: q.patientId }),
          ...(q.status && { status: q.status }),
          ...((q.from || q.to) && {
            startsAt: {
              ...(q.from && { gte: new Date(q.from) }),
              ...(q.to && { lt: new Date(q.to) }),
            },
          }),
        },
      ],
    };
    const [total, rows] = await Promise.all([
      this.prisma.appointment.count({ where }),
      this.prisma.appointment.findMany({
        where,
        include: appointmentInclude,
        orderBy: [{ startsAt: q.order }, { id: 'asc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
    ]);
    return {
      items: rows.map((r) => toAppointment(r, actor)),
      total,
      page: q.page,
      pageSize: q.pageSize,
    };
  }

  async get(actor: Actor, id: string) {
    return toAppointment(await this.load(this.prisma, actor, id), actor);
  }

  async create(actor: Actor, dto: CreateAppointmentDto): Promise<Appointment> {
    const asStaff = actor.role !== 'PATIENT';
    const patientId = asStaff ? dto.patientId : actor.patientId;
    if (!patientId) throw new AppError(400, 'PATIENT_REQUIRED', 'Elige un paciente');
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, clinicId: actor.clinicId, anonymizedAt: null },
      select: { id: true },
    });
    if (!patient) throw notFound('Paciente');

    const startsAt = new Date(dto.startsAt);
    const candidates = dto.professionalId
      ? [dto.professionalId]
      : await this.freeProfessionals(actor, dto.serviceId, startsAt, asStaff);
    for (const professionalId of candidates) {
      try {
        return await this.book(actor, {
          patientId,
          professionalId,
          serviceId: dto.serviceId,
          startsAt,
          asStaff,
        });
      } catch (e) {
        // Con «primero disponible», si alguien se adelanta con este profesional se prueba el siguiente.
        if (!(e instanceof AppError && e.code === 'SLOT_TAKEN')) throw e;
      }
    }
    throw slotTaken();
  }

  /** Profesionales libres a esa hora, primero quien menos citas tiene ese día. */
  private async freeProfessionals(
    actor: Actor,
    serviceId: string,
    startsAt: Date,
    asStaff: boolean,
  ) {
    const { timezone } = await this.prisma.clinic.findUniqueOrThrow({
      where: { id: actor.clinicId },
      select: { timezone: true },
    });
    const date = localDate(startsAt, timezone);
    const { slots } = await this.availability.slotsByProfessional({
      clinicId: actor.clinicId,
      serviceId,
      from: date,
      to: date,
      asStaff,
    });
    const free = [...slots]
      .filter(([, days]) => days.get(date)?.includes(startsAt.getTime()))
      .map(([id]) => id);
    const { start, end } = dayRange(date, date, timezone);
    const load = await this.prisma.appointment.groupBy({
      by: ['professionalId'],
      where: {
        professionalId: { in: free },
        status: { not: 'CANCELLED' },
        startsAt: { gte: start, lt: end },
      },
      _count: true,
    });
    const count = new Map(load.map((l) => [l.professionalId, l._count]));
    return free.sort((a, b) => (count.get(a) ?? 0) - (count.get(b) ?? 0));
  }

  private book(
    actor: Actor,
    b: {
      patientId: string;
      professionalId: string;
      serviceId: string;
      startsAt: Date;
      asStaff: boolean;
    },
  ) {
    return this.exclusive(async (tx) => {
      await lockClinic(tx, actor.clinicId, 'share');
      await lockProfessionals(tx, [b.professionalId]);
      await lockPatient(tx, b.patientId);
      const { service, clinic, ...times } = await this.assertSlot(tx, actor, b);
      if (!b.asStaff) {
        const active = await tx.appointment.count({
          where: { patientId: b.patientId, status: 'CONFIRMED', startsAt: { gt: new Date() } },
        });
        if (active >= clinic.maxActiveAppointments)
          throw conflict(
            'TOO_MANY_APPOINTMENTS',
            `Puedes tener como máximo ${clinic.maxActiveAppointments} citas pendientes`,
          );
      }
      await this.assertPatientFree(tx, b.patientId, times.startsAt, times.endsAt);
      const row = await tx.appointment.create({
        data: {
          clinicId: actor.clinicId,
          patientId: b.patientId,
          professionalId: b.professionalId,
          serviceId: b.serviceId,
          ...times,
          priceCents: service.priceCents,
          durationMinutes: service.durationMinutes,
          createdByUserId: actor.userId,
          payment: { create: { amountCents: service.priceCents } },
        },
        include: appointmentInclude,
      });
      await this.notifications.appointmentChanged(tx, row.id, 'APPOINTMENT_CONFIRMED');
      await audit(tx, actor, 'appointment.create', 'Appointment', row.id);
      return toAppointment(row, actor);
    });
  }

  async reschedule(actor: Actor, id: string, dto: RescheduleDto): Promise<Appointment> {
    const seen = await this.load(this.prisma, actor, id);
    const professionalId = dto.professionalId ?? seen.professionalId;
    return this.exclusive(async (tx) => {
      await lockClinic(tx, actor.clinicId, 'share');
      await lockProfessionals(tx, [seen.professionalId, professionalId]);
      await lockPatient(tx, seen.patientId);
      const current = await this.load(tx, actor, id);
      if (current.professionalId !== seen.professionalId)
        throw conflict('STALE', 'La cita ha cambiado. Actualiza e inténtalo de nuevo.');
      this.assertAllowed(
        current,
        actor,
        'canReschedule',
        `Los cambios se admiten hasta ${current.clinic.rescheduleNoticeHours} horas antes`,
      );
      const {
        service: _s,
        clinic: _c,
        ...times
      } = await this.assertSlot(tx, actor, {
        professionalId,
        serviceId: current.serviceId,
        startsAt: new Date(dto.startsAt),
        asStaff: actor.role !== 'PATIENT',
        excludeAppointmentId: id,
      });
      await this.assertPatientFree(tx, current.patientId, times.startsAt, times.endsAt, id);
      const row = await tx.appointment.update({
        where: { id },
        data: { ...times, professionalId },
        include: appointmentInclude,
      });
      await this.notifications.appointmentChanged(tx, id, 'APPOINTMENT_RESCHEDULED');
      await audit(tx, actor, 'appointment.reschedule', 'Appointment', id, {
        from: current.startsAt.toISOString(),
        to: times.startsAt.toISOString(),
      });
      return toAppointment(row, actor);
    });
  }

  async cancel(actor: Actor, id: string, reason?: string | null) {
    return this.transition(actor, id, async (tx, current) => {
      this.assertAllowed(
        current,
        actor,
        'canCancel',
        `Las cancelaciones se admiten hasta ${current.clinic.cancellationNoticeHours} horas antes. Llama a la clínica.`,
      );
      await tx.appointment.update({
        where: { id },
        data: { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: reason || null },
      });
      await this.notifications.appointmentChanged(tx, id, 'APPOINTMENT_CANCELLED');
      await audit(tx, actor, 'appointment.cancel', 'Appointment', id);
    });
  }

  async complete(actor: Actor, id: string) {
    return this.transition(actor, id, async (tx, current) => {
      this.assertAllowed(
        current,
        actor,
        'canComplete',
        'Solo se puede completar una cita que ya ha empezado',
      );
      await tx.appointment.update({ where: { id }, data: { status: 'COMPLETED' } });
      await audit(tx, actor, 'appointment.complete', 'Appointment', id);
    });
  }

  async noShow(actor: Actor, id: string) {
    return this.transition(actor, id, async (tx, current) => {
      this.assertAllowed(
        current,
        actor,
        'canMarkNoShow',
        'Solo se puede marcar en una cita que ya ha empezado y no está pagada',
      );
      await tx.appointment.update({ where: { id }, data: { status: 'NO_SHOW' } });
      await audit(tx, actor, 'appointment.no_show', 'Appointment', id);
    });
  }

  async recordPayment(actor: Actor, id: string, dto: RecordPaymentDto) {
    return this.transition(actor, id, async (tx, current) => {
      this.assertAllowed(
        current,
        actor,
        'canRecordPayment',
        'Esta cita no tiene un pago pendiente',
      );
      await tx.payment.update({
        where: { appointmentId: id },
        data: {
          status: 'PAID',
          method: dto.method,
          paidAt: new Date(),
          recordedByUserId: actor.userId,
        },
      });
      await audit(tx, actor, 'payment.record', 'Appointment', id, { method: dto.method });
    });
  }

  /** Anota que el personal ha devuelto el dinero. No mueve fondos. */
  async refund(actor: Actor, id: string) {
    return this.transition(actor, id, async (tx, current) => {
      this.assertAllowed(current, actor, 'canRefund', 'Esta cita no tiene un pago que devolver');
      await tx.payment.update({ where: { appointmentId: id }, data: { status: 'REFUNDED' } });
      await audit(tx, actor, 'payment.refund', 'Appointment', id);
    });
  }

  /** Bloquea la cita para que dos cambios de estado simultáneos se apliquen uno detrás de otro. */
  private transition(
    actor: Actor,
    id: string,
    apply: (tx: Tx, current: AppointmentRow) => Promise<void>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Appointment" WHERE id = ${id}::uuid FOR UPDATE`;
      await apply(tx, await this.load(tx, actor, id));
      return toAppointment(await this.load(tx, actor, id), actor);
    });
  }

  private async exclusive<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(fn, { maxWait: 10_000, timeout: 15_000 });
    } catch (e) {
      if (hasPgCode(e, '23P01')) throw slotTaken();
      throw e;
    }
  }

  private async assertSlot(
    tx: Tx,
    actor: Actor,
    b: {
      professionalId: string;
      serviceId: string;
      startsAt: Date;
      asStaff: boolean;
      excludeAppointmentId?: string;
    },
  ) {
    const { timezone } = await tx.clinic.findUniqueOrThrow({
      where: { id: actor.clinicId },
      select: { timezone: true },
    });
    const date = localDate(b.startsAt, timezone);
    const { slots, service, clinic } = await this.availability.slotsByProfessional(
      { ...b, clinicId: actor.clinicId, from: date, to: date },
      tx,
    );
    if (!slots.get(b.professionalId)?.get(date)?.includes(b.startsAt.getTime())) throw slotTaken();
    const endsAt = new Date(b.startsAt.getTime() + service.durationMinutes * 60_000);
    return {
      service,
      clinic,
      startsAt: b.startsAt,
      endsAt,
      blockedUntil: new Date(endsAt.getTime() + service.bufferMinutes * 60_000),
    };
  }

  private async assertPatientFree(
    tx: Tx,
    patientId: string,
    startsAt: Date,
    endsAt: Date,
    exceptId?: string,
  ) {
    const clash = await tx.appointment.findFirst({
      where: {
        patientId,
        status: { not: 'CANCELLED' },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
        ...(exceptId && { id: { not: exceptId } }),
      },
      select: { id: true },
    });
    if (clash) throw conflict('PATIENT_BUSY', 'Ya hay otra cita del paciente a esa hora');
  }

  private assertAllowed(
    row: AppointmentRow,
    actor: Actor,
    permission: keyof Appointment['permissions'],
    message: string,
  ) {
    if (appointmentPermissions(row, actor)[permission]) return;
    if (
      (actor.role === 'PATIENT' && !['canCancel', 'canReschedule'].includes(permission)) ||
      (actor.role === 'PODIATRIST' && !['canComplete', 'canMarkNoShow'].includes(permission))
    )
      throw forbidden();
    if (row.status === 'CANCELLED') throw conflict('INVALID_STATE', 'La cita está cancelada');
    throw conflict('NOT_ALLOWED', message);
  }

  private async load(tx: Tx, actor: Actor, id: string) {
    const row = await tx.appointment.findFirst({
      where: { AND: [{ id }, this.scope(actor)] },
      include: appointmentInclude,
    });
    if (!row) throw notFound('Cita');
    return row;
  }

  /** Qué citas existen para cada rol. Una cita ajena responde 404, no 403, para no revelar que existe. */
  private scope(actor: Actor): Prisma.AppointmentWhereInput {
    const nobody = '00000000-0000-0000-0000-000000000000';
    return {
      clinicId: actor.clinicId,
      ...(actor.role === 'PATIENT' && { patientId: actor.patientId ?? nobody }),
      ...(actor.role === 'PODIATRIST' && { professionalId: actor.professionalId ?? nobody }),
    };
  }
}
