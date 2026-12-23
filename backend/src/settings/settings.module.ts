import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SettingsAccessGuard } from './settings-access.guard';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';

@Module({
  imports: [AuthModule],
  controllers: [SettingsController],
  providers: [SettingsService, SettingsAccessGuard],
  exports: [SettingsService],
})
export class SettingsModule {}
