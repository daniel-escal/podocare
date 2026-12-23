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
import { createServiceSchema, updateServiceSchema, type Service } from '@podocare/contracts';
import { createZodDto } from 'nestjs-zod';
import { ClinicService } from '../clinic/clinic.service';
import { CurrentActor, Public, Roles, type Actor } from '../common/access';
import { audit } from '../common/audit';
import { AppError, conflict, isUniqueViolation, notFound } from '../common/errors';
import { PrismaService, type Tx } from '../common/prisma.service';
import type { Prisma } from '../generated/prisma/client';

class CreateServiceDto extends createZodDto(createServiceSchema) {}
class UpdateServiceDto extends createZodDto(updateServiceSchema) {}
const include = {
  professionals: { select: { professionalId: true } },
} satisfies Prisma.ServiceInclude;

const toService = (s: Prisma.ServiceGetPayload<{ include: typeof include }>): Service => ({
  id: s.id,
  name: s.name,
  description: s.description,
  durationMinutes: s.durationMinutes,
  bufferMinutes: s.bufferMinutes,
  priceCents: s.priceCents,
  preparation: s.preparation,
  isActive: s.isActive,
  professionalIds: s.professionals.map((p) => p.professionalId),
});

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(clinicId: string, onlyActive: boolean) {
    const rows = await this.prisma.service.findMany({
      where: { clinicId, ...(onlyActive && { isActive: true }) },
      include,
      orderBy: { name: 'asc' },
    });
    return rows.map(toService);
  }

  async save(actor: Actor, id: string | null, dto: CreateServiceDto | UpdateServiceDto) {
    const { professionalIds, ...data } = dto;
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (id && !(await tx.service.findFirst({ where: { id, clinicId: actor.clinicId } })))
          throw notFound('Servicio');
        if (professionalIds) await this.assertProfessionals(tx, actor.clinicId, professionalIds);
        const links = professionalIds?.map((professionalId) => ({ professionalId }));
        const row = id
          ? await tx.service.update({
              where: { id },
              data: { ...data, ...(links && { professionals: { deleteMany: {}, create: links } }) },
              include,
            })
          : await tx.service.create({
              data: {
                ...(data as Omit<CreateServiceDto, 'professionalIds'>),
                clinicId: actor.clinicId,
                professionals: { create: links },
              },
              include,
            });
        await audit(tx, actor, id ? 'service.update' : 'service.create', 'Service', row.id, {
          fields: Object.keys(dto),
        });
        return toService(row);
      });
    } catch (e) {
      if (isUniqueViolation(e))
        throw conflict('NAME_TAKEN', 'Ya existe un servicio con ese nombre');
      throw e;
    }
  }

  private async assertProfessionals(tx: Tx, clinicId: string, ids: string[]) {
    const unique = new Set(ids);
    if (
      unique.size !== ids.length ||
      (await tx.professional.count({ where: { id: { in: ids }, clinicId } })) !== ids.length
    )
      throw new AppError(400, 'VALIDATION', 'Alguno de los profesionales no existe');
  }
}

@ApiTags('Servicios')
@ApiBearerAuth()
@Controller('services')
export class ServicesController {
  constructor(
    private readonly services: ServicesService,
    private readonly clinic: ClinicService,
  ) {}

  @Public()
  @Get()
  async list() {
    return this.services.list(await this.clinic.defaultId(), true);
  }
  @Roles('ADMIN', 'RECEPTIONIST')
  @Get('all')
  listAll(@CurrentActor() actor: Actor) {
    return this.services.list(actor.clinicId, false);
  }
  @Roles('ADMIN')
  @Post()
  create(@CurrentActor() actor: Actor, @Body() dto: CreateServiceDto) {
    return this.services.save(actor, null, dto);
  }
  @Roles('ADMIN')
  @Patch(':id')
  update(
    @CurrentActor() actor: Actor,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.services.save(actor, id, dto);
  }
}
