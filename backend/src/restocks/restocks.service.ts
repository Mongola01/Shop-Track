import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { User } from '@prisma/client';
import { CreateRestockDto } from './dto/create-restock.dto';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class RestocksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService,
  ) {}

  // ─── GET ALL ─────────────────────────────────────────────────────────────────

  async findAll() {
    return this.prisma.restock.findMany({
      include: {
        product: { select: { id: true, name: true, category: true } },
        addedBy: { select: { id: true, name: true, username: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── CREATE ──────────────────────────────────────────────────────────────────

  async create(user: User, dto: CreateRestockDto) {
    const { productId, quantity, unitCost } = dto;
    const settings = await this.settingsService.getSettings();

    // Transaction: update product stock + cost, then create restock record atomically
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });

      if (!product) {
        throw new BadRequestException('Product not found');
      }

      const restockUnitCost = unitCost ?? Number(product.unitCost);
      const newQuantity = product.quantity + quantity;
      const newUnitCost =
        settings.costingMethod === 'WeightedAverage' && newQuantity > 0
          ? (Number(product.unitCost) * product.quantity +
              restockUnitCost * quantity) /
            newQuantity
          : restockUnitCost;

      await tx.product.update({
        where: { id: productId },
        data: {
          quantity: { increment: quantity },
          unitCost: newUnitCost,
          updatedById: user.id,
        },
      });

      return tx.restock.create({
        data: {
          productId,
          quantity,
          unitCost: restockUnitCost,
          currencyCode: settings.currencyCode,
          currencySymbol: settings.currencySymbol,
          addedById: user.id,
        },
        include: {
          product: { select: { id: true, name: true } },
          addedBy: { select: { id: true, name: true, username: true } },
        },
      });
    });
  }
}
