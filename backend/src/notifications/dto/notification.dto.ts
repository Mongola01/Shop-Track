import { IsEnum, IsOptional, IsString, IsInt, IsDateString, IsObject, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationType, NotificationStatus, NotificationChannel } from '@prisma/client';

export class CreateNotificationDto {
  @ApiProperty({ enum: NotificationType, example: 'LowStockAlert' })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiPropertyOptional({ enum: NotificationStatus, example: 'Pending' })
  @IsEnum(NotificationStatus)
  @IsOptional()
  status?: NotificationStatus;

  @ApiPropertyOptional({ example: 1, description: 'User ID to notify; null for system-wide' })
  @IsInt()
  @IsOptional()
  recipientId?: number;

  @ApiProperty({ example: 'Low stock alert for Premium Keyboard' })
  @IsString()
  subject: string;

  @ApiPropertyOptional({ example: 'Stock has dropped below threshold' })
  @IsString()
  @IsOptional()
  body?: string;

  @ApiPropertyOptional({ example: { productId: 1, currentStock: 3 } })
  @IsObject()
  @IsOptional()
  data?: Record<string, any>;

  @ApiPropertyOptional({ enum: NotificationChannel, example: 'Email' })
  @IsEnum(NotificationChannel)
  @IsOptional()
  channel?: NotificationChannel;
}

export class UpdateNotificationDto {
  @ApiPropertyOptional({ enum: NotificationStatus, example: 'Sent' })
  @IsEnum(NotificationStatus)
  @IsOptional()
  status?: NotificationStatus;

  @ApiPropertyOptional({ example: 'msg-123' })
  @IsString()
  @IsOptional()
  providerId?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsBoolean()
  @IsOptional()
  read?: boolean;
}

export class NotificationFilterDto {
  @ApiPropertyOptional({ enum: NotificationType, example: 'LowStockAlert' })
  @IsEnum(NotificationType)
  @IsOptional()
  type?: NotificationType;

  @ApiPropertyOptional({ enum: NotificationStatus, example: 'Pending' })
  @IsEnum(NotificationStatus)
  @IsOptional()
  status?: NotificationStatus;

  @ApiPropertyOptional({ enum: NotificationChannel, example: 'Email' })
  @IsEnum(NotificationChannel)
  @IsOptional()
  channel?: NotificationChannel;

  @ApiPropertyOptional({ type: Number })
  @IsInt()
  @IsOptional()
  recipientId?: number;

  @ApiPropertyOptional({ example: '2024-01-01T00:00:00.000Z' })
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ example: '2024-12-31T23:59:59.999Z' })
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({ type: Number, description: 'Page number for pagination' })
  @IsInt()
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ type: Number, description: 'Items per page' })
  @IsInt()
  @IsOptional()
  limit?: number;
}
