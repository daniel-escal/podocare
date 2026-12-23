import { Injectable } from '@nestjs/common';
import type { AvailabilityException, Professional, ProfessionalDetail } from '@podocare/contracts';
import type { WeeklyHoursDto } from '../clinic/clinic.dto';
import type { Actor } from '../common/access';
import { audit } from '../common/audit';
import { AppError, conflict, forbidden, notFound } from '../common/errors';
import { PrismaService, type Tx } from '../common/prisma.service';
import type { AvailabilityException as ExceptionRow, Prisma } from '../generated/prisma/client';
import { lockProfessionals } from '../scheduling/locks';
import type {
  CreateExceptionDto,
  CreateProfessionalDto,
  ExceptionQueryDto,
  UpdateProfessionalDto,
} from './professionals.dto';

const include = {
  services: { select: { serviceId: true } },
  workingHours: {
    select: { weekday: true, startMinute: true, endMinute: true },
    orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }],
  },
} satisfies Prisma.ProfessionalInclude;
type Row = Prisma.ProfessionalGetPayload<{ include: typeof include }>;

const toPublic = (p: Row): Professional => ({
  id: p.id,
  firstName: p.firstName,
  lastName: p.lastName,
  title: p.title,
  bio: p.bio,
  color: p.color,
  isActive: p.isActive,
  serviceIds: p.services.map((s) => s.serviceId),
});
const toDetail = (p: Row): ProfessionalDetail => ({
  ...toPublic(p),
  licenseNumber: p.licenseNumber,
  canManageAvailability: p.canManageAvailability,
  userId: p.userId,
  workingHours: p.workingHours,
});
const toException = (e: ExceptionRow): AvailabilityException => ({
  id: e.id,
  professionalId: e.professionalId,
  startsAt: e.startsAt.toISOString(),
  endsAt: e.endsAt.toISOString(),
  kind: e.kind,
  reason: e.reason,
});

@Injectable()
export class ProfessionalsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic(clinicId: string) {
    return (
      await this.prisma.professional.findMany({
        where: { clinicId, isActive: true },
        include,
        orderBy: { firstName: 'asc' },
      })
    ).map(toPublic);
  }
  async listAll(actor: Actor) {
    return (
      await this.prisma.professional.findMany({
        where: { clinicId: actor.clinicId },
        include,
        orderBy: { firstName: 'asc' },
      })
    ).map(toDetail);
  }
  async get(actor: Actor, id: string) {
    this.assertOwn(actor, id);
    return toDetail(await this.load(this.prisma, actor, id));
  }

  async create(actor: Actor, { serviceIds, ...data }: CreateProfessionalDto) {
    return this.prisma.$transaction(async (tx) => {
      await this.assertServices(tx, actor.clinicId, serviceIds);
      const row = await tx.professional.create({
        data: {
          ...data,
          clinicId: actor.clinicId,
          services: { create: serviceIds.map((serviceId) => ({ serviceId })) },
        },
        include,
      });
      await audit(tx, actor, 'professional.create', 'Professional', row.id);
      return toDetail(row);
    });
  }

  async update(actor: Actor, id: string, { serviceIds, ...data }: UpdateProfessionalDto) {
    return this.prisma.$transaction(async (tx) => {
      await lockProfessionals(tx, [id]);
      await this.load(tx, actor, id);
      if (serviceIds) await this.assertServices(tx, actor.clinicId, serviceIds);
      const row = await tx.professional.update({
        where: { id },
        data: {
          ...data,
          ...(serviceIds && {
            services: { deleteMany: {}, create: serviceIds.map((serviceId) => ({ serviceId })) },
          }),
        },
        include,
      });
      await audit(tx, actor, 'professional.update', 'Professional', id, {
        fields: Object.keys({ ...data, ...(serviceIds && { serviceIds }) }),
      });
      return toDetail(row);
    });
  }

  /** Las citas ya reservadas se mantienen aunque queden fuera del horario nuevo. */
  async setWorkingHours(actor: Actor, id: string, { ranges }: WeeklyHoursDto) {
    this.assertManages(actor, id);
    return this.prisma.$transaction(async (tx) => {
      await lockProfessionals(tx, [id]);
      await this.load(tx, actor, id);
      await tx.workingHours.deleteMany({ where: { professionalId: id } });
      await tx.workingHours.createMany({ data: ranges.map((r) => ({ ...r, professionalId: id })) });
      await audit(tx, actor, 'professional.working_hours', 'Professional', id);
      return toDetail(await this.load(tx, actor, id));
    });
  }

  async exceptions(actor: Actor, q: ExceptionQueryDto) {
    const professionalId =
      actor.role === 'PODIATRIST'
        ? (actor.professionalId ?? '00000000-0000-0000-0000-000000000000')
        : q.professionalId;
    const rows = await this.prisma.availabilityException.findMany({
      where: {
        professional: { clinicId: actor.clinicId },
        ...(professionalId && { professionalId }),
        startsAt: { lt: new Date(q.to) },
        endsAt: { gt: new Date(q.from) },
      },
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(toException);
  }

  async addException(actor: Actor, id: string, dto: CreateExceptionDto) {
    this.assertManages(actor, id);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    return this.prisma.$transaction(async (tx) => {
      await lockProfessionals(tx, [id]);
      await this.load(tx, actor, id);
      const affected = await tx.appointment.count({
        where: {
          professionalId: id,
          status: 'CONFIRMED',
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      });
      if (affected)
        throw conflict(
          'HAS_APPOINTMENTS',
          `Hay ${affected} cita(s) confirmada(s) en ese periodo. Cámbialas o cancélalas antes de bloquearlo.`,
        );
      const row = await tx.availabilityException.create({
        data: { professionalId: id, startsAt, endsAt, kind: dto.kind, reason: dto.reason },
      });
      await audit(tx, actor, 'availability.block', 'AvailabilityException', row.id);
      return toException(row);
    });
  }

  async removeException(actor: Actor, exceptionId: string) {
    const row = await this.prisma.availabilityException.findFirst({
      where: { id: exceptionId, professional: { clinicId: actor.clinicId } },
    });
    if (!row) throw notFound('Bloqueo');
    this.assertManages(actor, row.professionalId);
    await this.prisma.availabilityException.deleteMany({ where: { id: exceptionId } });
    await audit(this.prisma, actor, 'availability.unblock', 'AvailabilityException', exceptionId);
  }

  private async load(tx: Tx, actor: Actor, id: string) {
    const row = await tx.professional.findFirst({
      where: { id, clinicId: actor.clinicId },
      include,
    });
    if (!row) throw notFound('Profesional');
    return row;
  }
  private assertOwn(actor: Actor, id: string) {
    if (actor.role === 'PODIATRIST' && actor.professionalId !== id) throw forbidden();
  }
  private assertManages(actor: Actor, id: string) {
    this.assertOwn(actor, id);
    if (actor.role === 'PODIATRIST' && !actor.canManageAvailability)
      throw forbidden('Pide a administración que cambie tu disponibilidad');
  }
  private async assertServices(tx: Tx, clinicId: string, ids: string[]) {
    if (
      new Set(ids).size !== ids.length ||
      (await tx.service.count({ where: { id: { in: ids }, clinicId } })) !== ids.length
    )
      throw new AppError(400, 'VALIDATION', 'Alguno de los servicios no existe');
  }
}
