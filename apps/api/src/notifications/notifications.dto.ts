import * as c from '@podocare/contracts';
import { createZodDto } from 'nestjs-zod';

export class PreferencesDto extends createZodDto(c.notificationPreferencesSchema) {}
export class PushTokenDto extends createZodDto(c.pushTokenSchema) {}
export class AnnouncementDto extends createZodDto(c.announcementSchema) {}
