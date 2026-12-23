import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService,
  ) {}

  // ─── GET ALL ─────────────────────────────────────────────────────────────────

  async findAll(
    search?: string,
    category?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const skip = (page - 1) * limit;

    const where = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { category: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(category ? { category } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        include: {
          restocks: { orderBy: { createdAt: 'desc' } },
          updatedBy: { select: { id: true, name: true, username: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ─── GET ONE ─────────────────────────────────────────────────────────────────

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        restocks: { orderBy: { createdAt: 'desc' } },
        updatedBy: { select: { id: true, name: true, username: true } },
      },
    });

    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  // ─── GET LOW STOCK ───────────────────────────────────────────────────────────

  async findLowStock(threshold?: number) {
    const settings = await this.settingsService.getSettings();
    return this.prisma.product.findMany({
      where: {
        quantity: { lte: threshold ?? settings.defaultReorderLevel },
        isActive: true,
      },
      orderBy: { quantity: 'asc' },
    });
  }

  // ─── CREATE ──────────────────────────────────────────────────────────────────

  async create(dto: CreateProductDto, user: { id: number }) {
    return this.prisma.product.create({
      data: {
        ...dto,
        updatedById: user.id,
      },
    });
  }

  // ─── UPDATE ──────────────────────────────────────────────────────────────────

  async update(id: number, dto: UpdateProductDto, user: { id: number }) {
    await this.findOne(id); // throws if not found
    return this.prisma.product.update({
      where: { id },
      data: { ...dto, updatedById: user.id },
    });
  }

  // ─── SOFT DELETE (disable) ───────────────────────────────────────────────────

  async disable(id: number, user: { id: number }) {
    await this.findOne(id);
    return this.prisma.product.update({
      where: { id },
      data: { isActive: false, updatedById: user.id },
    });
  }

  // ─── HARD DELETE ─────────────────────────────────────────────────────────────

  async removeOne(id: number): Promise<{ message: string }> {
    await this.findOne(id);
    await this.prisma.product.delete({ where: { id } });
    return { message: `Product ${id} deleted successfully` };
  }
}
