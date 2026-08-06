import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RestocksController } from './restocks.controller';
import { RestocksService } from './restocks.service';

@Module({
  imports: [AuthModule],
  controllers: [RestocksController],
  providers: [RestocksService],
})
export class RestocksModule {}