import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnyRole, CurrentActor, Roles, type Actor } from '../common/access';
import { AnnouncementDto, PreferencesDto, PushTokenDto } from './notifications.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('Notificaciones')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @AnyRole()
  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.notifications.list(actor);
  }
  @AnyRole()
  @Post('read-all')
  @HttpCode(204)
  async readAll(@CurrentActor() actor: Actor) {
    await this.notifications.markRead(actor);
  }
  @AnyRole()
  @Patch('preferences')
  preferences(@CurrentActor() actor: Actor, @Body() dto: PreferencesDto) {
    return this.notifications.updatePreferences(actor, dto);
  }
  @AnyRole()
  @Post('push-tokens')
  @HttpCode(204)
  async pushToken(@CurrentActor() actor: Actor, @Body() dto: PushTokenDto) {
    await this.notifications.registerPushToken(actor, dto);
  }
  @Roles('ADMIN')
  @Post('announcements')
  @ApiOperation({ summary: 'Aviso a todos los pacientes que aceptan comunicados' })
  announce(@CurrentActor() actor: Actor, @Body() dto: AnnouncementDto) {
    return this.notifications.announce(actor, dto);
  }
  @AnyRole()
  @Post(':id/read')
  @HttpCode(204)
  async read(@CurrentActor() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
    await this.notifications.markRead(actor, id);
  }
}
