import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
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

  // ─── STATUS CHECK ────────────────────────────────────────────────────────────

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

  // ─── FIRST TIME SETUP ────────────────────────────────────────────────────────

  async setup(createAdminDto: createAdminDto) {
    const adminExists = await this.prisma.user.count({
      where: { role: 'Admin' },
    });

    if (adminExists > 0) {
      throw new BadRequestException('Admin already exists');
    }

    await this.usersService.createUser(
      createAdminDto.name,
      createAdminDto.username,
      createAdminDto.password,
      createAdminDto.email,
      'Admin',
    );

    return { message: 'Admin account created successfully' };
  }

  // ─── LOGIN ───────────────────────────────────────────────────────────────────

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

    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };

    const access_token = await this.jwtService.signAsync(payload);

    return {
      access_token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    };
  }

  // ─── FORGOT PASSWORD ─────────────────────────────────────────────────────────

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);

    // Return same message whether email exists or not — prevents user enumeration
    if (!user) {
      return {
        message:
          'If that email exists in our system, a reset token has been sent.',
      };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = await bcrypt.hash(rawToken, 10);
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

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
      .catch((err) => console.error('Failed to send password reset email:', err));

    return { message: 'If that email exists in our system, a reset token has been sent.' };
  }

  // ─── RESET PASSWORD ──────────────────────────────────────────────────────────

  async resetPassword(token: string, newPassword: string) {
    // Find user by token expiry still valid — then validate hash
    // This avoids scanning all users (O(n)); we fetch only users with a non-expired token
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
}
