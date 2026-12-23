import * as c from '@podocare/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class CreateProfessionalDto extends createZodDto(c.createProfessionalSchema) {}
export class UpdateProfessionalDto extends createZodDto(c.updateProfessionalSchema) {}
export class CreateExceptionDto extends createZodDto(c.createExceptionSchema) {}
export class ExceptionQueryDto extends createZodDto(
  z.object({ from: c.isoInstant, to: c.isoInstant, professionalId: z.uuid().optional() }),
) {}
