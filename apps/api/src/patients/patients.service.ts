import { Injectable } from '@nestjs/common';
import type { Paginated, PatientDetail, PatientSummary } from '@podocare/contracts';
import type { Actor } from '../common/access';
import { audit } from '../common/audit';
import { AppError, notFound } from '../common/errors';
import { PrismaService } from '../common/prisma.service';
import type { Patient, Prisma } from '../generated/prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import type {
  CreatePatientDto,
  PatientQueryDto,
  UpdateMyProfileDto,
  UpdatePatientDto,
} from './patients.dto';

@Injectable()
export class PatientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(actor: Actor, q: PatientQueryDto): Promise<Paginated<PatientSummary>> {
    const terms = q.search?.split(/\s+/).filter(Boolean) ?? [];
    const where: Prisma.PatientWhereInput = {
      AND: [
        this.scope(actor),
        ...terms.map((t) => ({
          OR: (['firstName', 'lastName', 'email', 'phone'] as const).map((f) => ({
            [f]: { contains: t, mode: 'insensitive' as const },
          })),
        })),
      ],
    };
    const [total, rows] = await Promise.all([
      this.prisma.patient.count({ where }),
      this.prisma.patient.findMany({
        where,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
    ]);
    return { items: await this.summarize(actor, rows), total, page: q.page, pageSize: q.pageSize };
  }

  async get(actor: Actor, id: string): Promise<PatientDetail> {
    const patient = await this.prisma.patient.findFirst({
      where: { AND: [{ id }, this.scope(actor)] },
    });
    if (!patient) throw notFound('Paciente');
    // La normativa española pide poder saber quién ha consultado una ficha.
    await audit(this.prisma, actor, 'patient.view', 'Patient', id);
    return this.detail(actor, patient);
  }

  async create(actor: Actor, dto: CreatePatientDto) {
    return this.prisma.$transaction(async (tx) => {
      const patient = await tx.patient.create({ data: { ...dto, clinicId: actor.clinicId } });
      await audit(tx, actor, 'patient.create', 'Patient', patient.id);
      return this.detail(actor, patient);
    });
  }

  async update(actor: Actor, id: string, dto: UpdatePatientDto) {
    const existing = await this.prisma.patient.findFirst({
      where: { AND: [{ id }, this.scope(actor)] },
    });
    if (!existing) throw notFound('Paciente');
    if (existing.userId && dto.email !== undefined && dto.email !== existing.email)
      throw new AppError(
        400,
        'EMAIL_MANAGED',
        'Este paciente tiene cuenta: su correo de acceso no se cambia desde aquí',
      );
    return this.prisma.$transaction(async (tx) => {
      const patient = await tx.patient.update({ where: { id }, data: dto });
      if (patient.userId)
        await tx.user.update({
          where: { id: patient.userId },
          data: { firstName: patient.firstName, lastName: patient.lastName },
        });
      await audit(tx, actor, 'patient.update', 'Patient', id, { fields: Object.keys(dto) });
      return this.detail(actor, patient);
    });
  }

  async updateMine(actor: Actor, dto: UpdateMyProfileDto) {
    const { phone: _phone, ...name } = dto;
    await this.prisma.$transaction([
      this.prisma.patient.update({ where: { userId: actor.userId }, data: dto }),
      this.prisma.user.update({ where: { id: actor.userId }, data: name }),
    ]);
  }

  /** Derecho de acceso y portabilidad: todo lo que se guarda del paciente. */
  async exportMine(actor: Actor) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: actor.userId },
      select: {
        email: true,
        firstName: true,
        lastName: true,
        createdAt: true,
        termsAcceptedAt: true,
        lastLoginAt: true,
        emailEnabled: true,
        pushEnabled: true,
        remindersEnabled: true,
        announcementsEnabled: true,
        patient: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            adminNotes: true,
            createdAt: true,
            appointments: {
              select: {
                startsAt: true,
                endsAt: true,
                status: true,
                priceCents: true,
                cancelReason: true,
                service: { select: { name: true } },
                payment: { select: { status: true, method: true, paidAt: true } },
              },
              orderBy: { startsAt: 'desc' },
            },
          },
        },
        notifications: {
          select: { type: true, channel: true, title: true, body: true, sentAt: true },
        },
      },
    });
    return { exportedAt: new Date().toISOString(), ...user };
  }

  /** Cancela lo pendiente, borra el usuario y deja las citas pasadas sin datos personales para la contabilidad. */
  async anonymize(actor: Actor) {
    const id = actor.patientId;
    if (!id) throw notFound('Paciente');
    await this.prisma.$transaction(async (tx) => {
      const upcoming = await tx.appointment.findMany({
        where: { patientId: id, status: 'CONFIRMED', startsAt: { gt: new Date() } },
        select: { id: true },
      });
      for (const a of upcoming) {
        await tx.appointment.update({
          where: { id: a.id },
          data: { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: 'Cuenta eliminada' },
        });
        await this.notifications.appointmentChanged(tx, a.id, 'APPOINTMENT_CANCELLED');
      }
      await audit(tx, actor, 'patient.anonymize', 'Patient', id);
      await tx.appointment.updateMany({ where: { patientId: id }, data: { cancelReason: null } });
      await tx.notification.deleteMany({ where: { appointment: { patientId: id } } });
      await tx.patient.update({
        where: { id },
        data: {
          firstName: 'Paciente',
          lastName: 'eliminado',
          email: null,
          phone: '',
          adminNotes: null,
          anonymizedAt: new Date(),
        },
      });
      await tx.user.delete({ where: { id: actor.userId } });
    });
  }

  private async summarize(actor: Actor, patients: Patient[]): Promise<PatientSummary[]> {
    const base: Prisma.AppointmentWhereInput = {
      patientId: { in: patients.map((p) => p.id) },
      ...(actor.role === 'PODIATRIST' && { professionalId: actor.professionalId ?? undefined }),
    };
    const [all, past, next] = await Promise.all([
      this.prisma.appointment.groupBy({ by: ['patientId'], where: base, _count: true }),
      this.prisma.appointment.groupBy({
        by: ['patientId'],
        where: { ...base, status: 'COMPLETED' },
        _max: { startsAt: true },
      }),
      this.prisma.appointment.groupBy({
        by: ['patientId'],
        where: { ...base, status: 'CONFIRMED', startsAt: { gt: new Date() } },
        _min: { startsAt: true },
      }),
    ]);
    return patients.map((p) => ({
      id: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
      email: p.email,
      phone: p.phone,
      createdAt: p.createdAt.toISOString(),
      hasAccount: p.userId !== null,
      appointmentCount: all.find((x) => x.patientId === p.id)?._count ?? 0,
      lastVisitAt: past.find((x) => x.patientId === p.id)?._max.startsAt?.toISOString() ?? null,
      nextAppointmentAt:
        next.find((x) => x.patientId === p.id)?._min.startsAt?.toISOString() ?? null,
    }));
  }

  private async detail(actor: Actor, patient: Patient): Promise<PatientDetail> {
    const [summary] = await this.summarize(actor, [patient]);
    const byStatus = await this.prisma.appointment.groupBy({
      by: ['status'],
      where: {
        patientId: patient.id,
        ...(actor.role === 'PODIATRIST' && { professionalId: actor.professionalId ?? undefined }),
      },
      _count: true,
    });
    const count = (s: string) => byStatus.find((b) => b.status === s)?._count ?? 0;
    return {
      ...summary!,
      adminNotes: actor.role === 'PODIATRIST' ? null : patient.adminNotes,
      noShowCount: count('NO_SHOW'),
      cancelledCount: count('CANCELLED'),
    };
  }

  /** Podología solo ve a los pacientes que tienen o han tenido cita en su agenda. */
  private scope(actor: Actor): Prisma.PatientWhereInput {
    return {
      clinicId: actor.clinicId,
      anonymizedAt: null,
      ...(actor.role === 'PODIATRIST' && {
        appointments: {
          some: { professionalId: actor.professionalId ?? '00000000-0000-0000-0000-000000000000' },
        },
      }),
    };
  }
}
