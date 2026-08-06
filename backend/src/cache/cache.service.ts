import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private readonly ADMINS_CACHE_KEY = 'admins:list';
  private readonly ADMINS_CACHE_TTL = 600;

  constructor(
    private readonly redisService: RedisService,
    private readonly prisma: PrismaService,
  ) {}

  async getAdmins(forceRefresh = false): Promise<Array<{ email: string; name: string }>> {
    if (!forceRefresh) {
      const cached = await this.redisService.get<Array<{ email: string; name: string }>>(
        this.ADMINS_CACHE_KEY,
      );
      if (cached) {
        this.logger.debug('Cache hit for admins list');
        return cached;
      }
    }

    this.logger.debug('Cache miss for admins list, fetching from DB');
    const admins = await this.prisma.user.findMany({
      where: { role: 'Admin' },
      select: { email: true, name: true },
    });

    await this.redisService.set(this.ADMINS_CACHE_KEY, admins, this.ADMINS_CACHE_TTL);
    return admins;
  }

  async invalidateAdminsCache(): Promise<void> {
    await this.redisService.del(this.ADMINS_CACHE_KEY);
    this.logger.debug('Admins cache invalidated');
  }
}
