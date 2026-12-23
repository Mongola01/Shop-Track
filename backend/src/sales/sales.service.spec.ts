import { Test, TestingModule } from '@nestjs/testing';
import { SalesService } from './sales.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { PdfService } from 'src/pdf/pdf.service';
import { EmailService } from 'src/email/email/email.service';
import { QueuesService } from 'src/queues/queues.service';
import { CacheService } from 'src/cache/cache.service';
import { SettingsService } from 'src/settings/settings.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';

describe('SalesService', () => {
  let service: SalesService;
  let prisma: {
    product: { findUnique: jest.Mock; update: jest.Mock; findMany: jest.Mock };
    sale: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      delete: jest.Mock;
      aggregate: jest.Mock;
      groupBy: jest.Mock;
    };
    user: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let pdf: { generateReceiptPdf: jest.Mock };
  let email: {
    sendEmailWithAttachment: jest.Mock;
    sendLowStockAlert: jest.Mock;
    sendEmail: jest.Mock;
  };
  let queues: {
    addLowStockAlertJob: jest.Mock;
    addReceiptJob: jest.Mock;
    addEmailJob: jest.Mock;
  };
  let cache: { getAdmins: jest.Mock; invalidateAdminsCache: jest.Mock };
  let settingsService: {
    getSettings: jest.Mock;
    getBusinessDayRange: jest.Mock;
  };

  const mockUser = {
    id: 1,
    username: 'adminMaster',
    role: 'Attendant' as const,
  } as any;
  const mockProduct = {
    id: 1,
    name: 'Premium Keyboard',
    price: new Decimal(35000),
    unitCost: new Decimal(0),
    quantity: 10,
    isActive: true,
    category: 'Electronics',
    createdAt: new Date(),
    updatedAt: new Date(),
    updatedById: null,
  };

  beforeEach(async () => {
    prisma = {
      product: {
        findUnique: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      sale: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
        aggregate: jest.fn(),
        groupBy: jest.fn(),
      },
      user: {
        findMany: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    pdf = { generateReceiptPdf: jest.fn() };
    email = {
      sendEmailWithAttachment: jest.fn(),
      sendLowStockAlert: jest.fn(),
      sendEmail: jest.fn(),
    };

    queues = {
      addLowStockAlertJob: jest.fn().mockResolvedValue({ id: 'job1' }),
      addReceiptJob: jest.fn().mockResolvedValue({ id: 'job2' }),
      addEmailJob: jest.fn().mockResolvedValue({ id: 'job3' }),
    };

    cache = {
      getAdmins: jest.fn().mockResolvedValue([]),
      invalidateAdminsCache: jest.fn(),
    };
    settingsService = {
      getSettings: jest.fn().mockResolvedValue({
        businessName: 'ShopTrack',
        address: '',
        phone: '',
        email: '',
        currencyCode: 'MWK',
        currencySymbol: 'MK',
        decimalPlaces: 2,
        timeZone: 'Africa/Blantyre',
        receiptHeader: '',
        receiptFooter: '',
        taxEnabled: false,
        defaultTaxRate: new Decimal(0),
        pricesIncludeTax: false,
        defaultReorderLevel: 5,
        allowNegativeStock: false,
        costingMethod: 'LastPurchase',
        acceptedPaymentMethods: ['Cash', 'Mobile Money'],
      }),
      getBusinessDayRange: jest.fn().mockReturnValue({
        start: new Date(),
        end: new Date(),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: PrismaService, useValue: prisma },
        { provide: PdfService, useValue: pdf },
        { provide: EmailService, useValue: email },
        { provide: QueuesService, useValue: queues },
        { provide: CacheService, useValue: cache },
        { provide: SettingsService, useValue: settingsService },
      ],
    }).compile();

    service = module.get<SalesService>(SalesService);
  });

  describe('recordSale', () => {
    it('should throw NotFoundException if product not found', async () => {
      prisma.product.findUnique.mockResolvedValue(null);

      await expect(
        service.recordSale(mockUser, { productId: 999, quantity: 2 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if insufficient stock', async () => {
      prisma.product.findUnique.mockResolvedValue({
        ...mockProduct,
        quantity: 1,
      });

      await expect(
        service.recordSale(mockUser, { productId: 1, quantity: 2 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create a sale and decrement stock via transaction', async () => {
      const updatedProduct = { ...mockProduct, quantity: 8 };
      const savedSale = {
        id: 1,
        productId: 1,
        soldById: 1,
        quantity: 2,
        unitPrice: new Decimal(35000),
        unitCost: new Decimal(0),
        totalAmount: new Decimal(70000),
        totalCost: new Decimal(0),
        createdAt: new Date(),
        product: mockProduct,
        soldBy: mockUser,
      };

      prisma.$transaction.mockImplementation(async (cb) => cb(prisma));
      prisma.product.findUnique.mockResolvedValue(mockProduct);
      prisma.product.update.mockResolvedValue(updatedProduct);
      prisma.sale.create.mockResolvedValue(savedSale);
      prisma.user.findMany.mockResolvedValue([]);
      cache.getAdmins.mockResolvedValue([]);

      const result = await service.recordSale(mockUser, {
        productId: 1,
        quantity: 2,
      });

      expect(prisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(prisma.sale.create).toHaveBeenCalled();
      expect(prisma.sale.create.mock.calls[0][0].data.settingsSnapshot).toEqual(
        expect.objectContaining({
          currencyCode: 'MWK',
          timeZone: 'Africa/Blantyre',
        }),
      );
      expect(result).toEqual(savedSale);
    });

    it('applies configured tax and records the payment and settings snapshot', async () => {
      prisma.$transaction.mockImplementation(async (callback) =>
        callback(prisma),
      );
      prisma.product.findUnique.mockResolvedValue(mockProduct);
      prisma.product.update.mockResolvedValue({
        ...mockProduct,
        quantity: 9,
      });
      prisma.sale.create.mockImplementation(({ data }) =>
        Promise.resolve({
          ...data,
          id: 8,
          createdAt: new Date(),
          product: mockProduct,
          soldBy: mockUser,
        }),
      );
      settingsService.getSettings.mockResolvedValue({
        ...(await settingsService.getSettings()),
        taxEnabled: true,
        defaultTaxRate: new Decimal(16.5),
      });

      await service.recordSale(mockUser, {
        productId: 1,
        quantity: 1,
        paymentMethod: 'Mobile Money',
      });

      expect(prisma.sale.create.mock.calls[0][0].data).toEqual(
        expect.objectContaining({
          totalAmount: 40775,
          taxRate: 16.5,
          taxAmount: 5775,
          paymentMethod: 'Mobile Money',
          settingsSnapshot: expect.objectContaining({
            taxEnabled: true,
            taxRate: 16.5,
          }),
        }),
      );
    });

    it('should trigger low stock alert when quantity <= 5', async () => {
      const lowStockProduct = { ...mockProduct, quantity: 5 };
      const updatedProduct = { ...mockProduct, quantity: 3 };
      const savedSale = {
        id: 2,
        productId: 1,
        soldById: 1,
        quantity: 2,
        unitPrice: new Decimal(35000),
        unitCost: new Decimal(0),
        totalAmount: new Decimal(70000),
        totalCost: new Decimal(0),
        createdAt: new Date(),
        product: mockProduct,
        soldBy: mockUser,
      };

      prisma.$transaction.mockImplementation(async (cb) => {
        const tx = {
          ...prisma,
          product: {
            update: jest.fn().mockResolvedValue(updatedProduct),
          },
          sale: {
            create: jest.fn().mockResolvedValue(savedSale),
          },
          user: {
            findMany: jest
              .fn()
              .mockResolvedValue([{ email: 'admin@test.com' }]),
          },
        };
        return cb(tx);
      });
      prisma.product.findUnique.mockResolvedValue(lowStockProduct);

      await service.recordSale(mockUser, { productId: 1, quantity: 2 });

      expect(queues.addLowStockAlertJob).toHaveBeenCalledWith(
        expect.objectContaining({
          productId: 1,
          productName: 'Premium Keyboard',
          currentStock: 3,
        }),
      );
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException if sale not found', async () => {
      prisma.sale.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });

    it('should delete the sale and restore product stock via transaction', async () => {
      const sale = {
        id: 1,
        productId: 5,
        quantity: 3,
        soldById: 1,
        unitPrice: new Decimal(1000),
        unitCost: new Decimal(500),
        totalAmount: new Decimal(3000),
        totalCost: new Decimal(1500),
        createdAt: new Date(),
      };

      prisma.sale.findUnique.mockResolvedValue(sale);
      prisma.$transaction.mockImplementation(async (cb) => cb(prisma));

      const result = await service.remove(1);

      expect(prisma.sale.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(prisma.sale.delete).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(prisma.product.update).toHaveBeenCalledWith({
        where: { id: 5 },
        data: { quantity: { increment: 3 } },
      });
      expect(result).toEqual(sale);
    });

    it('should restore exact quantity sold', async () => {
      const sale = {
        id: 2,
        productId: 7,
        quantity: 10,
        soldById: 1,
        unitPrice: new Decimal(500),
        unitCost: new Decimal(200),
        totalAmount: new Decimal(5000),
        totalCost: new Decimal(2000),
        createdAt: new Date(),
      };

      prisma.sale.findUnique.mockResolvedValue(sale);
      prisma.$transaction.mockImplementation(async (cb) => cb(prisma));

      await service.remove(2);

      expect(prisma.product.update).toHaveBeenCalledWith({
        where: { id: 7 },
        data: { quantity: { increment: 10 } },
      });
    });
  });

  describe('returnSale', () => {
    it('should throw NotFoundException if sale not found', async () => {
      prisma.sale.findUnique.mockResolvedValue(null);

      await expect(service.returnSale(mockUser, 999, {})).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if sale already returned', async () => {
      const returnedSale = {
        id: 1,
        productId: 1,
        soldById: 1,
        quantity: 2,
        totalAmount: new Decimal(70000),
        product: mockProduct,
        soldBy: mockUser,
        createdAt: new Date(),
        returnedAt: new Date(),
      };

      prisma.sale.findUnique.mockResolvedValue(returnedSale);

      await expect(service.returnSale(mockUser, 1, {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should deny access for attendant viewing others returns', async () => {
      const attendant = {
        id: 2,
        username: 'attendant',
        role: 'Attendant' as const,
      } as any;
      const saleFromOther = {
        id: 1,
        productId: 1,
        soldById: 99,
        quantity: 2,
        createdAt: new Date(),
        totalAmount: new Decimal(70000),
        product: mockProduct,
        soldBy: { name: 'Other' },
        returnedAt: null,
      };

      prisma.sale.findUnique.mockResolvedValue(saleFromOther);

      await expect(service.returnSale(attendant, 1, {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should restore stock and mark sale as returned via transaction', async () => {
      const sale = {
        id: 1,
        productId: 5,
        soldById: 1,
        quantity: 3,
        createdAt: new Date(),
        totalAmount: new Decimal(90000),
        product: mockProduct,
        soldBy: { name: 'Admin' },
        returnedAt: null,
      };

      const updatedProduct = { ...mockProduct, quantity: 13 };
      const updatedSale = {
        id: 1,
        productId: 5,
        soldById: 1,
        quantity: 3,
        totalAmount: new Decimal(90000),
        returnedAt: new Date(),
        returnReason: 'Defective',
        updatedById: 1,
      };

      prisma.sale.findUnique.mockResolvedValue(sale);
      prisma.$transaction.mockImplementation(async (cb) => {
        const tx = {
          ...prisma,
          product: { update: jest.fn().mockResolvedValue(updatedProduct) },
          sale: { update: jest.fn().mockResolvedValue(updatedSale) },
        };
        return cb(tx);
      });

      const result = await service.returnSale(mockUser, 1, {
        reason: 'Defective',
      });

      expect(result.quantityRestored).toBe(3);
      expect(result.currentStock).toBe(13);
      expect(result.refundAmount).toBe(90000);
      expect(result.returnedAt).toBeDefined();
    });
  });

  describe('findAll', () => {
    it('should return all sales for admin', async () => {
      const admin = { id: 1, username: 'admin', role: 'Admin' as const } as any;
      const mockSales = [
        {
          id: 1,
          product: { id: 1, name: 'Keyboard', category: 'Electronics' },
          soldBy: { id: 1, name: 'Admin', username: 'admin' },
          createdAt: new Date(),
        },
      ];

      prisma.sale.findMany.mockResolvedValue(mockSales);

      const result = await service.findAll(admin);

      expect(prisma.sale.findMany).toHaveBeenCalledWith({
        where: {},
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual(mockSales);
    });

    it('should return only own sales for attendant', async () => {
      const attendant = {
        id: 2,
        username: 'attendant',
        role: 'Attendant' as const,
      } as any;

      await service.findAll(attendant);

      expect(prisma.sale.findMany).toHaveBeenCalledWith({
        where: { soldById: 2 },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('summary', () => {
    it('should calculate totals correctly', async () => {
      prisma.sale.aggregate.mockResolvedValue({
        _count: { id: 5 },
        _sum: { totalAmount: 100000, totalCost: 60000 },
      });

      const result = await service.summary();

      expect(result).toEqual({
        totalSales: 5,
        totalRevenue: 100000,
        totalCost: 60000,
        grossProfit: 40000,
      });
    });

    it('should handle null sums', async () => {
      prisma.sale.aggregate.mockResolvedValue({
        _count: { id: 0 },
        _sum: { totalAmount: null, totalCost: null },
      });

      const result = await service.summary();

      expect(result).toEqual({
        totalSales: 0,
        totalRevenue: 0,
        totalCost: 0,
        grossProfit: 0,
      });
    });
  });

  describe('getReceipt', () => {
    it('should throw NotFoundException if sale not found', async () => {
      prisma.sale.findUnique.mockResolvedValue(null);

      await expect(service.getReceipt(999, mockUser)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should deny access for non-admin viewing others sales', async () => {
      const attendant = {
        id: 2,
        username: 'attendant',
        role: 'Attendant' as const,
      } as any;
      const sale = {
        id: 1,
        productId: 1,
        soldById: 99,
        quantity: 2,
        product: { name: 'Keyboard' },
        soldBy: { name: 'Other' },
        unitPrice: new Decimal(1000),
        totalAmount: new Decimal(2000),
        createdAt: new Date(),
      };

      prisma.sale.findUnique.mockResolvedValue(sale);

      await expect(service.getReceipt(1, attendant)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should allow attendant to view their own receipt', async () => {
      const attendant = {
        id: 2,
        username: 'attendant',
        role: 'Attendant' as const,
      } as any;
      const sale = {
        id: 1,
        productId: 1,
        soldById: 2,
        quantity: 2,
        product: { name: 'Keyboard' },
        soldBy: { name: 'Attendant' },
        unitPrice: new Decimal(1000),
        totalAmount: new Decimal(2000),
        createdAt: new Date(),
      };

      prisma.sale.findUnique.mockResolvedValue(sale);

      const result = await service.getReceipt(1, attendant);

      expect(result.receiptNumber).toBe('RCP-00001');
      expect(result.product).toBe('Keyboard');
    });

    it('should allow admin to view any receipt', async () => {
      const admin = { id: 1, username: 'admin', role: 'Admin' as const } as any;
      const sale = {
        id: 3,
        productId: 1,
        soldById: 99,
        quantity: 2,
        product: { name: 'Mouse' },
        soldBy: { name: 'Someone' },
        unitPrice: new Decimal(500),
        totalAmount: new Decimal(1000),
        createdAt: new Date(),
      };

      prisma.sale.findUnique.mockResolvedValue(sale);

      const result = await service.getReceipt(3, admin);

      expect(result.receiptNumber).toBe('RCP-00003');
    });
  });

  describe('summaryByProduct', () => {
    it('should return grouped summaries with product names', async () => {
      const rows = [
        {
          productId: 1,
          _sum: { totalAmount: 10000, totalCost: 6000, quantity: 2 },
          _count: { id: 2 },
        },
        {
          productId: 2,
          _sum: { totalAmount: 5000, totalCost: 3000, quantity: 1 },
          _count: { id: 1 },
        },
      ];
      const products = [
        { id: 1, name: 'Keyboard' },
        { id: 2, name: 'Mouse' },
      ];

      prisma.sale.groupBy.mockResolvedValue(rows);
      prisma.product.findMany.mockResolvedValue(products);

      const result = await service.summaryByProduct();

      expect(result).toHaveLength(2);
      expect(result[0].productName).toBe('Keyboard');
      expect(result[0].grossProfit).toBe(4000);
      expect(result[1].productName).toBe('Mouse');
    });
  });
});
