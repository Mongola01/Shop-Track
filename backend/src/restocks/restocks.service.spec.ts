import { BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { RestocksService } from './restocks.service';

describe('RestocksService', () => {
  it('rejects receiving inactive products', async () => {
    const tx = {
      product: { findUnique: jest.fn().mockResolvedValue({ id: 3, isActive: false }) },
      restock: { create: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn((callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    const service = new RestocksService(prisma as unknown as PrismaService);

    await expect(
      service.create(
        { id: 1 } as never,
        { productId: 3, quantity: 5 },
      ),
    ).rejects.toThrow(BadRequestException);
    expect(tx.restock.create).not.toHaveBeenCalled();
  });
});
