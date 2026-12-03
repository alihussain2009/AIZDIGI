import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { NotificationType, UserRole } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { AuditService } from '../audit/audit.module';
import type { RequestMeta } from '../auth/auth.service';
import { CsrfGuard } from '../common/csrf.guard';
import {
  CurrentUser,
  type RequestWithAuth,
  type SafeUserEntity,
} from '../common/decorators';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';

const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

export class SendMessageDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(4000)
  body?: string;

  @IsOptional()
  @IsUUID()
  attachmentFileId?: string;
}

export class MessagesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

function mapSenderRole(role: UserRole): 'business' | 'freelancer' | 'admin' | 'expert' {
  switch (role) {
    case UserRole.FREELANCER:
      return 'freelancer';
    case UserRole.ADMIN:
      return 'admin';
    case UserRole.EXPERT:
      return 'expert';
    case UserRole.BUSINESS:
    default:
      return 'business';
  }
}

@Injectable()
export class MessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService
  ) {}

  async listConversations(user: SafeUserEntity) {
    const memberships = await this.prisma.conversationParticipant.findMany({
      where: { userId: user.id },
      include: {
        conversation: {
          include: {
            project: { select: { id: true, title: true, status: true } },
            masterPlanEngagement: { select: { id: true, serviceFocus: true } },
            business: { include: { owner: { select: { id: true, fullName: true } } } },
            freelancer: {
              include: { user: { select: { id: true, fullName: true } } },
            },
            expertUser: { select: { id: true, fullName: true } },
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { conversation: { lastMessageAt: 'desc' } },
    });

    const results = [];
    for (const member of memberships) {
      const conv = member.conversation;
      const unreadCount = await this.prisma.message.count({
        where: {
          conversationId: conv.id,
          senderUserId: { not: user.id },
          ...(member.lastReadAt ? { createdAt: { gt: member.lastReadAt } } : {}),
        },
      });

      const isBusinessViewer = conv.business.ownerUserId === user.id;
      let counterpartyName = conv.business.name || conv.business.owner.fullName;
      let counterpartyRole = `${conv.business.name || 'Business'} • Client`;
      let counterpartyAvatar =
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80';

      if (isBusinessViewer) {
        if (conv.expertUser) {
          counterpartyName = conv.expertUser.fullName;
          counterpartyRole = 'AIZDIGI Growth Expert';
          counterpartyAvatar =
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80';
        } else if (conv.freelancer) {
          counterpartyName = conv.freelancer.user.fullName;
          counterpartyRole = conv.freelancer.headline || 'Verified Freelancer';
          counterpartyAvatar =
            conv.freelancer.avatarUrl ||
            'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80';
        }
      }

      results.push({
        id: conv.id,
        projectId: conv.projectId || undefined,
        projectTitle: conv.project?.title || conv.masterPlanEngagement?.serviceFocus || conv.title,
        hiringRequestId: conv.hiringRequestId || undefined,
        title: conv.title,
        counterpartyName,
        counterpartyRole,
        counterpartyAvatar,
        unreadCount,
        lastMessageSnippet: conv.messages[0]?.body || 'Workspace conversation created',
        lastMessageAt: conv.lastMessageAt ? conv.lastMessageAt.toISOString() : conv.createdAt.toISOString(),
      });
    }

    return results;
  }

  async getMessages(conversationId: string, user: SafeUserEntity, query: MessagesQueryDto) {
    await this.assertParticipant(conversationId, user.id);

    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 50, 100);
    const total = await this.prisma.message.count({ where: { conversationId } });

    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true, projectId: true, title: true },
    });

    const rows = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      skip: Math.max(0, (page - 1) * limit),
      take: limit,
      include: {
        senderUser: { select: { id: true, fullName: true } },
        attachmentFile: true,
      },
    });

    await this.prisma.conversationParticipant.updateMany({
      where: { conversationId, userId: user.id },
      data: { lastReadAt: new Date() },
    });

    return {
      conversation: conv,
      messages: rows.map((m) => this.serializeMessage(m, conv?.projectId || undefined)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async sendMessage(
    conversationId: string,
    user: SafeUserEntity,
    dto: SendMessageDto,
    meta: RequestMeta
  ) {
    const bodyText = (dto.body || '').trim();
    if (!bodyText && !dto.attachmentFileId) {
      throw new BadRequestException({
        code: 'EMPTY_MESSAGE',
        message: 'Message text or an attachment is required.',
      });
    }

    await this.assertParticipant(conversationId, user.id);

    if (dto.attachmentFileId) {
      const file = await this.prisma.storedFile.findUnique({
        where: { id: dto.attachmentFileId },
        select: { ownerUserId: true },
      });
      if (!file || file.ownerUserId !== user.id) {
        throw new ForbiddenException({
          code: 'FILE_OWNERSHIP_DENIED',
          message: 'You can only attach files uploaded by your account.',
        });
      }
    }

    const now = new Date();
    const { saved, conversation, otherUserIds } = await this.prisma.$transaction(async (tx) => {
      const conv = await tx.conversation.findUniqueOrThrow({
        where: { id: conversationId },
        include: {
          participants: { select: { userId: true } },
        },
      });

      const created = await tx.message.create({
        data: {
          conversationId,
          senderUserId: user.id,
          senderRole: user.role,
          body: bodyText || 'Shared an attachment.',
          attachmentFileId: dto.attachmentFileId || null,
        },
        include: {
          senderUser: { select: { id: true, fullName: true } },
          attachmentFile: true,
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: now },
      });

      await tx.conversationParticipant.updateMany({
        where: { conversationId, userId: user.id },
        data: { lastReadAt: now },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'MESSAGE_SENT',
          entityType: 'message',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { conversationId, hasAttachment: Boolean(dto.attachmentFileId) },
        },
        tx
      );

      return {
        saved: created,
        conversation: conv,
        otherUserIds: conv.participants.map((p) => p.userId).filter((id) => id !== user.id),
      };
    });

    for (const recipientId of otherUserIds) {
      await this.notifications.notifyUser({
        userId: recipientId,
        type: NotificationType.MESSAGE,
        title: `New message from ${user.fullName}`,
        message: (bodyText || 'Shared an attachment.').slice(0, 140),
        linkView: 'messaging',
        recordId: conversation.id,
      });
    }

    return this.serializeMessage(saved, conversation.projectId || undefined);
  }

  async markRead(conversationId: string, user: SafeUserEntity) {
    await this.assertParticipant(conversationId, user.id);
    await this.prisma.conversationParticipant.updateMany({
      where: { conversationId, userId: user.id },
      data: { lastReadAt: new Date() },
    });
    return { markedRead: true };
  }

  private async assertParticipant(conversationId: string, userId: string) {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true },
    });
    if (!conv) {
      throw new NotFoundException({
        code: 'CONVERSATION_NOT_FOUND',
        message: 'Conversation was not found.',
      });
    }

    const participant = await this.prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: { conversationId, userId },
      },
    });
    if (!participant) {
      throw new ForbiddenException({
        code: 'NON_PARTICIPANT_ACCESS_DENIED',
        message: 'Only conversation participants can access these messages.',
      });
    }
    return participant;
  }

  private serializeMessage(m: any, projectId?: string) {
    return {
      id: m.id,
      conversationId: m.conversationId,
      projectId: projectId || m.conversationId,
      senderId: m.senderUserId,
      senderName: m.senderUser?.fullName || 'Participant',
      senderRole: mapSenderRole(m.senderRole),
      text: m.body,
      timestamp: m.createdAt.toISOString(),
      attachment: m.attachmentFile
        ? {
            id: m.attachmentFile.id,
            name: m.attachmentFile.originalName,
            type: m.attachmentFile.mimeType,
            size: `${Math.max(1, Math.round(m.attachmentFile.sizeBytes / 1024))} KB`,
            downloadUrl: `/api/v1/files/${m.attachmentFile.id}/download`,
          }
        : undefined,
    };
  }
}

@Controller('conversations')
@UseGuards(SessionAuthGuard, CsrfGuard)
export class MessagingController {
  constructor(private readonly messagingService: MessagingService) {}

  @Get()
  async listConversations(@CurrentUser() user: SafeUserEntity) {
    const conversations = await this.messagingService.listConversations(user);
    return { conversations };
  }

  @Get(':id/messages')
  async getMessages(
    @Param('id') id: string,
    @Query() query: MessagesQueryDto,
    @CurrentUser() user: SafeUserEntity
  ) {
    return this.messagingService.getMessages(id, user, query);
  }

  @Post(':id/messages')
  async sendMessage(
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
    @CurrentUser() user: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const message = await this.messagingService.sendMessage(id, user, dto, {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    });
    return { message };
  }

  @Post(':id/read')
  async markRead(@Param('id') id: string, @CurrentUser() user: SafeUserEntity) {
    return this.messagingService.markRead(id, user);
  }
}

@Module({
  controllers: [MessagingController],
  providers: [MessagingService],
  exports: [MessagingService],
})
export class MessagingModule {}
