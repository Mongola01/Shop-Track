import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CacheService } from 'src/cache/cache.service';
import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';

type SafeUser = Omit<User, 'password'>;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheService: CacheService,
  ) {}

  async createUser(
    name: string,
    username: string,
    password: string,
    email: string,
    role: 'Owner' | 'Manager' | 'Cashier' | 'Auditor',
  ): Promise<SafeUser> {
    const emailExists = await this.prisma.user.findUnique({ where: { email } });
    if (emailExists) throw new BadRequestException('Email already exists');

    const usernameExists = await this.prisma.user.findUnique({
      where: { username },
    });
    if (usernameExists) throw new BadRequestException('Username already exists');

    const hashedPassword = await bcrypt.hash(password, 10);

    const { password: _, ...user } = await this.prisma.user.create({
      data: { name, username, email, password: hashedPassword, role: role as Role },
    });

    if (role === 'Owner') {
      await this.cacheService.invalidateAdminsCache();
    }

    return user;
  }

  // ─── GET ALL ─────────────────────────────────────────────────────────────────

  async findAll(filters: UserFilterDto = {}): Promise<SafeUser[]> {
    const { role, search } = filters;

    const users = await this.prisma.user.findMany({
      where: {
        ...(role ? { role: role as Role } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { username: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return users.map(({ password: _, ...u }) => u);
  }

  // ─── FIND BY ID ──────────────────────────────────────────────────────────────

  async findById(id: number): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);
    return user;
  }

  async findUserById(id: number): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  // ─── FIND BY USERNAME ────────────────────────────────────────────────────────

  async findUserbyUsername(username: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { username } });
  }

  // ─── FIND BY EMAIL ───────────────────────────────────────────────────────────

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findUserByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  // ─── FIND BY ROLE ────────────────────────────────────────────────────────────

  async findUserbyRole(role: 'Owner' | 'Cashier'): Promise<User[]> {
    return this.prisma.user.findMany({ where: { role: role as Role } });
  }

  // ─── RESET TOKEN ─────────────────────────────────────────────────────────────

  async saveResetToken(
    userId: number,
    hashedToken: string,
    expiry: Date,
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { resetToken: hashedToken, resetTokenExpiry: expiry },
    });
  }

  async clearResetToken(userId: number): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { resetToken: null, resetTokenExpiry: null },
    });
  }

  // ─── UPDATE PASSWORD ─────────────────────────────────────────────────────────

  async updatePassword(userId: number, hashedPassword: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  }

  // ─── UPDATE USER ─────────────────────────────────────────────────────────────

  async updateUser(id: number, updateUserDto: UpdateUserDto): Promise<SafeUser> {
    const user = await this.findById(id);

    if (updateUserDto.username && updateUserDto.username !== user.username) {
      const existing = await this.prisma.user.findUnique({
        where: { username: updateUserDto.username },
      });
      if (existing) throw new BadRequestException('Username already taken');
    }

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existing = await this.prisma.user.findUnique({
        where: { email: updateUserDto.email },
      });
      if (existing) throw new BadRequestException('Email already in use');
    }

    if (updateUserDto.password) {
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    const { password: _, ...updated } = await this.prisma.user.update({
      where: { id },
      data: updateUserDto,
    });

    if (updated.role === 'Owner') {
      await this.cacheService.invalidateAdminsCache();
    }

    return updated;
  }

  // ─── DELETE USER ─────────────────────────────────────────────────────────────

  async deleteUser(id: number): Promise<string> {
    const user = await this.findById(id);

    if (user.role === 'Owner' || (user.role as string) === 'Admin') {
      const adminCount = await this.prisma.user.count({
        where: { role: 'Owner' },
      });
      if (adminCount <= 1) {
        throw new BadRequestException(
          'Cannot delete the last administrator. The system must have at least one admin.',
        );
      }
    }

    await this.prisma.user.delete({ where: { id } });

    if (user.role === 'Owner' || (user.role as string) === 'Admin') {
      await this.cacheService.invalidateAdminsCache();
    }

    return `User ${user.username} (ID: ${id}) has been deleted successfully`;
  }

  // ─── CLEAR ALL (system reset) ────────────────────────────────────────────────

  async clearAllData() {
    await this.prisma.user.deleteMany({});
    return { message: 'All users have been cleared. You can now create a new admin.' };
  }
}