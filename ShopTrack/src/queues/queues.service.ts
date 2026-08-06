import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Job } from 'bullmq';
import { RedisService } from '../redis/redis.service';

export interface EmailJobData {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  template?: string;
  data?: Record<string, any>;
  attachments?: { filename: string; content: Buffer }[];
}

export interface LowStockAlertJobData {
  productId: number;
  productName: string;
  currentStock: number;
}

export interface ReceiptJobData {
  saleId: number;
  productName: string;
  quantity: number;
  totalAmount: number;
  username: string;
  adminEmails: string[];
}

@Injectable()
export class QueuesService {
  private readonly logger = new Logger(QueuesService.name);
  private emailQueue: Queue<EmailJobData>;
  private lowStockQueue: Queue<LowStockAlertJobData>;
  private receiptQueue: Queue<ReceiptJobData>;

  constructor(private readonly redisService: RedisService, private readonly configService: ConfigService) {
    const redisClient = this.redisService.getClient();

    this.emailQueue = new Queue('email', {
      connection: redisClient,
    });

    this.lowStockQueue = new Queue('low-stock-alerts', {
      connection: redisClient,
    });

    this.receiptQueue = new Queue('receipts', {
      connection: redisClient,
    });
  }

  get emailQueueRef(): Queue<EmailJobData> {
    return this.emailQueue;
  }

  get lowStockQueueRef(): Queue<LowStockAlertJobData> {
    return this.lowStockQueue;
  }

  get receiptQueueRef(): Queue<ReceiptJobData> {
    return this.receiptQueue;
  }

  async addEmailJob(data: EmailJobData, opts: { delay?: number } = {}): Promise<Job> {
    this.logger.debug(`Enqueuing email job to ${data.to}`);
    return this.emailQueue.add('send-email', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
      ...opts,
    });
  }

  async addLowStockAlertJob(data: LowStockAlertJobData): Promise<Job> {
    this.logger.debug(`Enqueuing low-stock alert for product ${data.productId}`);
    return this.lowStockQueue.add('low-stock-alert', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    });
  }

  async addReceiptJob(data: ReceiptJobData): Promise<Job> {
    this.logger.debug(`Enqueuing receipt job for sale ${data.saleId}`);
    return this.receiptQueue.add('generate-receipt', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    });
  }
}
