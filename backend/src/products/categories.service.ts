import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CategoriesQueryDto } from './dto/categories-query.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ page = 1, limit = 20 }: CategoriesQueryDto) {
    const where = {};
    const [items, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' },
        include: { _count: { select: { products: true } } },
      }),
      this.prisma.category.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async create(dto: CreateCategoryDto) {
    await this.ensureNameAvailable(dto.name);
    try {
      return await this.prisma.category.create({ data: dto });
    } catch (error) {
      this.throwForDuplicateName(error);
      throw error;
    }
  }

  async update(id: number, dto: UpdateCategoryDto) {
    await this.findOne(id);
    if (dto.name !== undefined) await this.ensureNameAvailable(dto.name, id);
    try {
      return await this.prisma.category.update({ where: { id }, data: dto });
    } catch (error) {
      this.throwForDuplicateName(error);
      throw error;
    }
  }

  async deactivate(id: number) {
    await this.findOne(id);
    return this.prisma.category.update({
      where: { id },
      data: { isActive: false },
    });
  }

  private async findOne(id: number) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  private async ensureNameAvailable(name: string, excludedId?: number) {
    const existing = await this.prisma.category.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludedId === undefined ? {} : { id: { not: excludedId } }),
      },
      select: { id: true },
    });
    if (existing) throw new BadRequestException('Category name is already in use');
  }

  private throwForDuplicateName(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002' &&
      Array.isArray(error.meta?.target) &&
      error.meta.target.includes('name')
    ) {
      throw new BadRequestException('Category name is already in use');
    }
  }
}
