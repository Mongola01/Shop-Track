import { BadRequestException, ConflictException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from 'src/prisma/prisma.service';
import { CategoriesQueryDto } from './dto/categories-query.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;
  const prisma = {
    product: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    category: { findUnique: jest.fn() },
    sale: { count: jest.fn() },
    restock: { count: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProductsService(prisma as unknown as PrismaService);
  });

  it('validates required names and non-negative selling prices', async () => {
    const dto = plainToInstance(CreateProductDto, {
      name: '  ',
      categoryId: 2,
      unitOfMeasure: 'each',
      price: -1,
    });

    const errors = await validate(dto);

    expect(errors.map(({ property }) => property)).toEqual(
      expect.arrayContaining(['name', 'price']),
    );
  });

  it('rejects null for non-nullable fields in partial updates', async () => {
    const dto = plainToInstance(UpdateProductDto, { price: null });

    expect((await validate(dto)).some(({ property }) => property === 'price')).toBe(true);
  });

  it('uses the default page size and status filter for catalogue results', async () => {
    prisma.product.findMany.mockResolvedValue([]);
    prisma.product.count.mockResolvedValue(0);

    await service.findAll({ ...new ProductsQueryDto(), isActive: false });

    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 20, where: { isActive: false } }),
    );
  });

  it('rejects catalogue page sizes above 100', async () => {
    const query = plainToInstance(ProductsQueryDto, { limit: '101' });

    expect((await validate(query)).some(({ property }) => property === 'limit')).toBe(true);
  });

  it('rejects category page sizes above 100', async () => {
    const query = plainToInstance(CategoriesQueryDto, { limit: '101' });

    expect((await validate(query)).some(({ property }) => property === 'limit')).toBe(true);
  });

  it('rejects a SKU already assigned to another item', async () => {
    prisma.category.findUnique.mockResolvedValue({ id: 2, isActive: true });
    prisma.product.findFirst.mockResolvedValue({ id: 8 });

    await expect(
      service.create(
        {
          name: 'Widget',
          sku: 'wid-001',
          categoryId: 2,
          unitOfMeasure: 'each',
          price: 4.5,
        } as CreateProductDto,
        { id: 1 },
      ),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.product.create).not.toHaveBeenCalled();
  });

  it('refuses to delete an item with sales or stock history', async () => {
    prisma.product.findUnique.mockResolvedValue({ id: 5 });
    prisma.sale.count.mockResolvedValue(0);
    prisma.restock.count.mockResolvedValue(1);

    await expect(service.removeOne(5)).rejects.toThrow(ConflictException);
    expect(prisma.product.delete).not.toHaveBeenCalled();
  });
});
