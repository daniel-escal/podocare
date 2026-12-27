import { Inject, Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { PrismaService } from '../common/prisma.service';
import { config } from '../config';
import { EMAIL_PROVIDER, PUSH_PROVIDER, type EmailProvider, type PushProvider } from './providers';

const MAX_ATTEMPTS = 5;
const BATCH = 20;

/**
 * Entrega la bandeja de salida. SKIP LOCKED permite varias instancias de la API sin envíos dobles, y
 * al reclamar una fila se aplaza dos minutos: si el proceso muere a mitad, otro la recoge.
 * La garantía es «al menos una vez».
 */
@Injectable()
export class DispatcherService {
  private readonly logger = new Logger('Notificaciones');
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(EMAIL_PROVIDER) private readonly email: EmailProvider,
    @Inject(PUSH_PROVIDER) private readonly push: PushProvider,
  ) {}

  @Interval(10_000)
  async tick() {
    // La demo no envía nada, y sin estas consultas el servicio puede dormirse cuando no hay visitas.
    if (this.running || config.NODE_ENV === 'test' || config.demoMode) return;
    this.running = true;
    try {
      while ((await this.dispatchBatch()) === BATCH);
    } catch (e) {
      this.logger.error(`No se ha podido procesar la bandeja: ${String(e)}`);
    } finally {
      this.running = false;
    }
  }

  async dispatchBatch(): Promise<number> {
    const claimed = await this.prisma.$queryRaw<{ id: string }[]>`
      UPDATE "Notification" SET attempts = attempts + 1, "scheduledFor" = now() + interval '2 minutes'
      WHERE id IN (
        SELECT id FROM "Notification"
        WHERE status = 'PENDING' AND "scheduledFor" <= now()
        ORDER BY "scheduledFor" LIMIT ${BATCH} FOR UPDATE SKIP LOCKED
      ) RETURNING id`;
    await Promise.all(claimed.map(({ id }) => this.deliver(id)));
    return claimed.length;
  }

  private async deliver(id: string) {
    const n = await this.prisma.notification.findUnique({
      where: { id },
      include: {
        appointment: { select: { status: true } },
        user: { include: { pushTokens: true } },
      },
    });
    if (!n) return;
    // Las preferencias y la cita pueden haber cambiado desde que se programó el recordatorio.
    if (
      n.type === 'APPOINTMENT_REMINDER' &&
      (n.appointment?.status !== 'CONFIRMED' || n.user?.remindersEnabled === false)
    ) {
      await this.prisma.notification.update({ where: { id }, data: { status: 'CANCELLED' } });
      return;
    }
    try {
      if (n.channel === 'EMAIL' && n.recipient)
        await this.email.send({ to: n.recipient, subject: n.title, text: n.body });
      const tokens = n.user?.pushTokens.map((t) => t.token) ?? [];
      if (n.channel === 'PUSH' && tokens.length) {
        const { invalidTokens } = await this.push.send({
          tokens,
          title: n.title,
          body: n.body,
          data: n.appointmentId ? { appointmentId: n.appointmentId } : {},
        });
        if (invalidTokens.length)
          await this.prisma.pushToken.deleteMany({ where: { token: { in: invalidTokens } } });
      }
      await this.prisma.notification.update({
        where: { id },
        data: { status: 'SENT', sentAt: new Date(), lastError: null },
      });
    } catch (e) {
      await this.prisma.notification.update({
        where: { id },
        data: {
          lastError: String(e).slice(0, 300),
          ...(n.attempts >= MAX_ATTEMPTS && { status: 'FAILED' as const }),
        },
      });
    }
  }
}
