import { Controller, Get, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  AppointmentsController,
  AvailabilityController,
} from './appointments/appointments.controller';
import { AppointmentsService } from './appointments/appointments.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { ClinicController } from './clinic/clinic.controller';
import { ClinicService } from './clinic/clinic.service';
import { AccessGuard, Public } from './common/access';
import { ErrorFilter } from './common/errors';
import { PrismaService } from './common/prisma.service';
import { ACCESS_TOKEN_SECONDS, config } from './config';
import { DemoService } from './demo.service';
import { DispatcherService } from './notifications/dispatcher.service';
import { NotificationsController } from './notifications/notifications.controller';
import { NotificationsService } from './notifications/notifications.service';
import { notificationProviders } from './notifications/providers';
import { PatientsController } from './patients/patients.controller';
import { PatientsService } from './patients/patients.service';
import { ProfessionalsController } from './professionals/professionals.controller';
import { ProfessionalsService } from './professionals/professionals.service';
import { AvailabilityService } from './scheduling/availability.service';
import { ServicesController, ServicesService } from './services/services.controller';
import { StaffController, StaffService } from './staff/staff.controller';
import { StatsController, StatsService } from './stats/stats.controller';

@Controller('health')
class HealthController {
  constructor(private readonly prisma: PrismaService) {}
  @Public()
  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    JwtModule.register({
      secret: config.JWT_SECRET,
      signOptions: { algorithm: 'HS256', expiresIn: ACCESS_TOKEN_SECONDS, issuer: 'podocare' },
      verifyOptions: { algorithms: ['HS256'], issuer: 'podocare' },
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 300 }],
      skipIf: () => process.env.THROTTLE_DISABLED === 'true' && config.NODE_ENV === 'test',
    }),
  ],
  controllers: [
    HealthController,
    AuthController,
    AvailabilityController,
    AppointmentsController,
    PatientsController,
    ProfessionalsController,
    ServicesController,
    ClinicController,
    StaffController,
    NotificationsController,
    StatsController,
  ],
  providers: [
    PrismaService,
    AuthService,
    AvailabilityService,
    AppointmentsService,
    PatientsService,
    ProfessionalsService,
    ServicesService,
    ClinicService,
    StaffService,
    NotificationsService,
    DispatcherService,
    DemoService,
    StatsService,
    ...notificationProviders,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_FILTER, useClass: ErrorFilter },
  ],
})
export class AppModule {}
