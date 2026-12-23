import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { Worker, QueueEvents, Job } from 'bullmq';
import { RedisService } from '../redis/redis.service';
import { EmailService } from '../email/email/email.service';
import { PdfService } from '../pdf/pdf.service';
import {
  EmailJobData,
  LowStockAlertJobData,
  ReceiptJobData,
} from './queues.service';

@Injectable()
export class EmailWorkerService implements OnModuleInit {
  private readonly logger = new Logger(EmailWorkerService.name);
  private emailWorker: Worker | null = null;
  private lowStockWorker: Worker | null = null;
  private receiptWorker: Worker | null = null;

  constructor(
    private readonly redisService: RedisService,
    private readonly emailService: EmailService,
    private readonly pdfService: PdfService,
  ) {
    if (!redisService.isEnabled()) {
      this.logger.warn('Redis not configured — email workers disabled');
      return;
    }

    try {
      const redisClient = redisService.getClient();

      new QueueEvents('email', { connection: redisClient });
      new QueueEvents('low-stock-alerts', { connection: redisClient });
      new QueueEvents('receipts', { connection: redisClient });

      this.emailWorker = new Worker(
        'email',
        async (job: Job<EmailJobData>) => {
          const data = job.data;
          this.logger.log(`Processing email job to ${data.to}: ${job.id}`);

          if (data.attachments && data.attachments.length > 0) {
            await this.emailService.sendEmailWithAttachment(
              data.to,
              data.subject,
              data.html || data.text || '',
              data.attachments[0].content,
              data.attachments[0].filename,
            );
          } else {
            await this.emailService.sendEmail(
              data.to,
              data.subject,
              data.html || data.text || '',
            );
          }
        },
        { connection: redisClient },
      );

      this.lowStockWorker = new Worker(
        'low-stock-alerts',
        async (job: Job<LowStockAlertJobData>) => {
          const { productName, currentStock } = job.data;
          this.logger.log(`Processing low-stock alert for ${productName}`);

          const admins = await this.redisService.getClient().keys('admins:*');
          const adminList =
            await this.redisService.get<Array<{ email: string }>>(
              'admins:list',
            );

          if (adminList && adminList.length > 0) {
            for (const admin of adminList) {
              await this.emailService.sendLowStockAlert(
                admin.email,
                productName,
                currentStock,
              );
            }
          }
        },
        { connection: redisClient },
      );

      this.receiptWorker = new Worker(
        'receipts',
        async (job: Job<ReceiptJobData>) => {
          const {
            saleId,
            productName,
            quantity,
            totalAmount,
            username,
            adminEmails,
            date,
            receiptSettings,
          } = job.data;
          this.logger.log(`Processing receipt for sale ${saleId}`);

          const pdfBuffer = await this.pdfService.generateReceiptPdf(
            saleId,
            productName,
            quantity,
            totalAmount,
            username,
            receiptSettings,
            new Date(date),
          );

          for (const email of adminEmails) {
            await this.emailService.sendEmailWithAttachment(
              email,
              `Sale Receipt - ID: ${saleId}`,
              `<p>A new sale was recorded. Please find the receipt attached.</p>`,
              pdfBuffer,
              `receipt-${saleId}.pdf`,
            );
          }
        },
        { connection: redisClient },
      );

      this.emailWorker.on('failed', (job, err) => {
        this.logger.error(
          `Email job ${job?.id} failed: ${err.message}`,
          err.stack,
        );
      });

      this.lowStockWorker.on('failed', (job, err) => {
        this.logger.error(
          `Low-stock alert job ${job?.id} failed: ${err.message}`,
          err.stack,
        );
      });

      this.receiptWorker.on('failed', (job, err) => {
        this.logger.error(
          `Receipt job ${job?.id} failed: ${err.message}`,
          err.stack,
        );
      });
    } catch (err) {
      this.logger.warn(
        `Worker initialization failed: ${(err as Error).message}`,
      );
    }
  }

  async onModuleInit() {
    this.logger.log('Email worker service initialized');
  }
}
