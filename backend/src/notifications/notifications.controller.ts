import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  ParseIntPipe,
  UseGuards,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto, NotificationFilterDto } from './dto/notification.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @Roles('Admin')
  @ApiOperation({ summary: 'Create a new notification' })
  @ApiResponse({ status: 201, description: 'Notification created.' })
  create(@Body() dto: CreateNotificationDto) {
    return this.notificationsService.create(dto);
  }

  @Get()
  @Roles('Admin')
  @ApiOperation({ summary: 'List all notifications with optional filters' })
  @ApiQuery({ name: 'type', required: false, enum: ['SaleReceipt', 'LowStockAlert', 'DailyReport', 'SystemAlert'] })
  @ApiQuery({ name: 'status', required: false, enum: ['Pending', 'Sent', 'Delivered', 'Failed'] })
  @ApiQuery({ name: 'channel', required: false, enum: ['Email', 'InApp', 'Push'] })
  @ApiQuery({ name: 'recipientId', required: false, type: Number })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(@Query() filter: NotificationFilterDto) {
    return this.notificationsService.findAll(filter);
  }

  @Get('unread/:recipientId')
  @Roles('Admin', 'Attendant')
  @ApiOperation({ summary: 'Get count of unread notifications for a user' })
  getUnreadCount(@Param('recipientId', ParseIntPipe) recipientId: number) {
    return this.notificationsService.getUnreadCount(recipientId);
  }

  @Get(':id')
  @Roles('Admin')
  @ApiOperation({ summary: 'Get a single notification by ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.notificationsService.findOne(id);
  }

  @Patch(':id/mark-sent')
  @Roles('Admin')
  @ApiOperation({ summary: 'Mark notification as sent' })
  @ApiResponse({ status: 200, description: 'Notification marked as sent.' })
  markAsSent(
    @Param('id', ParseIntPipe) id: number,
    @Query('providerId') providerId?: string,
  ) {
    return this.notificationsService.markAsSent(id, providerId);
  }

  @Patch(':id/mark-read')
  @Roles('Admin', 'Attendant')
  @ApiOperation({ summary: 'Mark notification as delivered/read' })
  markAsRead(@Param('id', ParseIntPipe) id: number) {
    return this.notificationsService.markAsRead(id);
  }

  @Patch(':id/mark-failed')
  @Roles('Admin')
  @ApiOperation({ summary: 'Mark notification as failed with error message' })
  markAsFailed(
    @Param('id', ParseIntPipe) id: number,
    @Body('error') error: string,
  ) {
    return this.notificationsService.markAsFailed(id, error);
  }

  @Delete(':id')
  @Roles('Admin')
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiResponse({ status: 200, description: 'Notification deleted.' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.notificationsService.remove(id);
  }
}
