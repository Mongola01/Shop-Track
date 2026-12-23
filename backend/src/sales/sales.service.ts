import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { PdfService } from '../pdf/pdf.service';
import { EmailService } from '../email/email/email.service';
import { QueuesService } from '../queues/queues.service';
import { CacheService } from '../cache/cache.service';
import { User } from '@prisma/client';
import { CreateReturnDto } from './dto/create-return.dto';
import { SettingsService } from '../settings/settings.service';
import { CreateSaleDto } from './dto/create-sale.dto';

@Injectable()
export class SalesService {
  private readonly logger = new Logger(SalesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly pdfService: PdfService,
    private readonly emailService: EmailService,
    private readonly queuesService: QueuesService,
    private readonly cacheService: CacheService,
    private readonly settingsService: SettingsService,
  ) {}

  async recordSale(user: User, dto: CreateSaleDto) {
    const { productId, quantity } = dto;
    const settings = await this.settingsService.getSettings();
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) throw new NotFoundException('Product not found');
    if (!settings.allowNegativeStock && product.quantity < quantity) {
      throw new BadRequestException(
        `Stock too low. Only ${product.quantity} unit(s) available.`,
      );
    }

    const paymentMethod =
      dto.paymentMethod ?? settings.acceptedPaymentMethods[0];
    if (!settings.acceptedPaymentMethods.includes(paymentMethod)) {
      throw new BadRequestException(
        'Payment method is not enabled in settings',
      );
    }

    const rate = settings.taxEnabled ? Number(settings.defaultTaxRate) : 0;
    const baseAmount = Number(product.price) * quantity;
    const taxAmount = settings.pricesIncludeTax
      ? baseAmount * (rate / (100 + rate))
      : baseAmount * (rate / 100);
    const totalAmount = settings.pricesIncludeTax
      ? baseAmount
      : baseAmount + taxAmount;
    const roundingFactor = 10 ** settings.decimalPlaces;
    const roundAmount = (amount: number) =>
      Math.round((amount + Number.EPSILON) * roundingFactor) / roundingFactor;
    const transactionSettings = {
      businessName: settings.businessName,
      address: settings.address,
      phone: settings.phone,
      email: settings.email,
      currencyCode: settings.currencyCode,
      currencySymbol: settings.currencySymbol,
      decimalPlaces: settings.decimalPlaces,
      timeZone: settings.timeZone,
      receiptHeader: settings.receiptHeader,
      receiptFooter: settings.receiptFooter,
      taxEnabled: settings.taxEnabled,
      taxRate: rate,
      pricesIncludeTax: settings.pricesIncludeTax,
    };

    const savedSale = await this.prisma.$transaction(async (tx) => {
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { quantity: { decrement: quantity } },
      });

      const sale = await tx.sale.create({
        data: {
          productId,
          soldById: user.id,
          quantity,
          unitPrice: product.price,
          unitCost: product.unitCost,
          totalAmount: roundAmount(totalAmount),
          totalCost: Number(product.unitCost) * quantity,
          taxRate: rate,
          taxAmount: roundAmount(taxAmount),
          paymentMethod,
          currencyCode: settings.currencyCode,
          currencySymbol: settings.currencySymbol,
          decimalPlaces: settings.decimalPlaces,
          settingsSnapshot: transactionSettings,
        },
        include: { product: true, soldBy: true },
      });

      if (updatedProduct.quantity <= settings.defaultReorderLevel) {
        this.logger.warn(
          `Low stock detected for product ${product.name} (ID: ${product.id}), current stock: ${updatedProduct.quantity}`,
        );
        try {
          if (process.env.ENABLE_EMAIL !== 'false') {
            await this.queuesService.addLowStockAlertJob({
              productId: product.id,
              productName: product.name,
              currentStock: updatedProduct.quantity,
            });
          }
        } catch (err) {
          this.logger.warn(
            `Low-stock alert queue skipped: ${(err as Error).message}`,
          );
        }
      }

