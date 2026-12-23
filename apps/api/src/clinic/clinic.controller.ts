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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentActor, Public, Roles, type Actor } from '../common/access';
import { CreateClosureDto, UpdateClinicDto, WeeklyHoursDto } from './clinic.dto';
import { ClinicService } from './clinic.service';

@ApiTags('Clínica')
@ApiBearerAuth()
@Controller('clinic')
export class ClinicController {
  constructor(private readonly clinic: ClinicService) {}

  @Public()
  @Get()
  info() {
    return this.clinic.publicInfo();
  }
  @Roles('ADMIN', 'RECEPTIONIST')
  @Get('settings')
  settings(@CurrentActor() actor: Actor) {
    return this.clinic.settings(actor.clinicId);
  }
  @Roles('ADMIN')
  @Patch('settings')
  update(@CurrentActor() actor: Actor, @Body() dto: UpdateClinicDto) {
    return this.clinic.update(actor, dto);
  }
  @Roles('ADMIN')
  @Put('opening-hours')
  hours(@CurrentActor() actor: Actor, @Body() dto: WeeklyHoursDto) {
    return this.clinic.setOpeningHours(actor, dto);
  }
  @Roles('ADMIN')
  @Post('closures')
  addClosure(@CurrentActor() actor: Actor, @Body() dto: CreateClosureDto) {
    return this.clinic.addClosure(actor, dto);
  }
  @Roles('ADMIN')
  @Delete('closures/:id')
  @HttpCode(204)
  async removeClosure(@CurrentActor() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
    await this.clinic.removeClosure(actor, id);
  }
  @Roles('ADMIN')
  @Get('audit-log')
  auditLog(@CurrentActor() actor: Actor) {
    return this.clinic.auditLog(actor);
  }
}
