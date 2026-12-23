import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RestocksController } from './restocks.controller';
import { RestocksService } from './restocks.service';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [AuthModule, SettingsModule],
  controllers: [RestocksController],
  providers: [RestocksService],
})
export class RestocksModule {}
