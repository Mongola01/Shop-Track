import { Module } from '@nestjs/common';
import { QueuesService } from './queues.service';
import { EmailWorkerService } from './email-worker.service';
import { RedisModule } from '../redis/redis.module';
import { EmailModule } from '../email/email/email.module';
import { PdfModule } from '../pdf/pdf.module';

@Module({
  imports: [RedisModule, EmailModule, PdfModule],
  providers: [QueuesService, EmailWorkerService],
  exports: [QueuesService],
})
export class QueuesModule {}
