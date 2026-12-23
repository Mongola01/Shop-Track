import { Injectable, Logger } from '@nestjs/common';
import { Queue, Job } from 'bullmq';
import { RedisService } from '../redis/redis.service';
import type { ReceiptSettings } from '../pdf/pdf.service';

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
  date: string;
  receiptSettings: ReceiptSettings;
}

@Injectable()
export class QueuesService {
  private readonly logger = new Logger(QueuesService.name);
  private emailQueue: Queue<EmailJobData> | null = null;
  private lowStockQueue: Queue<LowStockAlertJobData> | null = null;
  private receiptQueue: Queue<ReceiptJobData> | null = null;

  constructor(private readonly redisService: RedisService) {
    if (!redisService.isEnabled()) {
      this.logger.warn('Redis not configured — queue processing disabled');
      return;
    }

    try {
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
    } catch (err) {
      this.logger.warn(
        `Queue initialization failed: ${(err as Error).message}`,
      );
    }
  }

  get emailQueueRef(): Queue<EmailJobData> | null {
    return this.emailQueue;
  }

  get lowStockQueueRef(): Queue<LowStockAlertJobData> | null {
    return this.lowStockQueue;
  }

  get receiptQueueRef(): Queue<ReceiptJobData> | null {
    return this.receiptQueue;
  }

  async addEmailJob(
    data: EmailJobData,
    opts: { delay?: number } = {},
  ): Promise<Job> {
    this.logger.debug(`Enqueuing email job to ${data.to}`);
    if (!this.emailQueue) {
      this.logger.warn('Email queue not available — job skipped');
      return Promise.resolve({ id: 'skipped' } as unknown as Job);
    }
    return this.emailQueue.add('send-email', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
      ...opts,
    });
  }

  async addLowStockAlertJob(data: LowStockAlertJobData): Promise<Job> {
    this.logger.debug(
      `Enqueuing low-stock alert for product ${data.productId}`,
    );
    if (!this.lowStockQueue) {
      this.logger.warn('Low-stock alert queue not available — job skipped');
      return Promise.resolve({ id: 'skipped' } as unknown as Job);
    }
    return this.lowStockQueue.add('low-stock-alert', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    });
  }

  async addReceiptJob(data: ReceiptJobData): Promise<Job> {
    this.logger.debug(`Enqueuing receipt job for sale ${data.saleId}`);
    if (!this.receiptQueue) {
      this.logger.warn('Receipt queue not available — job skipped');
      return Promise.resolve({ id: 'skipped' } as unknown as Job);
    }
    return this.receiptQueue.add('generate-receipt', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    });
  }
}
