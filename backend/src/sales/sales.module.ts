import { Module } from '@nestjs/common';

import { PdfModule } from '../pdf/pdf.module';
import { EmailModule } from '../email/email/email.module';
import { AuthModule } from '../auth/auth.module';
import { QueuesModule } from '../queues/queues.module';
import { CacheModule } from '../cache/cache.module';
import { SettingsModule } from '../settings/settings.module';

import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

@Module({
  imports: [
    AuthModule,
    PdfModule,
    EmailModule,
    QueuesModule,
    CacheModule,
    SettingsModule,
  ],
  controllers: [SalesController],
  providers: [SalesService],
  exports: [SalesService],
})
export class SalesModule {}