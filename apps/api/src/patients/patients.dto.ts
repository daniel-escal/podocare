import * as c from '@podocare/contracts';
import { createZodDto } from 'nestjs-zod';

export class CreatePatientDto extends createZodDto(c.createPatientSchema) {}
export class UpdatePatientDto extends createZodDto(c.updatePatientSchema) {}
export class UpdateMyProfileDto extends createZodDto(c.updateMyProfileSchema) {}
export class PatientQueryDto extends createZodDto(c.patientQuerySchema) {}
