import * as c from '@podocare/contracts';
import { createZodDto } from 'nestjs-zod';

export class UpdateClinicDto extends createZodDto(c.updateClinicSchema) {}
export class WeeklyHoursDto extends createZodDto(c.weeklyHoursSchema) {}
export class CreateClosureDto extends createZodDto(c.createClosureSchema) {}
