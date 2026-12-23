import { Injectable } from '@nestjs/common';
import type {
  NotificationList,
  NotificationPreferences,
  NotificationType,
} from '@podocare/contracts';
import { DateTime } from 'luxon';
import type { Actor } from '../common/access';
import { audit } from '../common/audit';
import { notFound } from '../common/errors';
import { PrismaService, type Tx } from '../common/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import type { AnnouncementDto, PreferencesDto, PushTokenDto } from './notifications.dto';

type AppointmentEvent = Exclude<NotificationType, 'ANNOUNCEMENT' | 'APPOINTMENT_REMINDER'>;
const TITLES: Record<AppointmentEvent | 'APPOINTMENT_REMINDER', string> = {
  APPOINTMENT_CONFIRMED: 'Cita confirmada',
  APPOINTMENT_CANCELLED: 'Cita cancelada',
  APPOINTMENT_RESCHEDULED: 'Cita cambiada',
  APPOINTMENT_REMINDER: 'Recordatorio de cita',
};

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Escribe los avisos en la transacción de la cita: o se guardan los dos o ninguno. */
  async appointmentChanged(tx: Tx, appointmentId: string, type: AppointmentEvent) {
    const a = await tx.appointment.findUniqueOrThrow({
      where: { id: appointmentId },
      include: {
        clinic: true,
        service: true,
        professional: true,
        patient: { include: { user: true } },
      },
    });
    if (type !== 'APPOINTMENT_CONFIRMED') {
      await tx.notification.updateMany({
        where: { appointmentId, type: 'APPOINTMENT_REMINDER', status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });
      await tx.notification.deleteMany({
        where: {
          appointmentId,
          type: 'APPOINTMENT_REMINDER',
          channel: 'IN_APP',
          scheduledFor: { gt: new Date() },
        },
      });
    }
    const { clinic, patient } = a;
    const user = patient.user;
    const when = DateTime.fromJSDate(a.startsAt, { zone: clinic.timezone })
      .setLocale('es')
      .toFormat("cccc d 'de' LLLL 'a las' HH:mm");
    // El servicio puede revelar algo de salud: no va en avisos que se ven con el móvil bloqueado.
    const summary = `${when[0]!.toUpperCase()}${when.slice(1)} con ${a.professional.firstName} ${a.professional.lastName}.`;
    const details = `Hola, ${patient.firstName}:\n\n${summary}\nServicio: ${a.service.name}\n${clinic.name}, ${clinic.address}, ${clinic.city}\nTeléfono: ${clinic.phone}`;
    const wantsEmail = clinic.emailEnabled && !!patient.email && (user?.emailEnabled ?? true);
    const wantsPush = clinic.pushEnabled && !!user?.pushEnabled;

    const rows = (
      t: AppointmentEvent | 'APPOINTMENT_REMINDER',
      scheduledFor: Date,
    ): Prisma.NotificationCreateManyInput[] => {
      const base = {
        clinicId: a.clinicId,
        userId: user?.id,
        appointmentId,
        type: t,
        title: TITLES[t],
        scheduledFor,
      };
      const extra =
        t === 'APPOINTMENT_CONFIRMED' && a.service.preparation
          ? `\n\nCómo prepararte: ${a.service.preparation}`
          : '';
      return [
        ...(user
          ? [{ ...base, channel: 'IN_APP' as const, body: summary, status: 'SENT' as const }]
          : []),
        ...(wantsEmail
          ? [
              {
                ...base,
                channel: 'EMAIL' as const,
                body: details + extra,
                recipient: patient.email,
              },
            ]
          : []),
        ...(wantsPush ? [{ ...base, channel: 'PUSH' as const, body: summary }] : []),
      ];
    };
    const data = rows(type, new Date());
    const remindAt = new Date(a.startsAt.getTime() - clinic.reminderHoursBefore * 3_600_000);
    if (
      type !== 'APPOINTMENT_CANCELLED' &&
      clinic.remindersEnabled &&
      (user?.remindersEnabled ?? true) &&
      remindAt > new Date()
    )
      data.push(...rows('APPOINTMENT_REMINDER', remindAt));
    if (data.length) await tx.notification.createMany({ data });
  }

  async list(actor: Actor): Promise<NotificationList> {
    const where: Prisma.NotificationWhereInput = {
      userId: actor.userId,
      channel: 'IN_APP',
      scheduledFor: { lte: new Date() },
    };
    const [rows, unread] = await Promise.all([
      this.prisma.notification.findMany({ where, orderBy: { scheduledFor: 'desc' }, take: 50 }),
      this.prisma.notification.count({ where: { ...where, readAt: null } }),
    ]);
    return {
      unread,
      items: rows.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        appointmentId: n.appointmentId,
        createdAt: n.scheduledFor.toISOString(),
        readAt: n.readAt?.toISOString() ?? null,
      })),
    };
  }

  async markRead(actor: Actor, id?: string) {
    const { count } = await this.prisma.notification.updateMany({
      where: {
        userId: actor.userId,
        channel: 'IN_APP',
        scheduledFor: { lte: new Date() },
        ...(id ? { id } : { readAt: null }),
      },
      data: { readAt: new Date() },
    });
    if (id && count === 0) throw notFound('Notificación');
  }

  async updatePreferences(actor: Actor, dto: PreferencesDto): Promise<NotificationPreferences> {
    return this.prisma.user.update({
      where: { id: actor.userId },
      data: dto,
      select: {
        emailEnabled: true,
        pushEnabled: true,
        remindersEnabled: true,
        announcementsEnabled: true,
      },
    });
  }

  /** Un dispositivo pertenece a la última cuenta que ha entrado en él. */
  async registerPushToken(actor: Actor, dto: PushTokenDto) {
    await this.prisma.pushToken.upsert({
      where: { token: dto.token },
      create: { ...dto, userId: actor.userId },
      update: { userId: actor.userId, platform: dto.platform },
    });
  }

  async announce(actor: Actor, dto: AnnouncementDto) {
    const users = await this.prisma.user.findMany({
      where: {
        clinicId: actor.clinicId,
        role: 'PATIENT',
        isActive: true,
        announcementsEnabled: true,
      },
      select: { id: true, pushEnabled: true },
    });
    await this.prisma.$transaction(async (tx) => {
      await tx.notification.createMany({
        data: users.flatMap((u) => {
          const base = {
            clinicId: actor.clinicId,
            userId: u.id,
            type: 'ANNOUNCEMENT' as const,
            ...dto,
          };
          return [
            { ...base, channel: 'IN_APP' as const, status: 'SENT' as const },
            ...(u.pushEnabled ? [{ ...base, channel: 'PUSH' as const }] : []),
          ];
        }),
      });
      await audit(tx, actor, 'announcement.send', 'Notification', undefined, {
        recipients: users.length,
      });
    });
    return { recipients: users.length };
  }
}
