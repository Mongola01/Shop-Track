import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  const currentSettings = {
    id: 1,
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
    defaultTaxRate: 0,
    pricesIncludeTax: false,
    defaultReorderLevel: 5,
    allowNegativeStock: false,
    costingMethod: 'LastPurchase',
    acceptedPaymentMethods: ['Cash', 'Mobile Money'],
    returnWindowDays: 30,
    cancellationWindowDays: 1,
    discountLimitsByRole: {},
  };

  it('returns the configured business-day range in the supplied time zone', () => {
    const service = new SettingsService({} as never);

    const range = service.getBusinessDayRange(
      new Date('2026-12-22T12:00:00.000Z'),
      'Africa/Blantyre',
    );

    expect(range.start.toISOString()).toBe('2026-12-21T22:00:00.000Z');
    expect(range.end.toISOString()).toBe('2026-12-22T21:59:59.999Z');
  });

  it('rejects invalid time zones before opening a transaction', async () => {
    const prisma = { $transaction: jest.fn() };
    const service = new SettingsService(prisma as never);

    await expect(
      service.updateSettings(1, undefined, { timeZone: 'Mars/Olympus' }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects negative tax rates before opening a transaction', async () => {
    const prisma = { $transaction: jest.fn() };
    const service = new SettingsService(prisma as never);

    await expect(
      service.updateSettings(1, undefined, { defaultTaxRate: -1 }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('persists settings and their audit entry in the same transaction', async () => {
    const updatedSettings = { ...currentSettings, businessName: 'New Name' };
    const transaction = {
      businessSettings: {
        findUnique: jest.fn().mockResolvedValue(currentSettings),
        update: jest.fn().mockResolvedValue(updatedSettings),
      },
      auditLog: { create: jest.fn().mockResolvedValue({ id: 1 }) },
    };
    const prisma = {
      $transaction: jest.fn((callback) => callback(transaction)),
    };
    const service = new SettingsService(prisma as never);

    const result = await service.updateSettings(42, '127.0.0.1', {
      businessName: 'New Name',
    });

    expect(result).toEqual(updatedSettings);
    expect(transaction.businessSettings.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: { businessName: 'New Name' },
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorUserId: 42,
          action: 'SETTINGS_UPDATED',
          entityType: 'BusinessSettings',
          ipAddress: '127.0.0.1',
          summary: {
            changes: [
              {
                setting: 'businessName',
                previous: '"ShopTrack"',
                updated: '"New Name"',
              },
            ],
          },
        }),
      }),
    );
  });

  it('reports a missing singleton settings record instead of returning an implicit fallback', async () => {
    const prisma = {
      businessSettings: { findUnique: jest.fn().mockResolvedValue(null) },
    };
    const service = new SettingsService(prisma as never);

    await expect(service.getSettings()).rejects.toThrow(NotFoundException);
  });
});
