import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  DisputeStatus,
  ModerationFlagStatus,
  ModerationTargetType,
  NotificationType,
  SupportTicketPriority,
  SupportTicketStatus,
  UserRole,
  VerificationDecision,
  VerificationStatus,
} from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { AuditService } from '../audit/audit.module';
import { serializeRoleToFrontend, type RequestMeta } from '../auth/auth.service';
import { CsrfGuard } from '../common/csrf.guard';
import {
  CurrentUser,
  Roles,
  type RequestWithAuth,
  type SafeUserEntity,
} from '../common/decorators';
import { RolesGuard } from '../common/roles.guard';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';

const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

export class CreateTicketDto {
  @Trim()
  @IsString()
  @MinLength(4, { message: 'Subject must be at least 4 characters.' })
  @MaxLength(200)
  subject!: string;

  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  category!: string;

  @Trim()
  @IsString()
  @MinLength(8, { message: 'Please describe your issue in at least 8 characters.' })
  @MaxLength(3000)
  message!: string;

  @IsOptional()
  @IsIn(['Low', 'Medium', 'High'])
  priority?: 'Low' | 'Medium' | 'High';
}

export class TicketReplyDto {
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(3000)
  body!: string;

  @IsOptional()
  @IsIn(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
  status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
}

export class UpdateTicketStatusDto {
  @IsIn(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
  status!: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
}

export class CreateDisputeDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @Trim()
  @IsString()
  @MinLength(4)
  @MaxLength(200)
  title!: string;

  @Trim()
  @IsString()
  @MinLength(10, { message: 'Please provide clear details (at least 10 characters).' })
  @MaxLength(2000)
  reason!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50000000)
  amountInr?: number;
}

export class DecideDisputeDto {
  @IsIn(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'])
  status!: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(1500)
  resolutionNote!: string;
}

export class CreateModerationFlagDto {
  @IsIn(['FREELANCER_PROFILE', 'PROJECT', 'OTHER'])
  targetType!: 'FREELANCER_PROFILE' | 'PROJECT' | 'OTHER';

  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  targetId!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200)
  targetLabel?: string;

  @Trim()
  @IsString()
  @MinLength(10, { message: 'Please explain why this item is flagged (at least 10 chars).' })
  @MaxLength(1500)
  reason!: string;
}

export class DecideModerationDto {
  @IsIn(['DISMISSED', 'ACTION_TAKEN'])
  decision!: 'DISMISSED' | 'ACTION_TAKEN';

  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(1500)
  decisionNote!: string;
}

function mapTicketStatus(status: SupportTicketStatus): 'Open' | 'In progress' | 'Resolved' {
  if (status === SupportTicketStatus.RESOLVED || status === SupportTicketStatus.CLOSED) {
    return 'Resolved';
  }
  if (status === SupportTicketStatus.IN_PROGRESS) return 'In progress';
  return 'Open';
}

function mapPriority(priority: SupportTicketPriority): 'Low' | 'Medium' | 'High' {
  if (priority === SupportTicketPriority.HIGH) return 'High';
  if (priority === SupportTicketPriority.LOW) return 'Low';
  return 'Medium';
}

