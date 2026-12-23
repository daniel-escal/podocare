import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { WeeklyHoursDto } from '../clinic/clinic.dto';
import { ClinicService } from '../clinic/clinic.service';
import { CurrentActor, Public, Roles, type Actor } from '../common/access';
import {
  CreateExceptionDto,
  CreateProfessionalDto,
  ExceptionQueryDto,
  UpdateProfessionalDto,
} from './professionals.dto';
import { ProfessionalsService } from './professionals.service';

const Id = () => Param('id', ParseUUIDPipe);

@ApiTags('Profesionales')
@ApiBearerAuth()
@Controller()
export class ProfessionalsController {
  constructor(
    private readonly professionals: ProfessionalsService,
    private readonly clinic: ClinicService,
  ) {}

  @Public()
  @Get('professionals')
  async list() {
    return this.professionals.listPublic(await this.clinic.defaultId());
  }
  @Roles('ADMIN', 'RECEPTIONIST')
  @Get('professionals/all')
  listAll(@CurrentActor() actor: Actor) {
    return this.professionals.listAll(actor);
  }
  @Roles('ADMIN', 'RECEPTIONIST', 'PODIATRIST')
  @Get('professionals/:id')
  get(@CurrentActor() actor: Actor, @Id() id: string) {
    return this.professionals.get(actor, id);
  }
  @Roles('ADMIN')
  @Post('professionals')
  create(@CurrentActor() actor: Actor, @Body() dto: CreateProfessionalDto) {
    return this.professionals.create(actor, dto);
  }
  @Roles('ADMIN')
  @Patch('professionals/:id')
  update(@CurrentActor() actor: Actor, @Id() id: string, @Body() dto: UpdateProfessionalDto) {
    return this.professionals.update(actor, id, dto);
  }
  @Roles('ADMIN', 'PODIATRIST')
  @Put('professionals/:id/working-hours')
  hours(@CurrentActor() actor: Actor, @Id() id: string, @Body() dto: WeeklyHoursDto) {
    return this.professionals.setWorkingHours(actor, id, dto);
  }
  @Roles('ADMIN', 'RECEPTIONIST', 'PODIATRIST')
  @Post('professionals/:id/exceptions')
  block(@CurrentActor() actor: Actor, @Id() id: string, @Body() dto: CreateExceptionDto) {
    return this.professionals.addException(actor, id, dto);
  }
  @Roles('ADMIN', 'RECEPTIONIST', 'PODIATRIST')
  @Get('availability-exceptions')
  exceptions(@CurrentActor() actor: Actor, @Query() q: ExceptionQueryDto) {
    return this.professionals.exceptions(actor, q);
  }
  @Roles('ADMIN', 'RECEPTIONIST', 'PODIATRIST')
  @Delete('availability-exceptions/:id')
  @HttpCode(204)
  async unblock(@CurrentActor() actor: Actor, @Id() id: string) {
    await this.professionals.removeException(actor, id);
  }
}
