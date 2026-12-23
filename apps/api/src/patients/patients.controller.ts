import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from '../auth/auth.service';
import { CurrentActor, Roles, type Actor } from '../common/access';
import {
  CreatePatientDto,
  PatientQueryDto,
  UpdateMyProfileDto,
  UpdatePatientDto,
} from './patients.dto';
import { PatientsService } from './patients.service';

@ApiTags('Pacientes')
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(
    private readonly patients: PatientsService,
    private readonly auth: AuthService,
  ) {}

  @Roles('PATIENT')
  @Patch('me')
  async updateMe(@CurrentActor() actor: Actor, @Body() dto: UpdateMyProfileDto) {
    await this.patients.updateMine(actor, dto);
    return this.auth.sessionUser(actor.userId);
  }
  @Roles('PATIENT')
  @Get('me/export')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Copia de los datos personales propios' })
  exportMe(@CurrentActor() actor: Actor) {
    return this.patients.exportMine(actor);
  }
  @Roles('PODIATRIST', 'RECEPTIONIST', 'ADMIN')
  @Get()
  list(@CurrentActor() actor: Actor, @Query() q: PatientQueryDto) {
    return this.patients.list(actor, q);
  }
  @Roles('PODIATRIST', 'RECEPTIONIST', 'ADMIN')
  @Get(':id')
  get(@CurrentActor() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
    return this.patients.get(actor, id);
  }
  @Roles('RECEPTIONIST', 'ADMIN')
  @Post()
  create(@CurrentActor() actor: Actor, @Body() dto: CreatePatientDto) {
    return this.patients.create(actor, dto);
  }
  @Roles('RECEPTIONIST', 'ADMIN')
  @Patch(':id')
  update(
    @CurrentActor() actor: Actor,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePatientDto,
  ) {
    return this.patients.update(actor, id, dto);
  }
}
