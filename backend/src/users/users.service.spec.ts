import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CacheService } from 'src/cache/cache.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
}));

import * as bcrypt from 'bcryptjs';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      deleteMany: jest.Mock;
    };
  };
  let cacheService: { invalidateAdminsCache: jest.Mock; getAdmins: jest.Mock };

  const mockUser = {
    id: 1,
    name: 'Jane Doe',
    username: 'janedoe12345',
    email: 'jane@test.com',
    password: '$2a$10$hashedPassword',
    role: 'Attendant' as const,
    resetToken: null,
    resetTokenExpiry: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
      },
    };

    cacheService = {
      invalidateAdminsCache: jest.fn().mockResolvedValue(undefined),
      getAdmins: jest.fn(),
    };

    (bcrypt.hash as jest.Mock).mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
        { provide: CacheService, useValue: cacheService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  describe('createUser', () => {
    it('should throw if email already exists', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 2, email: 'jane@test.com' });

      await expect(
        service.createUser('Jane', 'janedoe12345', 'password123', 'jane@test.com', 'Attendant'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw if username already exists', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 2, username: 'janedoe12345' });

      await expect(
        service.createUser('Jane', 'janedoe12345', 'password123', 'new@test.com', 'Attendant'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should hash password and create user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
      prisma.user.create.mockResolvedValue({
        id: 1,
        name: 'Jane Doe',
        username: 'janedoe12345',
        email: 'jane@test.com',
        role: 'Attendant',
        resetToken: null,
        resetTokenExpiry: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.createUser(
        'Jane Doe',
        'janedoe12345',
        'password123',
        'jane@test.com',
        'Attendant',
      );

      expect((result as any).password).toBeUndefined();
      expect(result.role).toBe('Attendant');
      expect(result.id).toBe(1);
    });
  });

  describe('findAll', () => {
    it('should return all users without passwords', async () => {
      prisma.user.findMany.mockResolvedValue([
        { ...mockUser, password: 'secret' },
        { ...mockUser, id: 2, username: 'user2', password: 'secret2' },
      ]);

      const result = await service.findAll({});

      expect(prisma.user.findMany).toHaveBeenCalled();
      result.forEach((u) => expect((u as any).password).toBeUndefined());
    });

    it('should apply role filter', async () => {
      prisma.user.findMany.mockResolvedValue([]);

      await service.findAll({ role: 'Admin' });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { role: 'Admin' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should apply search filter', async () => {
      prisma.user.findMany.mockResolvedValue([]);

      await service.findAll({ search: 'jane' });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { name: { contains: 'jane', mode: 'insensitive' } },
            { username: { contains: 'jane', mode: 'insensitive' } },
            { email: { contains: 'jane', mode: 'insensitive' } },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('findById', () => {
    it('should throw NotFoundException if user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findById(999)).rejects.toThrow(NotFoundException);
    });

    it('should return user when found', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findById(1);

      expect(result.id).toBe(1);
    });
  });

  describe('updateUser', () => {
    it('should throw BadRequestException if username already taken', async () => {
      prisma.user.findUnique.mockResolvedValueOnce(mockUser);
      prisma.user.findUnique.mockResolvedValueOnce({ ...mockUser, id: 99 });

      await expect(
        service.updateUser(1, { username: 'otheruser12' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should update password by hashing it', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      (bcrypt.hash as jest.Mock).mockResolvedValue('newHashed');
      prisma.user.update.mockResolvedValue({ ...mockUser, password: 'newHashed' });

      const result = await service.updateUser(1, { password: 'newpassword123' });

      expect(bcrypt.hash).toHaveBeenCalledWith('newpassword123', 10);
      expect((result as any).password).toBeUndefined();
    });
  });

  describe('deleteUser', () => {
    it('should throw BadRequestException when deleting last admin', async () => {
      const admin = { ...mockUser, role: 'Admin' as const };
      prisma.user.findUnique.mockResolvedValue(admin);
      prisma.user.count.mockResolvedValue(1);

      await expect(service.deleteUser(1)).rejects.toThrow(BadRequestException);
    });

    it('should delete user and return success message', async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.user.delete.mockResolvedValue({});

      const result = await service.deleteUser(1);

      expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toContain('deleted successfully');
    });
  });

  describe('clearAllData', () => {
    it('should clear all users', async () => {
      prisma.user.deleteMany.mockResolvedValue({ count: 5 });

      const result = await service.clearAllData();

      expect(prisma.user.deleteMany).toHaveBeenCalledWith({});
      expect(result.message).toContain('cleared');
    });
  });
});