      return sale;
    });

    try {
      if (process.env.ENABLE_EMAIL !== 'false') {
        const admins = await this.cacheService.getAdmins();
        if (admins.length > 0) {
          await this.queuesService.addReceiptJob({
            saleId: savedSale.id,
            productName: product.name,
            quantity,
            totalAmount: Number(savedSale.totalAmount),
            username: user.username,
            adminEmails: admins.map((a) => a.email),
            date: savedSale.createdAt.toISOString(),
            receiptSettings: transactionSettings,
          });
        }
      }
    } catch (err) {
      this.logger.warn(`Receipt queue skipped: ${(err as Error).message}`);
    }

    return savedSale;
  }

  // ─── GET ALL ─────────────────────────────────────────────────────────────────

  async findAll(user: User) {
    return this.prisma.sale.findMany({
      where: user.role === 'Admin' ? {} : { soldById: user.id },
      include: {
        product: { select: { id: true, name: true, category: true } },
        soldBy: { select: { id: true, name: true, username: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── SUMMARY ─────────────────────────────────────────────────────────────────

  async summary() {
    const result = await this.prisma.sale.aggregate({
      _count: { id: true },
      _sum: { totalAmount: true, totalCost: true },
    });

    const totalRevenue = Number(result._sum.totalAmount) || 0;
    const totalCost = Number(result._sum.totalCost) || 0;

    return {
      totalSales: result._count.id,
      totalRevenue,
      totalCost,
      grossProfit: totalRevenue - totalCost,
    };
  }

  // ─── SUMMARY BY PRODUCT ──────────────────────────────────────────────────────

  async summaryByProduct() {
    const rows = await this.prisma.sale.groupBy({
      by: ['productId'],
      _sum: { totalAmount: true, totalCost: true, quantity: true },
      _count: { id: true },
      orderBy: { _sum: { totalAmount: 'desc' } },
    });

    // Enrich with product name
    const productIds = rows.map((r) => r.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true },
    });
    const productMap = Object.fromEntries(products.map((p) => [p.id, p.name]));

    return rows.map((r) => ({
      productId: r.productId,
      productName: productMap[r.productId] ?? 'Unknown',
      totalQuantitySold: r._sum.quantity,
      totalRevenue: Number(r._sum.totalAmount),
      totalCost: Number(r._sum.totalCost),
      grossProfit: Number(r._sum.totalAmount) - Number(r._sum.totalCost),
      transactionCount: r._count.id,
    }));
  }

  // ─── GET RECEIPT ─────────────────────────────────────────────────────────────

  async getReceipt(saleId: number, user: User) {
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        product: true,
        soldBy: true,
      },
    });

    if (!sale) throw new NotFoundException('Sale not found');
    if (user.role !== 'Admin' && sale.soldById !== user.id) {
      throw new BadRequestException('Access denied');
    }

    const settingsSnapshot =
      sale.settingsSnapshot && typeof sale.settingsSnapshot === 'object'
        ? sale.settingsSnapshot
        : null;

    return {
      receiptNumber: `RCP-${sale.id.toString().padStart(5, '0')}`,
      date: sale.createdAt,
      product: sale.product.name,
      quantity: sale.quantity,
      unitPrice: sale.unitPrice,
      totalAmount: sale.totalAmount,
      soldBy: sale.soldBy.name,
      paymentMethod: sale.paymentMethod,
      taxAmount: sale.taxAmount,
      currencyCode: sale.currencyCode,
      currencySymbol: sale.currencySymbol,
      decimalPlaces: sale.decimalPlaces,
      settings: settingsSnapshot,
    };
  }

  // ─── REMOVE ──────────────────────────────────────────────────────────────────

  async remove(id: number) {
    const sale = await this.prisma.sale.findUnique({ where: { id } });
    if (!sale) throw new NotFoundException('Sale not found');
    const settings = await this.settingsService.getSettings();
    const cancellationDeadline =
      sale.createdAt.getTime() +
      settings.cancellationWindowDays * 24 * 60 * 60 * 1000;
    if (Date.now() > cancellationDeadline) {
      throw new BadRequestException('The cancellation window has expired');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.sale.delete({ where: { id } });
      await tx.product.update({
        where: { id: sale.productId },
        data: { quantity: { increment: sale.quantity } },
      });
      return sale;
    });
  }

  // ─── RETURN / REFUND ───────────────────────────────────────────────────────────

  async returnSale(user: User, saleId: number, dto: CreateReturnDto) {
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      include: { product: true, soldBy: true },
    });

    if (!sale) throw new NotFoundException('Sale not found');

    if (sale.returnedAt) {
      throw new BadRequestException('This sale has already been returned');
    }

    if (user.role !== 'Admin' && sale.soldById !== user.id) {
      throw new BadRequestException('Access denied');
    }

    const settings = await this.settingsService.getSettings();
    const returnDeadline =
      sale.createdAt.getTime() +
      settings.returnWindowDays * 24 * 60 * 60 * 1000;
    if (Date.now() > returnDeadline) {
      throw new BadRequestException('The return window has expired');
    }

    return this.prisma.$transaction(async (tx) => {
      const restoredProduct = await tx.product.update({
        where: { id: sale.productId },
        data: {
          quantity: { increment: sale.quantity },
          updatedById: user.id,
        },
      });

      const returnedSale = await tx.sale.update({
        where: { id: saleId },
        data: {
          returnedAt: new Date(),
          returnReason: dto.reason ?? null,
          updatedById: user.id,
        },
      });

      return {
        message: 'Sale returned and stock restored successfully',
        saleId: returnedSale.id,
        product: sale.product.name,
        quantityRestored: sale.quantity,
        currentStock: restoredProduct.quantity,
        refundAmount: Number(sale.totalAmount),
        returnedBy: user.username,
        returnedAt: returnedSale.returnedAt,
      };
    });
  }

  // ─── DAILY EMAIL REPORT ──────────────────────────────────────────────────────

  async sendDailySalesEmail(adminEmail: string) {
    const settings = await this.settingsService.getSettings();
    const { start, end } = this.settingsService.getBusinessDayRange(
      new Date(),
      settings.timeZone,
    );

    const sales = await this.prisma.sale.findMany({
      where: { createdAt: { gte: start, lte: end } },
      include: {
        product: { select: { name: true } },
        soldBy: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalRevenue = sales.reduce(
      (sum, s) => sum + Number(s.totalAmount),
      0,
    );
    const totalCost = sales.reduce((sum, s) => sum + Number(s.totalCost), 0);

    const formatCurrency = (amount: number) =>
      `${settings.currencySymbol} ${amount.toLocaleString('en', {
        minimumFractionDigits: settings.decimalPlaces,
        maximumFractionDigits: settings.decimalPlaces,
      })}`;
    const reportDate = new Intl.DateTimeFormat('en', {
      dateStyle: 'medium',
      timeZone: settings.timeZone,
    }).format(new Date());
    const escaped = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

    const rows = sales
      .map(
        (s) => `
      <tr>
        <td>${escaped(s.product.name)}</td>
        <td>${s.quantity}</td>
        <td>${formatCurrency(Number(s.unitPrice))}</td>
        <td>${formatCurrency(Number(s.totalAmount))}</td>
        <td>${escaped(s.soldBy.name)}</td>
      </tr>`,
      )
      .join('');

    const html = `
      <h2>Daily Sales — ${reportDate}</h2>
      <table border="1" cellpadding="6">
        <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th><th>Sold By</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p><strong>Total Revenue: ${formatCurrency(totalRevenue)}</strong></p>
      <p><strong>Total Cost: ${formatCurrency(totalCost)}</strong></p>
      <p><strong>Gross Profit: ${formatCurrency(totalRevenue - totalCost)}</strong></p>
      <p>Transactions: ${sales.length}</p>`;

    await this.emailService.sendEmail(
      adminEmail,
      `Daily Sales — ${reportDate}`,
      html,
    );

    return {
      message: 'Email sent',
      totalTransactions: sales.length,
      totalRevenue,
      grossProfit: totalRevenue - totalCost,
    };
  }
}
