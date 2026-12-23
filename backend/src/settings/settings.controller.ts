import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateBusinessSettingsDto } from './dto/update-business-settings.dto';
import { SettingsAccessGuard } from './settings-access.guard';
import { SettingsService } from './settings.service';

@ApiTags('settings')
@ApiBearerAuth()
@Controller('settings')
@UseGuards(JwtAuthGuard, SettingsAccessGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Read business settings' })
  getSettings() {
    return this.settingsService.getSettings();
  }

  @Patch()
  @ApiOperation({ summary: 'Update business settings' })
  updateSettings(@Req() request, @Body() dto: UpdateBusinessSettingsDto) {
    return this.settingsService.updateSettings(
      request.user.id,
      request.ip,
      dto,
    );
  }
}
