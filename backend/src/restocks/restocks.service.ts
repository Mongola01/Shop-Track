import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { User } from '@prisma/client';
import { CreateRestockDto } from './dto/create-restock.dto';

@Injectable()
export class RestocksService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── GET ALL ─────────────────────────────────────────────────────────────────

  async findAll() {
    return this.prisma.restock.findMany({
      include: {
        product: {
          select: { id: true, name: true, category: { select: { id: true, name: true } } },
        },
        addedBy: { select: { id: true, name: true, username: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── CREATE ──────────────────────────────────────────────────────────────────

  async create(user: User, dto: CreateRestockDto) {
    const { productId, quantity, unitCost } = dto;

    // Transaction: update product stock + cost, then create restock record atomically
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });

      if (!product) {
        throw new BadRequestException('Product not found');
      }
      if (!product.isActive) {
        throw new BadRequestException('Inactive products cannot be restocked');
      }

      await tx.product.update({
        where: { id: productId },
        data: {
          quantity: { increment: quantity },
          unitCost: unitCost, // Update the current unit cost to the latest restock cost
          updatedById: user.id,
        },
      });

      return tx.restock.create({
        data: {
          productId,
          quantity,
          unitCost,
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