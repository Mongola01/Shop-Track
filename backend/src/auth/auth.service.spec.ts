import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from 'src/users/users.service';
import { JwtService } from '@nestjs/jwt';
import { EmailService } from 'src/email/email/email.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';

jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: {
    findUserbyUsername: jest.Mock;
    findByEmail: jest.Mock;
    createUser: jest.Mock;
    saveResetToken: jest.Mock;
    updatePassword: jest.Mock;
    clearResetToken: jest.Mock;
  };
  let jwtService: { signAsync: jest.Mock };
  let emailService: { sendEmail: jest.Mock };
  let prisma: {
    user: {
      count: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  const mockAdmin = {
    id: 1,
    name: 'Super Admin',
    username: 'adminMaster',
    email: 'admin@example.com',
    password: '$2a$10$hashedPassword',
    role: 'Admin' as const,
  };

  beforeEach(async () => {
    usersService = {
      findUserbyUsername: jest.fn(),
      findByEmail: jest.fn(),
      createUser: jest.fn(),
      saveResetToken: jest.fn(),
      updatePassword: jest.fn(),
      clearResetToken: jest.fn(),
    };
    jwtService = { signAsync: jest.fn() };
    emailService = { sendEmail: jest.fn().mockResolvedValue({ id: 'msg-1' }) };
    prisma = {
      user: {
        count: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    (bcrypt.compare as jest.Mock).mockReset();
    (bcrypt.hash as jest.Mock).mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: EmailService, useValue: emailService },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('setup', () => {
    it('should throw if admin already exists', async () => {
      prisma.user.count.mockResolvedValue(1);

      await expect(
        service.setup({
          name: 'Admin',
          username: 'adminuser',
          email: 'admin@test.com',
          password: 'password123',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create admin and return success message', async () => {
      prisma.user.count.mockResolvedValue(0);
      jwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');
      usersService.createUser.mockResolvedValue({
        id: 1,
        name: 'Super Admin',
        username: 'adminMaster',
        email: 'admin@example.com',
        role: 'Admin',
      });

      const result = await service.setup({
        name: 'Super Admin',
        username: 'adminMaster',
        email: 'admin@example.com',
        password: 'SecurePassword123!',
      });

      expect(result).toEqual({
        message: 'Admin account created successfully',
        access_token: 'access-token',
        refresh_token: 'refresh-token',
        user: {
          id: 1,
          username: 'adminMaster',
          email: 'admin@example.com',
          role: 'Admin',
        },
      });
      expect(usersService.createUser).toHaveBeenCalledWith(
        'Super Admin',
        'adminMaster',
        'SecurePassword123!',
        'admin@example.com',
        'Admin',
      );
    });
  });

  describe('login', () => {
    it('should throw BadRequestException if username or password missing', async () => {
      await expect(
        service.login({ username: '', password: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw UnauthorizedException if user not found', async () => {
      usersService.findUserbyUsername.mockResolvedValue(null);

      await expect(
        service.login({ username: 'nouser', password: 'pass1234' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password invalid', async () => {
      const user = { ...mockAdmin, password: '$2a$10$hashedPassword' };
      usersService.findUserbyUsername.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ username: 'adminMaster', password: 'wrongpassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return JWT token on successful login', async () => {
      const user = { ...mockAdmin, password: '$2a$10$hashedPassword' };
      usersService.findUserbyUsername.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');

      const result = await service.login({
        username: 'adminMaster',
        password: 'SecurePassword123!',
      });

      expect(result).toEqual({
        access_token: 'access-token',
        refresh_token: 'refresh-token',
      });
      expect(jwtService.signAsync).toHaveBeenNthCalledWith(1, {
        sub: 1,
        username: 'adminMaster',
        role: 'Admin',
      });
      expect(jwtService.signAsync).toHaveBeenNthCalledWith(
        2,
        {
          sub: 1,
          username: 'adminMaster',
          role: 'Admin',
          type: 'refresh',
        },
        { expiresIn: '7d' },
      );
    });

    describe('getCurrentUser', () => {
      it('returns account details without password data', async () => {
        const currentUser = {
          id: 1,
          name: 'Super Admin',
          username: 'adminMaster',
          email: 'admin@example.com',
          role: 'Admin',
        };
        prisma.user.findUnique.mockResolvedValue(currentUser);

        await expect(service.getCurrentUser(1)).resolves.toEqual(currentUser);
        expect(prisma.user.findUnique).toHaveBeenCalledWith({
          where: { id: 1 },
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,
          },
        });
      });
    });
  });

  describe('forgotPassword', () => {
    it('should return generic message if email not found', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      const result = await service.forgotPassword('nonexistent@test.com');

      expect(result.message).toContain('reset token has been sent');
      expect(emailService.sendEmail).not.toHaveBeenCalled();
    });

    it('should generate token, save it, and send email if user exists', async () => {
      usersService.findByEmail.mockResolvedValue(mockAdmin);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedToken');

      const result = await service.forgotPassword('admin@example.com');

      expect(usersService.saveResetToken).toHaveBeenCalledWith(
        mockAdmin.id,
        'hashedToken',
        expect.any(Date),
      );
      expect(emailService.sendEmail).toHaveBeenCalled();
      expect(result.message).toContain('reset token has been sent');
    });
  });

  describe('resetPassword', () => {
    it('should throw BadRequestException if token invalid or expired', async () => {
      prisma.user.findMany.mockResolvedValue([]);

      await expect(
        service.resetPassword('invalid-token', 'newpassword123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reset password if token matches', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hashed-password');
      prisma.user.findMany.mockResolvedValue([mockAdmin]);

      const result = await service.resetPassword(
        'valid-token',
        'newpassword123',
      );

      expect(usersService.updatePassword).toHaveBeenCalledWith(
        mockAdmin.id,
        'new-hashed-password',
      );
      expect(usersService.clearResetToken).toHaveBeenCalledWith(mockAdmin.id);
      expect(result.message).toContain('reset successfully');
    });
  });

  describe('status', () => {
    it('should report setup not completed when no admins exist', async () => {
      prisma.user.count.mockResolvedValue(0);

      const result = await service.status();

      expect(result.setupCompleted).toBe(false);
      expect(result.adminCount).toBe(0);
    });

    it('should report setup completed when admin exists', async () => {
      prisma.user.count.mockResolvedValue(1);

      const result = await service.status();

      expect(result.setupCompleted).toBe(true);
      expect(result.adminCount).toBe(1);
    });
  });
});
