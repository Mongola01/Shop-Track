import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { NotificationType, NotificationStatus, NotificationChannel } from '@prisma/client';
import { CreateNotificationDto, NotificationFilterDto } from './dto/notification.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNotificationDto) {
    const notification = await this.prisma.notification.create({
      data: {
        type: dto.type,
        status: dto.status ?? NotificationStatus.Pending,
        recipientId: dto.recipientId ?? null,
        subject: dto.subject,
        body: dto.body,
        data: dto.data ?? undefined,
        channel: dto.channel ?? NotificationChannel.Email,
      },
      include: { recipient: { select: { id: true, name: true, email: true } } },
    });

    this.logger.log(`Created notification ${notification.id} (${notification.type})`);
    return notification;
  }

  async findAll(filter: NotificationFilterDto = {}) {
    const { type, status, channel, recipientId, startDate, endDate, page = 1, limit = 20 } = filter;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (type) where.type = type;
    if (status) where.status = status;
    if (channel) where.channel = channel;
    if (recipientId) where.recipientId = recipientId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        include: {
          recipient: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
      include: {
        recipient: { select: { id: true, name: true, email: true } },
      },
    });

    if (!notification) throw new NotFoundException(`Notification ${id} not found`);
    return notification;
  }

  async markAsRead(id: number) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw new NotFoundException(`Notification ${id} not found`);

    return this.prisma.notification.update({
      where: { id },
      data: { status: NotificationStatus.Delivered, sentAt: new Date() },
    });
  }

  async markAsSent(id: number, providerId?: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw new NotFoundException(`Notification ${id} not found`);

    return this.prisma.notification.update({
      where: { id },
      data: {
        status: NotificationStatus.Sent,
        sentAt: new Date(),
        data: { ...(notification.data as object), providerId: providerId ?? null },
      },
    });
  }

  async markAsFailed(id: number, error: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw new NotFoundException(`Notification ${id} not found`);

    return this.prisma.notification.update({
      where: { id },
      data: {
        status: NotificationStatus.Failed,
        data: { ...(notification.data as object), error: error },
      },
    });
  }

  async remove(id: number) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw new NotFoundException(`Notification ${id} not found`);

    await this.prisma.notification.delete({ where: { id } });
    return { message: `Notification ${id} deleted` };
  }

  async getUnreadCount(recipientId: number) {
    const count = await this.prisma.notification.count({
      where: { recipientId, status: NotificationStatus.Pending },
    });
    return { unreadCount: count };
  }
}
