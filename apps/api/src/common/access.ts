import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ROLES, type Role } from '@podocare/contracts';
import type { Request } from 'express';
import { AppError, forbidden } from './errors';
import { PrismaService } from './prisma.service';

export interface Actor {
  userId: string;
  clinicId: string;
  role: Role;
  patientId: string | null;
  professionalId: string | null;
  canManageAvailability: boolean;
}

const ACCESS = 'access';
export const Public = () => SetMetadata(ACCESS, 'public');
export const Roles = (...roles: Role[]) => SetMetadata(ACCESS, roles);
export const AnyRole = () => Roles(...ROLES);
export const CurrentActor = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<{ actor: Actor }>().actor,
);

/**
 * Autenticación y autorización. Deniega por defecto: una ruta sin @Public ni @Roles no es accesible.
 * Consulta el usuario en cada petición para que desactivar una cuenta o cambiar su rol surta efecto al momento.
 */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const access = this.reflector.getAllAndOverride<'public' | Role[] | undefined>(ACCESS, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (access === 'public') return true;
    const req = ctx.switchToHttp().getRequest<Request & { actor: Actor }>();
    req.actor = await this.authenticate(req);
    if (!access?.includes(req.actor.role)) throw forbidden();
    return true;
  }

  private async authenticate(req: Request): Promise<Actor> {
    const invalid = new AppError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw invalid;
    let payload: { sub: string; ver: number };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw invalid;
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        clinicId: true,
        role: true,
        isActive: true,
        tokenVersion: true,
        patient: { select: { id: true } },
        professional: { select: { id: true, canManageAvailability: true } },
      },
    });
    if (!user?.isActive || user.tokenVersion !== payload.ver) throw invalid;
    return {
      userId: user.id,
      clinicId: user.clinicId,
      role: user.role,
      patientId: user.patient?.id ?? null,
      professionalId: user.professional?.id ?? null,
      canManageAvailability: user.professional?.canManageAvailability ?? false,
    };
  }
}
