import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { UsersService } from 'src/users/users.service';
import { JwtService } from '@nestjs/jwt';
import { EmailService } from 'src/email/email/email.service';
import { loginDto } from './dtos/login.dto';
import { createAdminDto } from './dtos/create-admin.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
    private readonly prisma: PrismaService,
  ) {}

  async status() {
    const adminCount = await this.prisma.user.count({
      where: { role: 'Admin' },
    });

    return {
      setupCompleted: adminCount > 0,
      message:
        adminCount > 0
          ? 'Admin account already exists. You can now login.'
          : 'No admin account found. Please run the setup endpoint first.',
      adminCount,
    };
  }

  async setup(createAdminDto: createAdminDto) {
    const adminExists = await this.prisma.user.count({
      where: { role: 'Admin' },
    });

    if (adminExists > 0) {
      throw new BadRequestException('Admin already exists');
    }

    const user = await this.usersService.createUser(
      createAdminDto.name,
      createAdminDto.username,
      createAdminDto.password,
      createAdminDto.email,
      'Admin',
    );

    const tokens = await this.issueTokens(user.id, user.username, user.role);

    return {
      message: 'Admin account created successfully',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    };
  }

  async login(loginDto: loginDto) {
    if (!loginDto.username || !loginDto.password) {
      throw new BadRequestException('Username and password are required');
    }

    let user = await this.usersService.findUserbyUsername(loginDto.username);
    if (!user && loginDto.username.includes('@')) {
      user = await this.usersService.findByEmail(loginDto.username);
    }

    if (!user) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const tokens = await this.issueTokens(user.id, user.username, user.role);

    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
    };
  }

  async getCurrentUser(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Account is no longer available');
    }

    return user;
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: process.env.JWT_SECRET!,
      });

      if (payload.type !== 'refresh') {
        throw new ForbiddenException('Invalid token type');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, username: true, role: true },
      });

      if (!user) {
        throw new ForbiddenException('Token has been revoked');
      }

      const tokens = await this.issueTokens(user.id, user.username, user.role);

      return {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
      };
    } catch {
      throw new ForbiddenException('Invalid or expired refresh token');
    }
  }

  async logout() {
    return { message: 'Logged out successfully' };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      return {
        message:
          'If that email exists in our system, a reset token has been sent.',
      };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = await bcrypt.hash(rawToken, 10);
    const expiry = new Date(Date.now() + 60 * 60 * 1000);

    await this.usersService.saveResetToken(user.id, hashedToken, expiry);

    const emailText = `Hello ${user.name},

You requested a password reset for your ShopTrack account.

Your reset token is:

  ${rawToken}

Use this token on the POST /auth/reset-password endpoint along with your new password.

This token expires in 1 hour. If you did not request this, please ignore this email.

— ShopTrack System`;

    this.emailService
      .sendEmail(user.email, 'ShopTrack — Password Reset Token', emailText)
      .catch((err) =>
        console.error('Failed to send password reset email:', err),
      );

    return {
      message:
        'If that email exists in our system, a reset token has been sent.',
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const candidates = await this.prisma.user.findMany({
      where: {
        resetToken: { not: null },
        resetTokenExpiry: { gt: new Date() },
      },
    });

    let matchedUser: (typeof candidates)[0] | null = null;

    for (const u of candidates) {
      const isMatch = await bcrypt.compare(token, u.resetToken!);
      if (isMatch) {
        matchedUser = u;
        break;
      }
    }

    if (!matchedUser) {
      throw new BadRequestException('Invalid or expired reset token.');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.usersService.updatePassword(matchedUser.id, hashedPassword);
    await this.usersService.clearResetToken(matchedUser.id);

    return {
      message:
        'Password reset successfully. You can now login with your new password.',
    };
  }

  private async issueTokens(userId: number, username: string, role: string) {
    const payload = {
      sub: userId,
      username,
      role,
    };

    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(
        { ...payload, type: 'refresh' },
        { expiresIn: '7d' },
      ),
    ]);

    return { access_token, refresh_token };
  }
}
