import {
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import CircuitBreaker from 'opossum';

interface CircuitBreakerOptions {
  timeout: number;
  errorThresholdPercentage: number;
  resetTimeout: number;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private resend: Resend | null = null;
  private circuitBreaker: CircuitBreaker | null = null;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        'RESEND_API_KEY not configured — email sending disabled',
      );
      return;
    }

    this.resend = new Resend(apiKey);

    this.circuitBreaker = new CircuitBreaker(
      async (params: any) => {
        return await this.resend!.emails.send(params);
      },
      {
        timeout: 10000,
        errorThresholdPercentage: 50,
        resetTimeout: 30000,
      } as CircuitBreakerOptions,
    );

    this.circuitBreaker.on('open', () => {
      this.logger.error(
        'Email circuit breaker opened — Resend API unavailable',
      );
    });

    this.circuitBreaker.on('close', () => {
      this.logger.log('Email circuit breaker closed — Resend API recovered');
    });

    this.circuitBreaker.on('fallback', () => {
      this.logger.warn(
        'Email circuit breaker in fallback state — request rejected',
      );
    });
  }

  private get fromEmail(): string {
    return (
      this.configService.get<string>('EMAIL_FROM') ||
      'ShopTrack <onboarding@resend.dev>'
    );
  }

  private ensureReady(): boolean {
    if (!this.resend || !this.circuitBreaker) {
      this.logger.warn('Email service not configured — skipping send');
      return false;
    }
    return true;
  }

  async sendEmail(to: string, subject: string, html: string) {
    if (!this.ensureReady()) return;
    const params = {
      from: this.fromEmail,
      to,
      subject,
      html,
    };

    try {
      const result = await this.circuitBreaker.fire(params);
      this.logger.log(`Email sent to ${to}: ${(result as any).id}`);
      return result;
    } catch (error) {
      this.logger.error(`Error sending email to ${to}`, error?.stack || error);
      throw error;
    }
  }

  async sendLowStockAlert(
    to: string,
    productName: string,
    currentStock: number,
  ) {
    const subject = `Low Stock Alert: ${productName}`;

    const html = `
      <h3>Low Stock Alert: ${productName}</h3>
      <p>The product <strong>${productName}</strong> is running low.</p>
      <p>Current stock: <strong>${currentStock}</strong>.</p>
      <p>Please consider reordering the product soon.</p>
    `;

    return this.sendEmail(to, subject, html);
  }

  async sendDailySalesReport(
    adminEmail: string,
    totalSales: number,
    totalRevenue: number,
    settings: {
      businessName: string;
      currencySymbol: string;
      decimalPlaces: number;
      timeZone: string;
    },
  ) {
    const reportDate = new Intl.DateTimeFormat('en', {
      dateStyle: 'medium',
      timeZone: settings.timeZone,
    }).format(new Date());
    const subject = `Daily Sales Report - ${reportDate}`;
    const formattedRevenue = totalRevenue.toLocaleString('en', {
      minimumFractionDigits: settings.decimalPlaces,
      maximumFractionDigits: settings.decimalPlaces,
    });

    const html = `
      <h3>${settings.businessName} — Daily Sales Report</h3>
      <ul>
        <li>Total sales: ${totalSales}</li>
        <li>Total Revenue: ${settings.currencySymbol} ${formattedRevenue}</li>
      </ul>
      <p>Best regards,<br>${settings.businessName}</p>
    `;

    return this.sendEmail(adminEmail, subject, html);
  }

  async sendEmailWithAttachment(
    to: string,
    subject: string,
    html: string,
    pdfBuffer: Buffer,
    filename: string,
  ) {
    if (!this.ensureReady()) return;
    const params = {
      from: this.fromEmail,
      to,
      subject,
      html,
      attachments: [
        {
          filename,
          content: pdfBuffer,
        },
      ],
    };

    try {
      const result = await this.circuitBreaker.fire(params);
      this.logger.log(
        `Email with attachment sent to ${to}: ${(result as any).id}`,
      );
      return result;
    } catch (error) {
      this.logger.error(
        `Error sending email with attachment to ${to}`,
        error?.stack || error,
      );
      throw error;
    }
  }
}
