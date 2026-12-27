import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from '@node-rs/argon2';
import type { AuthResponse, SessionUser } from '@podocare/contracts';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Actor } from '../common/access';
import { AppError, conflict, isUniqueViolation } from '../common/errors';
import { PrismaService, type Tx } from '../common/prisma.service';
import { ACCESS_TOKEN_SECONDS, config, REFRESH_TOKEN_DAYS } from '../config';
import { EMAIL_PROVIDER, type EmailProvider } from '../notifications/providers';
import type { LoginDto, RegisterDto } from './auth.dto';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');
/** Dos pestañas pueden renovar a la vez con la misma cookie: en este margen no se trata como robo. */
const REUSE_GRACE_MS = 10_000;
const RESET_MINUTES = 30;
const DUMMY_HASH = hash(newToken());

export type IssuedSession = AuthResponse & { refreshToken: string };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    @Inject(EMAIL_PROVIDER) private readonly email: EmailProvider,
  ) {}

  async register(dto: RegisterDto): Promise<IssuedSession> {
    const clinic = await this.prisma.clinic.findUniqueOrThrow({
      where: { slug: config.CLINIC_SLUG },
      select: { id: true },
    });
    const passwordHash = await hash(dto.password);
    const person = { firstName: dto.firstName, lastName: dto.lastName, email: dto.email };
    try {
      const user = await this.prisma.user.create({
        data: {
          ...person,
          clinicId: clinic.id,
          passwordHash,
          role: 'PATIENT',
          termsAcceptedAt: new Date(),
          lastLoginAt: new Date(),
          // Aunque recepción ya tenga una ficha con este correo no se vincula sola: el correo no está
          // verificado y daría acceso a las citas de otra persona.
          patient: { create: { ...person, phone: dto.phone, clinicId: clinic.id } },
        },
      });
      return await this.issue(this.prisma, user, randomUUID());
    } catch (e) {
      if (isUniqueViolation(e))
        throw conflict('EMAIL_TAKEN', 'Ya existe una cuenta con ese correo');
      throw e;
    }
  }

  async login(dto: LoginDto): Promise<IssuedSession> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    // Se comprueba siempre un hash para que el tiempo de respuesta no revele si la cuenta existe.
    const valid = await verify(user?.passwordHash ?? (await DUMMY_HASH), dto.password);
    if (!user || !valid || !user.isActive)
      throw new AppError(401, 'BAD_CREDENTIALS', 'Correo o contraseña incorrectos');
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.prisma.refreshToken.deleteMany({
      where: { userId: user.id, expiresAt: { lt: new Date() } },
    });
    return this.issue(this.prisma, user, randomUUID());
  }

  async refresh(token: string | undefined): Promise<IssuedSession> {
    const invalid = new AppError(401, 'SESSION_EXPIRED', 'Tu sesión ha caducado');
    if (!token) throw invalid;
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: true },
    });
    if (!stored || stored.expiresAt < new Date() || !stored.user.isActive) throw invalid;
    const claimed = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) {
      const current = await this.prisma.refreshToken.findUnique({ where: { id: stored.id } });
      if (!current?.usedAt || Date.now() - current.usedAt.getTime() > REUSE_GRACE_MS) {
        // Un token ya rotado que reaparece indica copia: se cierra toda la familia de sesiones.
        await this.prisma.refreshToken.deleteMany({ where: { familyId: stored.familyId } });
        throw invalid;
      }
    }
    return this.issue(this.prisma, stored.user, stored.familyId);
  }

  async logout(token: string | undefined, pushToken?: string) {
    if (!token) return;
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(token) },
    });
    if (!stored) return;
    await this.prisma.refreshToken.deleteMany({ where: { familyId: stored.familyId } });
    // En un teléfono compartido, los avisos no deben seguir llegando a quien ya ha salido.
    if (pushToken)
      await this.prisma.pushToken.deleteMany({
        where: { token: pushToken, userId: stored.userId },
      });
  }

  /** Responde igual exista o no la cuenta. El enlace no se guarda: solo su hash. */
  async forgotPassword(email: string) {
    // La demo no tiene correo, y el proveedor simulado dejaría el enlace en el registro.
    if (config.demoMode) return;
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.isActive) return;
    const token = newToken();
    await this.prisma.passwordReset.deleteMany({ where: { userId: user.id } });
    await this.prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000),
      },
    });
    void this.email
      .send({
        to: user.email,
        subject: 'Restablece tu contraseña de PodoCare',
        text: `Hola, ${user.firstName}:\n\nAbre este enlace para elegir una contraseña nueva. Caduca en ${RESET_MINUTES} minutos.\n\n${config.WEB_URL}/restablecer#token=${token}\n\nSi no lo has pedido, ignora este mensaje.`,
      })
      .catch(() => undefined);
  }

  async resetPassword(token: string, password: string) {
    const passwordHash = await hash(password);
    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const tokenHash = sha256(token);
      const claimed = await tx.passwordReset.updateMany({
        where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count === 0)
        throw new AppError(400, 'RESET_INVALID', 'El enlace no es válido o ha caducado');
      const { userId } = await tx.passwordReset.findUniqueOrThrow({ where: { tokenHash } });
      await this.replacePassword(tx, userId, passwordHash);
    });
  }

  async changePassword(actor: Actor, current: string, next: string): Promise<IssuedSession> {
    await this.assertPassword(actor.userId, current);
    const passwordHash = await hash(next);
    return this.prisma.$transaction(async (tx) =>
      this.issue(tx, await this.replacePassword(tx, actor.userId, passwordHash), randomUUID()),
    );
  }

  async assertPassword(userId: string, password: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await verify(user.passwordHash, password)))
      throw new AppError(400, 'WRONG_PASSWORD', 'La contraseña actual no es correcta');
  }

  /** Cambiar la contraseña cierra las demás sesiones: sube la versión e invalida los tokens de renovación. */
  private async replacePassword(tx: Tx, userId: string, passwordHash: string) {
    await tx.refreshToken.deleteMany({ where: { userId } });
    await tx.pushToken.deleteMany({ where: { userId } });
    return tx.user.update({
      where: { id: userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });
  }

  private async issue(
    tx: Tx,
    user: { id: string; tokenVersion: number },
    familyId: string,
  ): Promise<IssuedSession> {
    const refreshToken = newToken();
    await tx.refreshToken.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_DAYS * 86_400_000),
      },
    });
    const accessToken = await this.jwt.signAsync({ sub: user.id, ver: user.tokenVersion });
    return {
      accessToken,
      expiresIn: ACCESS_TOKEN_SECONDS,
      refreshToken,
      user: await this.sessionUser(user.id, tx),
    };
  }

  async sessionUser(userId: string, tx: Tx = this.prisma): Promise<SessionUser> {
    const u = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      include: { patient: true, professional: true },
    });
    return {
      id: u.id,
      email: u.email,
      role: u.role,
      firstName: u.firstName,
      lastName: u.lastName,
      phone: u.patient?.phone ?? null,
      patientId: u.patient?.id ?? null,
      professionalId: u.professional?.id ?? null,
      canManageAvailability:
        u.role === 'ADMIN' ||
        u.role === 'RECEPTIONIST' ||
        (u.professional?.canManageAvailability ?? false),
      preferences: {
        emailEnabled: u.emailEnabled,
        pushEnabled: u.pushEnabled,
        remindersEnabled: u.remindersEnabled,
        announcementsEnabled: u.announcementsEnabled,
      },
    };
  }
}
