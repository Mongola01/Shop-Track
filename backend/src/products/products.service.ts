import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ProductsQueryDto) {
    const { search, category, categoryId, isActive, page = 1, limit = 20 } = query;
    const where: Prisma.ProductWhereInput = {
      ...(isActive === undefined ? {} : { isActive }),
      ...(categoryId === undefined ? {} : { categoryId }),
      ...(category
        ? {
            category: {
              is: {
                name: { equals: category, mode: 'insensitive' },
              },
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
              {
                category: {
                  is: { name: { contains: search, mode: 'insensitive' } },
                },
              },
            ],
          }
        : {}),
    };

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: true,
          updatedBy: { select: { id: true, name: true, username: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        restocks: { orderBy: { createdAt: 'desc' } },
        updatedBy: { select: { id: true, name: true, username: true } },
      },
    });

    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async findLowStock(threshold = 5) {
    return this.prisma.product.findMany({
      where: { quantity: { lte: threshold }, isActive: true },
      include: { category: true },
      orderBy: { quantity: 'asc' },
    });
  }

  async create(dto: CreateProductDto, user: { id: number }) {
    await this.ensureActiveCategory(dto.categoryId);
    const sku = this.normalizeSku(dto.sku);
    await this.ensureSkuAvailable(sku);

    try {
      return await this.prisma.product.create({
        data: { ...dto, sku, updatedById: user.id },
        include: { category: true },
      });
    } catch (error) {
      this.throwForDuplicateSku(error);
      throw error;
    }
  }

  async update(id: number, dto: UpdateProductDto, user: { id: number }) {
    await this.findOne(id);
    if (dto.categoryId !== undefined) {
      await this.ensureActiveCategory(dto.categoryId);
    }
    const sku = dto.sku === undefined ? undefined : this.normalizeSku(dto.sku);
    if (sku) await this.ensureSkuAvailable(sku, id);

    try {
      return await this.prisma.product.update({
        where: { id },
        data: { ...dto, ...(dto.sku === undefined ? {} : { sku }), updatedById: user.id },
        include: { category: true },
      });
    } catch (error) {
      this.throwForDuplicateSku(error);
      throw error;
    }
  }

  async disable(id: number, user: { id: number }) {
    await this.findOne(id);
    return this.prisma.product.update({
      where: { id },
      data: { isActive: false, updatedById: user.id },
      include: { category: true },
    });
  }

  async removeOne(id: number): Promise<{ message: string }> {
    await this.findOne(id);
    const [sales, restocks] = await Promise.all([
      this.prisma.sale.count({ where: { productId: id } }),
      this.prisma.restock.count({ where: { productId: id } }),
    ]);
    if (sales > 0 || restocks > 0) {
      throw new ConflictException(
        'Products with sales or stock movement history cannot be deleted; deactivate the product instead',
      );
    }

    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException(
          'Products with sales or stock movement history cannot be deleted; deactivate the product instead',
        );
      }
      throw error;
    }
    return { message: `Product ${id} deleted successfully` };
  }

  private async ensureActiveCategory(categoryId: number) {
    const category = await this.prisma.category.findUnique({ where: { id: categoryId } });
    if (!category || !category.isActive) {
      throw new BadRequestException('Category is invalid or inactive');
    }
  }

  private normalizeSku(sku?: string | null) {
    return sku?.trim().toUpperCase() || null;
  }

  private async ensureSkuAvailable(sku: string | null, excludedProductId?: number) {
    if (!sku) return;
    const existing = await this.prisma.product.findFirst({
      where: {
        sku,
        ...(excludedProductId === undefined ? {} : { id: { not: excludedProductId } }),
      },
      select: { id: true },
    });
    if (existing) throw new BadRequestException('SKU is already assigned to another item');
  }

  private throwForDuplicateSku(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002' &&
      Array.isArray(error.meta?.target) &&
      error.meta.target.includes('sku')
    ) {
      throw new BadRequestException('SKU is already assigned to another item');
    }
  }
}