function mapDisputeStatus(status: DisputeStatus): 'Open' | 'Under review' | 'Resolved' | 'Dismissed' {
  if (status === DisputeStatus.RESOLVED) return 'Resolved';
  if (status === DisputeStatus.DISMISSED) return 'Dismissed';
  if (status === DisputeStatus.UNDER_REVIEW) return 'Under review';
  return 'Open';
}

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService
  ) {}

  async listUserTickets(user: SafeUserEntity) {
    const rows = await this.prisma.supportTicket.findMany({
      where: { userId: user.id },
      include: {
        user: { select: { id: true, fullName: true, email: true, role: true } },
        messages: {
          include: { senderUser: { select: { id: true, fullName: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return rows.map((t) => this.serializeTicket(t));
  }

  async createTicket(user: SafeUserEntity, dto: CreateTicketDto, meta: RequestMeta) {
    const priority =
      dto.priority === 'High'
        ? SupportTicketPriority.HIGH
        : dto.priority === 'Low'
          ? SupportTicketPriority.LOW
          : SupportTicketPriority.MEDIUM;

    const created = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.supportTicket.create({
        data: {
          userId: user.id,
          subject: dto.subject,
          category: dto.category,
          priority,
          status: SupportTicketStatus.OPEN,
          messages: {
            create: {
              senderUserId: user.id,
              senderRole: user.role,
              body: dto.message,
            },
          },
        },
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true } },
          messages: {
            include: { senderUser: { select: { id: true, fullName: true, role: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'SUPPORT_TICKET_CREATED',
          entityType: 'support_ticket',
          entityId: ticket.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { category: dto.category, priority },
        },
        tx
      );

      return ticket;
    });

    await this.notifications.notifyAdmins({
      type: NotificationType.SYSTEM,
      title: `New support ticket from ${user.fullName}`,
      message: dto.subject,
      linkView: 'admin-support',
      recordId: created.id,
    });

    return this.serializeTicket(created);
  }

  async replyToTicket(
    ticketId: string,
    actor: SafeUserEntity,
    dto: TicketReplyDto,
    meta: RequestMeta,
    isAdmin = false
  ) {
    const existing = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: { user: { select: { id: true, fullName: true } } },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'TICKET_NOT_FOUND',
        message: 'Support ticket was not found.',
      });
    }
    if (!isAdmin && existing.userId !== actor.id) {
      throw new ForbiddenException({
        code: 'TICKET_ACCESS_DENIED',
        message: 'You can only view and reply to your own support requests.',
      });
    }

    const nextStatus =
      isAdmin && dto.status
        ? (dto.status as SupportTicketStatus)
        : isAdmin && existing.status === SupportTicketStatus.OPEN
          ? SupportTicketStatus.IN_PROGRESS
          : existing.status;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.supportTicketMessage.create({
        data: {
          ticketId: existing.id,
          senderUserId: actor.id,
          senderRole: actor.role,
          body: dto.body,
        },
      });

      const ticket = await tx.supportTicket.update({
        where: { id: existing.id },
        data: { status: nextStatus },
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true } },
          messages: {
            include: { senderUser: { select: { id: true, fullName: true, role: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      await this.audit.log(
        {
          actorUserId: actor.id,
          action: isAdmin ? 'ADMIN_SUPPORT_TICKET_REPLIED' : 'SUPPORT_TICKET_REPLIED',
          entityType: 'support_ticket',
          entityId: existing.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { status: nextStatus },
        },
        tx
      );

      return ticket;
    });

    if (isAdmin && existing.userId !== actor.id) {
      await this.notifications.notifyUser({
        userId: existing.userId,
        type: NotificationType.SYSTEM,
        title: 'Support response received',
        message: `${existing.subject}: ${dto.body.slice(0, 140)}`,
        linkView: 'support',
        recordId: existing.id,
      });
    } else if (!isAdmin) {
      await this.notifications.notifyAdmins({
        type: NotificationType.SYSTEM,
        title: `Support reply from ${actor.fullName}`,
        message: existing.subject,
        linkView: 'admin-support',
        recordId: existing.id,
      });
    }

    return this.serializeTicket(updated);
  }

  async adminListAllTickets() {
    const rows = await this.prisma.supportTicket.findMany({
      include: {
        user: { select: { id: true, fullName: true, email: true, role: true } },
        messages: {
          include: { senderUser: { select: { id: true, fullName: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
    });

    return rows.map((t) => this.serializeTicket(t));
  }

  async adminUpdateTicketStatus(
    ticketId: string,
    admin: SafeUserEntity,
    dto: UpdateTicketStatusDto,
    meta: RequestMeta
  ) {
    const existing = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!existing) {
      throw new NotFoundException({
        code: 'TICKET_NOT_FOUND',
        message: 'Support ticket was not found.',
      });
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.supportTicket.update({
        where: { id: existing.id },
        data: { status: dto.status as SupportTicketStatus },
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true } },
          messages: {
            include: { senderUser: { select: { id: true, fullName: true, role: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'ADMIN_SUPPORT_TICKET_STATUS_UPDATED',
          entityType: 'support_ticket',
          entityId: existing.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { status: dto.status },
        },
        tx
      );

      return ticket;
    });

    await this.notifications.notifyUser({
      userId: existing.userId,
      type: NotificationType.SYSTEM,
      title: `Support ticket ${mapTicketStatus(dto.status as SupportTicketStatus)}`,
      message: `${existing.subject} is now marked ${mapTicketStatus(dto.status as SupportTicketStatus)}.`,
      linkView: 'support',
      recordId: existing.id,
    });

    return this.serializeTicket(updated);
  }

  // Disputes
  async listUserDisputes(user: SafeUserEntity) {
    const rows = await this.prisma.disputeReport.findMany({
      where: { reporterUserId: user.id },
      include: {
        reporterUser: { select: { id: true, fullName: true, role: true } },
        project: {
          include: {
            business: { select: { name: true } },
            freelancer: { include: { user: { select: { fullName: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((d) => this.serializeDispute(d));
  }

  async createDispute(user: SafeUserEntity, dto: CreateDisputeDto, meta: RequestMeta) {
    let linkedProject: {
      id: string;
      title: string;
      business: { ownerUserId: string };
      freelancer: { userId: string };
    } | null = null;

    if (dto.projectId) {
      linkedProject = await this.prisma.project.findUnique({
        where: { id: dto.projectId },
        include: {
          business: { select: { ownerUserId: true } },
          freelancer: { select: { userId: true } },
        },
      });
      if (!linkedProject) {
        throw new NotFoundException({
          code: 'PROJECT_NOT_FOUND',
          message: 'Referenced project was not found.',
        });
      }
      if (
        linkedProject.business.ownerUserId !== user.id &&
        linkedProject.freelancer.userId !== user.id
      ) {
        throw new ForbiddenException({
          code: 'PROJECT_PARTICIPATION_REQUIRED',
          message: 'You can only file a dispute on projects you participate in.',
        });
      }
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const dispute = await tx.disputeReport.create({
        data: {
          projectId: linkedProject?.id || null,
          reporterUserId: user.id,
          title: dto.title,
          reason: dto.reason,
          amountInr: dto.amountInr ?? 0,
          status: DisputeStatus.OPEN,
        },
        include: {
          reporterUser: { select: { id: true, fullName: true, role: true } },
          project: {
            include: {
              business: { select: { name: true } },
              freelancer: { include: { user: { select: { fullName: true } } } },
            },
          },
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'DISPUTE_REPORT_CREATED',
          entityType: 'dispute_report',
          entityId: dispute.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { projectId: linkedProject?.id || null },
        },
        tx
      );

      return dispute;
    });

    await this.notifications.notifyAdmins({
      type: NotificationType.SYSTEM,
      title: `Dispute reported by ${user.fullName}`,
      message: dto.title,
      linkView: 'admin-disputes',
      recordId: created.id,
    });

    return this.serializeDispute(created);
  }

  async adminListDisputes() {
    const rows = await this.prisma.disputeReport.findMany({
      include: {
        reporterUser: { select: { id: true, fullName: true, role: true } },
        project: {
          include: {
            business: { select: { name: true } },
            freelancer: { include: { user: { select: { fullName: true } } } },
          },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });

    return rows.map((d) => this.serializeDispute(d));
  }

  async adminDecideDispute(
    disputeId: string,
    admin: SafeUserEntity,
    dto: DecideDisputeDto,
    meta: RequestMeta
  ) {
    const existing = await this.prisma.disputeReport.findUnique({ where: { id: disputeId } });
    if (!existing) {
      throw new NotFoundException({
        code: 'DISPUTE_NOT_FOUND',
        message: 'Dispute report was not found.',
      });
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const dispute = await tx.disputeReport.update({
        where: { id: existing.id },
        data: {
          status: dto.status as DisputeStatus,
          resolutionNote: dto.resolutionNote,
          resolvedByUserId: admin.id,
          resolvedAt:
            dto.status === 'RESOLVED' || dto.status === 'DISMISSED' ? new Date() : null,
        },
        include: {
          reporterUser: { select: { id: true, fullName: true, role: true } },
          project: {
            include: {
              business: { select: { name: true } },
              freelancer: { include: { user: { select: { fullName: true } } } },
            },
          },
        },
      });

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'ADMIN_DISPUTE_DECIDED',
          entityType: 'dispute_report',
          entityId: dispute.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { status: dto.status, resolutionNote: dto.resolutionNote },
        },
        tx
      );

      return dispute;
    });

    await this.notifications.notifyUser({
      userId: existing.reporterUserId,
      type: NotificationType.SYSTEM,
      title: `Dispute ${mapDisputeStatus(dto.status as DisputeStatus)}`,
      message: dto.resolutionNote,
      linkView: 'projects',
      recordId: existing.id,
    });

    return this.serializeDispute(updated);
  }

  // Moderation Flags
  async createModerationFlag(
    user: SafeUserEntity,
    dto: CreateModerationFlagDto,
    meta: RequestMeta
  ) {
    let targetLabel = dto.targetLabel?.trim() || `${dto.targetType} (${dto.targetId.slice(0, 8)})`;

    if (dto.targetType === 'FREELANCER_PROFILE') {
      const profile = await this.prisma.freelancerProfile.findUnique({
        where: { id: dto.targetId },
        include: { user: { select: { fullName: true } } },
      });
      if (!profile) {
        throw new NotFoundException({
          code: 'TARGET_NOT_FOUND',
          message: 'Referenced freelancer listing was not found.',
        });
      }
      targetLabel = `${profile.user.fullName} — ${profile.headline || 'Freelancer listing'}`;
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const flag = await tx.moderationFlag.create({
        data: {
          reporterUserId: user.id,
          targetType: dto.targetType as ModerationTargetType,
          targetId: dto.targetId,
          targetLabel,
          reason: dto.reason,
          status: ModerationFlagStatus.OPEN,
        },
        include: {
          reporterUser: { select: { id: true, fullName: true, email: true } },
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'MODERATION_FLAG_CREATED',
          entityType: 'moderation_flag',
          entityId: flag.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { targetType: dto.targetType, targetId: dto.targetId },
        },
        tx
      );

      return flag;
    });

    await this.notifications.notifyAdmins({
      type: NotificationType.SYSTEM,
      title: 'Content moderation flag submitted',
      message: `${targetLabel}: ${dto.reason.slice(0, 120)}`,
      linkView: 'admin-moderation',
      recordId: created.id,
    });

    return this.serializeModerationFlag(created);
  }

  async adminListModerationFlags() {
    const rows = await this.prisma.moderationFlag.findMany({
      include: {
        reporterUser: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });

    return rows.map((f) => this.serializeModerationFlag(f));
  }

  async adminDecideModerationFlag(
    flagId: string,
    admin: SafeUserEntity,
    dto: DecideModerationDto,
    meta: RequestMeta
  ) {
    const flag = await this.prisma.moderationFlag.findUnique({ where: { id: flagId } });
    if (!flag) {
      throw new NotFoundException({
        code: 'FLAG_NOT_FOUND',
        message: 'Moderation flag was not found.',
      });
    }

    const nextStatus =
      dto.decision === 'ACTION_TAKEN'
        ? ModerationFlagStatus.ACTION_TAKEN
        : ModerationFlagStatus.DISMISSED;

    let suspendedUserId: string | null = null;
    const updated = await this.prisma.$transaction(async (tx) => {
      const savedFlag = await tx.moderationFlag.update({
        where: { id: flag.id },
        data: {
          status: nextStatus,
          decisionNote: dto.decisionNote,
          decidedByUserId: admin.id,
          decidedAt: new Date(),
        },
        include: {
          reporterUser: { select: { id: true, fullName: true, email: true } },
        },
      });

      if (
        dto.decision === 'ACTION_TAKEN' &&
        flag.targetType === ModerationTargetType.FREELANCER_PROFILE
      ) {
        const profile = await tx.freelancerProfile.findUnique({ where: { id: flag.targetId } });
        if (profile) {
          suspendedUserId = profile.userId;
          await tx.freelancerProfile.update({
            where: { id: profile.id },
            data: {
              verificationStatus: VerificationStatus.SUSPENDED,
              verificationFeedback: dto.decisionNote,
              isPublished: false,
            },
          });
          await tx.verificationReview.create({
            data: {
              freelancerId: profile.id,
              actorUserId: admin.id,
              decision: VerificationDecision.SUSPENDED,
              reason: `Moderation action: ${dto.decisionNote}`,
            },
          });
        }
      }

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'ADMIN_MODERATION_DECIDED',
          entityType: 'moderation_flag',
          entityId: flag.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { decision: dto.decision, targetId: flag.targetId },
        },
        tx
      );

      return savedFlag;
    });

    if (suspendedUserId) {
      await this.notifications.notifyUser({
        userId: suspendedUserId,
        type: NotificationType.VERIFICATION,
        title: 'Marketplace listing suspended after review',
        message: dto.decisionNote,
        linkView: 'pro-verification',
        recordId: flag.targetId,
      });
    }

    return this.serializeModerationFlag(updated);
  }

  private serializeTicket(t: any) {
    return {
      id: t.id,
      subject: t.subject,
      userEmail: t.user?.email || '',
      userName: t.user?.fullName || 'Platform User',
      role: serializeRoleToFrontend(t.user?.role || UserRole.BUSINESS),
      category: t.category,
      status: mapTicketStatus(t.status),
      rawStatus: t.status,
      priority: mapPriority(t.priority),
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
      messages: (t.messages || []).map((m: any) => ({
        id: m.id,
        sender: m.senderUser?.fullName || 'Participant',
        senderRole: serializeRoleToFrontend(m.senderRole),
        text: m.body,
        time: m.createdAt.toISOString(),
      })),
    };
  }

  private serializeDispute(d: any) {
    return {
      id: d.id,
      projectId: d.projectId || undefined,
      projectTitle: d.project?.title || d.title,
      businessName: d.project?.business?.name || d.reporterUser?.fullName || 'Client',
      freelancerName: d.project?.freelancer?.user?.fullName || 'Counterparty',
      reporterName: d.reporterUser?.fullName || 'User',
      reason: d.reason,
      status: mapDisputeStatus(d.status),
      rawStatus: d.status,
      amount: d.amountInr,
      resolution: d.resolutionNote || undefined,
      createdAt: d.createdAt.toISOString(),
    };
  }

  private serializeModerationFlag(f: any) {
    return {
      id: f.id,
      targetType: f.targetType,
      targetId: f.targetId,
      targetLabel: f.targetLabel,
      reason: f.reason,
      status: f.status,
      decisionNote: f.decisionNote || undefined,
      reporterName: f.reporterUser?.fullName || 'User',
      reporterEmail: f.reporterUser?.email || '',
      createdAt: f.createdAt.toISOString(),
    };
  }
}

@Controller('support')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('tickets')
  async myTickets(@CurrentUser() user: SafeUserEntity) {
    const tickets = await this.supportService.listUserTickets(user);
    return { tickets };
  }

  @Post('tickets')
  async createTicket(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateTicketDto,
    @Req() req: RequestWithAuth
  ) {
    const ticket = await this.supportService.createTicket(user, dto, this.meta(req));
    return { ticket };
  }

  @Post('tickets/:id/messages')
  async replyTicket(
    @Param('id') id: string,
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: TicketReplyDto,
    @Req() req: RequestWithAuth
  ) {
    const ticket = await this.supportService.replyToTicket(id, user, dto, this.meta(req), false);
    return { ticket };
  }

  @Get('disputes')
  async myDisputes(@CurrentUser() user: SafeUserEntity) {
    const disputes = await this.supportService.listUserDisputes(user);
    return { disputes };
  }

  @Post('disputes')
  @Roles(UserRole.BUSINESS, UserRole.FREELANCER)
  async createDispute(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateDisputeDto,
    @Req() req: RequestWithAuth
  ) {
    const dispute = await this.supportService.createDispute(user, dto, this.meta(req));
    return { dispute };
  }

  @Post('moderation-flags')
  @Roles(UserRole.BUSINESS, UserRole.FREELANCER)
  async createFlag(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateModerationFlagDto,
    @Req() req: RequestWithAuth
  ) {
    const flag = await this.supportService.createModerationFlag(user, dto, this.meta(req));
    return { flag };
  }

  private meta(req: RequestWithAuth): RequestMeta {
    return {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    };
  }
}

@Controller('admin')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.ADMIN)
export class AdminSupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('support/tickets')
  async listTickets() {
    const tickets = await this.supportService.adminListAllTickets();
    return { tickets };
  }

  @Post('support/tickets/:id/reply')
  async replyTicket(
    @Param('id') id: string,
    @CurrentUser() admin: SafeUserEntity,
    @Body() dto: TicketReplyDto,
    @Req() req: RequestWithAuth
  ) {
    const ticket = await this.supportService.replyToTicket(id, admin, dto, this.meta(req), true);
    return { ticket };
  }

  @Patch('support/tickets/:id/status')
  async updateTicketStatus(
    @Param('id') id: string,
    @CurrentUser() admin: SafeUserEntity,
    @Body() dto: UpdateTicketStatusDto,
    @Req() req: RequestWithAuth
  ) {
    const ticket = await this.supportService.adminUpdateTicketStatus(id, admin, dto, this.meta(req));
    return { ticket };
  }

  @Get('disputes')
  async listDisputes() {
    const disputes = await this.supportService.adminListDisputes();
    return { disputes };
  }

  @Post('disputes/:id/decide')
  async decideDispute(
    @Param('id') id: string,
    @CurrentUser() admin: SafeUserEntity,
    @Body() dto: DecideDisputeDto,
    @Req() req: RequestWithAuth
  ) {
    const dispute = await this.supportService.adminDecideDispute(id, admin, dto, this.meta(req));
    return { dispute };
  }

  @Get('moderation')
  async listFlags() {
    const flags = await this.supportService.adminListModerationFlags();
    return { flags };
  }

  @Post('moderation/:id/decide')
  async decideFlag(
    @Param('id') id: string,
    @CurrentUser() admin: SafeUserEntity,
    @Body() dto: DecideModerationDto,
    @Req() req: RequestWithAuth
  ) {
    const flag = await this.supportService.adminDecideModerationFlag(
      id,
      admin,
      dto,
      this.meta(req)
    );
    return { flag };
  }

  private meta(req: RequestWithAuth): RequestMeta {
    return {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    };
  }
}

@Module({
  controllers: [SupportController, AdminSupportController],
  providers: [SupportService],
  exports: [SupportService],
})
export class SupportModule {}
