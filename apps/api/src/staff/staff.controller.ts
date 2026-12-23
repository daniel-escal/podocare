import {
  Body,
  Controller,
  Get,
  Injectable,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { hash } from '@node-rs/argon2';
import { createStaffSchema, updateStaffSchema, type StaffUser } from '@podocare/contracts';
import { createZodDto } from 'nestjs-zod';
import { CurrentActor, Roles, type Actor } from '../common/access';
import { audit } from '../common/audit';
import { AppError, conflict, isUniqueViolation, notFound } from '../common/errors';
import { PrismaService } from '../common/prisma.service';
import type { Prisma } from '../generated/prisma/client';

class CreateStaffDto extends createZodDto(createStaffSchema) {}
class UpdateStaffDto extends createZodDto(updateStaffSchema) {}
const include = { professional: { select: { id: true } } } satisfies Prisma.UserInclude;

const toStaff = (u: Prisma.UserGetPayload<{ include: typeof include }>): StaffUser => ({
  id: u.id,
  email: u.email,
  firstName: u.firstName,
  lastName: u.lastName,
  role: u.role,
  isActive: u.isActive,
  professionalId: u.professional?.id ?? null,
  lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  createdAt: u.createdAt.toISOString(),
});

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async list(actor: Actor) {
    return (
      await this.prisma.user.findMany({
        where: { clinicId: actor.clinicId, role: { not: 'PATIENT' } },
        include,
        orderBy: { firstName: 'asc' },
      })
    ).map(toStaff);
  }

  async create(actor: Actor, { password, professionalId, ...data }: CreateStaffDto) {
    const passwordHash = await hash(password);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { ...data, passwordHash, clinicId: actor.clinicId },
        });
        if (professionalId) {
          const linked = await tx.professional.updateMany({
            where: { id: professionalId, clinicId: actor.clinicId, userId: null },
            data: { userId: user.id },
          });
          if (!linked.count)
            throw new AppError(
              400,
              'PROFESSIONAL_LINKED',
              'Esa ficha profesional no existe o ya tiene cuenta',
            );
        }
        await audit(tx, actor, 'staff.create', 'User', user.id, { role: data.role });
        return toStaff(await tx.user.findUniqueOrThrow({ where: { id: user.id }, include }));
      });
    } catch (e) {
      if (isUniqueViolation(e))
        throw conflict('EMAIL_TAKEN', 'Ya existe una cuenta con ese correo');
      throw e;
    }
  }

  async update(actor: Actor, id: string, dto: UpdateStaffDto) {
    if (id === actor.userId && (dto.isActive === false || (dto.role && dto.role !== actor.role)))
      throw new AppError(
        400,
        'SELF_CHANGE',
        'No puedes quitarte a ti el acceso o el rol. Pídeselo a otra persona administradora.',
      );
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.user.findFirst({
        where: { id, clinicId: actor.clinicId, role: { not: 'PATIENT' } },
        include,
      });
      if (!current) throw notFound('Usuario');
      if (dto.role === 'PODIATRIST' && !current.professional)
        throw new AppError(400, 'PROFESSIONAL_REQUIRED', 'Esta cuenta no tiene ficha profesional');
      // Cambiar el acceso expulsa las sesiones abiertas.
      const revoke =
        dto.isActive === false || (dto.role !== undefined && dto.role !== current.role);
      if (revoke) {
        await tx.refreshToken.deleteMany({ where: { userId: id } });
        await tx.pushToken.deleteMany({ where: { userId: id } });
      }
      const user = await tx.user.update({
        where: { id },
        data: { ...dto, ...(revoke && { tokenVersion: { increment: 1 } }) },
        include,
      });
      await audit(tx, actor, 'staff.update', 'User', id, { fields: Object.keys(dto) });
      return toStaff(user);
    });
  }
}

@ApiTags('Equipo')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.staff.list(actor);
  }
  @Post()
  create(@CurrentActor() actor: Actor, @Body() dto: CreateStaffDto) {
    return this.staff.create(actor, dto);
  }
  @Patch(':id')
  update(
    @CurrentActor() actor: Actor,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStaffDto,
  ) {
    return this.staff.update(actor, id, dto);
  }
}
