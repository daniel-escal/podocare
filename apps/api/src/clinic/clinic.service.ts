import { Injectable } from '@nestjs/common';
import type { AuditEntry, ClinicSettings, Closure, PublicClinic } from '@podocare/contracts';
import type { Actor } from '../common/access';
import { audit } from '../common/audit';
import { conflict, notFound } from '../common/errors';
import { PrismaService } from '../common/prisma.service';
import { config } from '../config';
import type { ClinicClosure } from '../generated/prisma/client';
import { lockClinic } from '../scheduling/locks';
import { dateOnly, dayRange } from '../scheduling/schedule';
import type { CreateClosureDto, UpdateClinicDto, WeeklyHoursDto } from './clinic.dto';

const toClosure = (c: ClinicClosure): Closure => ({
  id: c.id,
  startDate: dateOnly(c.startDate),
  endDate: dateOnly(c.endDate),
  reason: c.reason,
});

@Injectable()
export class ClinicService {
  constructor(private readonly prisma: PrismaService) {}

  /** Clínica de las rutas públicas. Con varias, aquí se resolvería por dominio o por slug. */
  async defaultId() {
    const clinic = await this.prisma.clinic.findUniqueOrThrow({
      where: { slug: config.CLINIC_SLUG },
      select: { id: true },
    });
    return clinic.id;
  }

  async publicInfo(): Promise<PublicClinic> {
    const s = await this.settings(await this.defaultId());
    const {
      slotIntervalMinutes: _1,
      maxActiveAppointments: _2,
      reminderHoursBefore: _3,
      emailEnabled: _4,
      pushEnabled: _5,
      remindersEnabled: _6,
      ...info
    } = s;
    return info;
  }

  async settings(clinicId: string): Promise<ClinicSettings> {
    const c = await this.prisma.clinic.findUniqueOrThrow({
      where: { id: clinicId },
      include: {
        openingHours: {
          orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }],
          select: { weekday: true, startMinute: true, endMinute: true },
        },
        closures: {
          where: { endDate: { gte: new Date(Date.now() - 86_400_000) } },
          orderBy: { startDate: 'asc' },
        },
      },
    });
    const { slug: _slug, createdAt: _c, updatedAt: _u, closures, ...rest } = c;
    return { ...rest, closures: closures.map(toClosure) };
  }

  async update(actor: Actor, dto: UpdateClinicDto) {
    await this.prisma.$transaction(async (tx) => {
      await tx.clinic.update({ where: { id: actor.clinicId }, data: dto });
      await audit(tx, actor, 'clinic.update', 'Clinic', actor.clinicId, {
        fields: Object.keys(dto),
      });
    });
    return this.settings(actor.clinicId);
  }

  async setOpeningHours(actor: Actor, dto: WeeklyHoursDto) {
    await this.prisma.$transaction(async (tx) => {
      await lockClinic(tx, actor.clinicId, 'update');
      await tx.clinicOpeningHours.deleteMany({ where: { clinicId: actor.clinicId } });
      await tx.clinicOpeningHours.createMany({
        data: dto.ranges.map((r) => ({ ...r, clinicId: actor.clinicId })),
      });
      await audit(tx, actor, 'clinic.opening_hours', 'Clinic', actor.clinicId);
    });
    return this.settings(actor.clinicId);
  }

  async addClosure(actor: Actor, dto: CreateClosureDto): Promise<Closure> {
    return this.prisma.$transaction(async (tx) => {
      // Las reservas toman este bloqueo en modo compartido: ninguna puede colarse mientras se comprueba.
      await lockClinic(tx, actor.clinicId, 'update');
      const { timezone } = await tx.clinic.findUniqueOrThrow({
        where: { id: actor.clinicId },
        select: { timezone: true },
      });
      const { start, end } = dayRange(dto.startDate, dto.endDate, timezone);
      const affected = await tx.appointment.count({
        where: { clinicId: actor.clinicId, status: 'CONFIRMED', startsAt: { gte: start, lt: end } },
      });
      if (affected)
        throw conflict(
          'HAS_APPOINTMENTS',
          `Hay ${affected} cita(s) confirmada(s) en esas fechas. Cámbialas o cancélalas antes de cerrar.`,
        );
      const closure = await tx.clinicClosure.create({
        data: {
          clinicId: actor.clinicId,
          startDate: new Date(dto.startDate),
          endDate: new Date(dto.endDate),
          reason: dto.reason,
        },
      });
      await audit(tx, actor, 'clinic.closure_add', 'ClinicClosure', closure.id);
      return toClosure(closure);
    });
  }

  async removeClosure(actor: Actor, id: string) {
    const { count } = await this.prisma.clinicClosure.deleteMany({
      where: { id, clinicId: actor.clinicId },
    });
    if (!count) throw notFound('Cierre');
    await audit(this.prisma, actor, 'clinic.closure_remove', 'ClinicClosure', id);
  }

  async auditLog(actor: Actor): Promise<AuditEntry[]> {
    const rows = await this.prisma.auditLog.findMany({
      where: { clinicId: actor.clinicId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { actor: { select: { firstName: true, lastName: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      entity: r.entity,
      entityId: r.entityId,
      actorName: r.actor && `${r.actor.firstName} ${r.actor.lastName}`,
      createdAt: r.createdAt.toISOString(),
      meta: r.meta as Record<string, unknown> | null,
    }));
  }
}
