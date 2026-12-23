import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnyRole, CurrentActor, Public, Roles, type Actor } from '../common/access';
import { ClinicService } from '../clinic/clinic.service';
import { AvailabilityService } from '../scheduling/availability.service';
import {
  AppointmentQueryDto,
  AvailabilityQueryDto,
  CancelDto,
  CreateAppointmentDto,
  RecordPaymentDto,
  RescheduleDto,
} from './appointments.dto';
import { AppointmentsService } from './appointments.service';

const Id = () => Param('id', ParseUUIDPipe);

@ApiTags('Citas')
@Controller()
export class AvailabilityController {
  constructor(
    private readonly availability: AvailabilityService,
    private readonly clinic: ClinicService,
  ) {}

  @Public()
  @Get('availability')
  @ApiOperation({ summary: 'Huecos libres con las reglas de un paciente' })
  async find(@Query() q: AvailabilityQueryDto) {
    return this.availability.find({
      ...q,
      excludeAppointmentId: undefined,
      clinicId: await this.clinic.defaultId(),
      asStaff: false,
    });
  }
}

@ApiTags('Citas')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly appointments: AppointmentsService,
    private readonly availability: AvailabilityService,
  ) {}

  @AnyRole()
  @Get()
  @ApiOperation({ summary: 'Citas visibles para el rol: propias, de su agenda o de la clínica' })
  list(@CurrentActor() actor: Actor, @Query() q: AppointmentQueryDto) {
    return this.appointments.list(actor, q);
  }

  @Roles('PATIENT', 'RECEPTIONIST', 'ADMIN')
  @Get('availability')
  @ApiOperation({ summary: 'Huecos según el rol; admite excluir la cita que se está cambiando' })
  async slots(@CurrentActor() actor: Actor, @Query() q: AvailabilityQueryDto) {
    // Solo se puede excluir una cita a la que se tiene acceso.
    if (q.excludeAppointmentId) await this.appointments.get(actor, q.excludeAppointmentId);
    return this.availability.find({
      ...q,
      clinicId: actor.clinicId,
      asStaff: actor.role !== 'PATIENT',
    });
  }

  @AnyRole()
  @Get(':id')
  get(@CurrentActor() actor: Actor, @Id() id: string) {
    return this.appointments.get(actor, id);
  }

  @Roles('PATIENT', 'RECEPTIONIST', 'ADMIN')
  @Post()
  @ApiOperation({
    summary:
      'Reserva. Sin profesional asigna el primero disponible. 409 SLOT_TAKEN si el hueco se ha ocupado',
  })
  create(@CurrentActor() actor: Actor, @Body() dto: CreateAppointmentDto) {
    return this.appointments.create(actor, dto);
  }

  @Roles('PATIENT', 'RECEPTIONIST', 'ADMIN')
  @Post(':id/reschedule')
  @HttpCode(200)
  reschedule(@CurrentActor() actor: Actor, @Id() id: string, @Body() dto: RescheduleDto) {
    return this.appointments.reschedule(actor, id, dto);
  }

  @Roles('PATIENT', 'RECEPTIONIST', 'ADMIN')
  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentActor() actor: Actor, @Id() id: string, @Body() dto: CancelDto) {
    return this.appointments.cancel(actor, id, dto.reason);
  }

  @Roles('PODIATRIST', 'RECEPTIONIST', 'ADMIN')
  @Post(':id/complete')
  @HttpCode(200)
  complete(@CurrentActor() actor: Actor, @Id() id: string) {
    return this.appointments.complete(actor, id);
  }

  @Roles('PODIATRIST', 'RECEPTIONIST', 'ADMIN')
  @Post(':id/no-show')
  @HttpCode(200)
  noShow(@CurrentActor() actor: Actor, @Id() id: string) {
    return this.appointments.noShow(actor, id);
  }

  @Roles('RECEPTIONIST', 'ADMIN')
  @Post(':id/payment')
  @HttpCode(200)
  pay(@CurrentActor() actor: Actor, @Id() id: string, @Body() dto: RecordPaymentDto) {
    return this.appointments.recordPayment(actor, id, dto);
  }

  @Roles('RECEPTIONIST', 'ADMIN')
  @Post(':id/refund')
  @HttpCode(200)
  @ApiOperation({ summary: 'Anota una devolución ya hecha en la clínica' })
  refund(@CurrentActor() actor: Actor, @Id() id: string) {
    return this.appointments.refund(actor, id);
  }
}
