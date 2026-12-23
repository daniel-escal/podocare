import * as c from '@podocare/contracts';
import { createZodDto } from 'nestjs-zod';

export class AvailabilityQueryDto extends createZodDto(c.availabilityQuerySchema) {}
export class CreateAppointmentDto extends createZodDto(c.createAppointmentSchema) {}
export class RescheduleDto extends createZodDto(c.rescheduleSchema) {}
export class CancelDto extends createZodDto(c.cancelSchema) {}
export class AppointmentQueryDto extends createZodDto(c.appointmentQuerySchema) {}
export class RecordPaymentDto extends createZodDto(c.recordPaymentSchema) {}
