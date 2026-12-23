import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from 'src/users/users.service';
import { JwtService } from '@nestjs/jwt';
import { EmailService } from 'src/email/email/email.service';
import { PrismaService } from 'src/prisma/prisma.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    setup: jest.Mock;
    login: jest.Mock;
    getCurrentUser: jest.Mock;
    forgotPassword: jest.Mock;
    resetPassword: jest.Mock;
    status: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      setup: jest.fn(),
      login: jest.fn(),
      getCurrentUser: jest.fn(),
      forgotPassword: jest.fn(),
      resetPassword: jest.fn(),
      status: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([{ name: 'auth', ttl: 60000, limit: 10 }]),
      ],
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: UsersService, useValue: {} },
        { provide: JwtService, useValue: {} },
        { provide: EmailService, useValue: {} },
        { provide: PrismaService, useValue: {} },
        { provide: ConfigService, useValue: { get: jest.fn() } },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: jest.fn().mockResolvedValue(true) })
      .compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call authService.setup on setup()', async () => {
    const dto = {
      name: 'Admin',
      username: 'adminuser',
      email: 'a@b.com',
      password: 'pass1234',
    };
    authService.setup.mockResolvedValue({
      message: 'Admin account created successfully',
    });

    const mockRes = { cookie: jest.fn() } as any;
    const result = await controller.setup(dto, mockRes);

    expect(result).toEqual({ message: 'Admin account created successfully' });
  });

  it('should call authService.login on login()', async () => {
    const dto = { username: 'adminuser', password: 'pass1234' };
    authService.login.mockResolvedValue({
      access_token: 'token',
      refresh_token: 'refresh',
    });

    const mockRes = { cookie: jest.fn() } as any;
    const result = await controller.login(dto, mockRes);

    expect(result).toEqual({
      access_token: 'token',
      refresh_token: 'refresh',
    });
    expect(mockRes.cookie).toHaveBeenCalled();
  });

  it('should return the current authenticated account from auth/me', async () => {
    const user = {
      id: 1,
      name: 'Admin',
      username: 'admin',
      email: 'admin@example.com',
      role: 'Admin',
    };
    authService.getCurrentUser.mockResolvedValue(user);

    await expect(controller.me({ user: { id: 1 } })).resolves.toEqual(user);
    expect(authService.getCurrentUser).toHaveBeenCalledWith(1);
  });

  it('should call authService.status on status()', async () => {
    authService.status.mockResolvedValue({
      setupCompleted: true,
      adminCount: 1,
    });

    const result = await controller.status();

    expect(result).toEqual({ setupCompleted: true, adminCount: 1 });
  });
});
