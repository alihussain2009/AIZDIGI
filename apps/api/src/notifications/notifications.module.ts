import { Controller, Get, Global, Injectable, Logger, Module, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { NotificationType, UserRole } from '@prisma/client';
import { CsrfGuard } from '../common/csrf.guard';
import { CurrentUser, type SafeUserEntity } from '../common/decorators';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  linkView?: string;
  recordId?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async notifyUser(input: CreateNotificationInput): Promise<void> {
    try {
      await this.prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title.slice(0, 180),
          message: input.message.slice(0, 500),
          linkView: input.linkView || null,
          recordId: input.recordId || null,
        },
      });
    } catch (err) {
      this.logger.warn(
        `Notification creation failed for user ${input.userId}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  async notifyAdmins(input: Omit<CreateNotificationInput, 'userId'>): Promise<void> {
    try {
      const admins = await this.prisma.user.findMany({
        where: { role: UserRole.ADMIN, status: 'ACTIVE' },
        select: { id: true },
      });
      if (admins.length === 0) return;
      await this.prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          type: input.type,
          title: input.title.slice(0, 180),
          message: input.message.slice(0, 500),
          linkView: input.linkView || null,
          recordId: input.recordId || null,
        })),
      });
    } catch (err) {
      this.logger.warn(
        `Admin notification broadcast failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  async listForUser(userId: string, limit = 50) {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(limit, 1), 100),
    });

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      message: row.message,
      timestamp: row.createdAt.toISOString(),
      read: row.isRead,
      type: row.type.toLowerCase(),
      link: row.linkView || undefined,
      recordId: row.recordId || undefined,
    }));
  }

  async markRead(userId: string, notificationId: string) {
    await this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true, readAt: new Date() },
    });
    return { updated: true };
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { updated: true };
  }
}

@Controller('notifications')
@UseGuards(SessionAuthGuard, CsrfGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async list(@CurrentUser() user: SafeUserEntity, @Query('limit') limitRaw?: string) {
    const limit = limitRaw ? Number(limitRaw) : 50;
    const notifications = await this.notificationsService.listForUser(
      user.id,
      Number.isFinite(limit) ? limit : 50
    );
    return { notifications };
  }

  @Patch(':id/read')
  async markRead(@CurrentUser() user: SafeUserEntity, @Param('id') id: string) {
    return this.notificationsService.markRead(user.id, id);
  }

  @Post('read-all')
  async markAllRead(@CurrentUser() user: SafeUserEntity) {
    return this.notificationsService.markAllRead(user.id);
  }
}

@Global()
@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
