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
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  MasterPlanEngagementStatus,
  MasterPlanFocus,
  MasterPlanInquiryStatus,
  NotificationType,
  ScopeChangeStatus,
  UserRole,
  UserStatus,
} from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { AuditService } from '../audit/audit.module';
import type { RequestMeta } from '../auth/auth.service';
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

export class CreateMasterPlanInquiryDto {
  @IsIn(['sprint', 'ongoing', 'custom'])
  focusOption!: 'sprint' | 'ongoing' | 'custom';

  @Trim()
  @IsString()
  @MinLength(4)
  @MaxLength(255)
  businessGoal!: string;

  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  preferredStart!: string;

  @Trim()
  @IsString()
  @MinLength(10, { message: 'Please tell us briefly what kind of coordination help you need.' })
  @MaxLength(3000)
  message!: string;
}

export class AssignExpertDto {
  @IsUUID()
  expertUserId!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200)
  serviceFocus?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  agreedScope?: string[];

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(255)
  nextDueItem?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  nextDueDate?: string;
}

export class CreateMeetingReportDto {
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @Trim()
  @IsIn(['Online call', 'In-person', 'Written update'])
  mode!: 'Online call' | 'In-person' | 'Written update';

  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(3000)
  summary!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  nextStep?: string;
}

export class CreateScopeChangeDto {
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  reason!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(255)
  impact?: string;
}

export class DecideScopeChangeDto {
  @IsIn(['APPROVED', 'DECLINED'])
  decision!: 'APPROVED' | 'DECLINED';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  decisionNote?: string;
}

function toPrismaFocus(focus: string): MasterPlanFocus {
  if (focus === 'sprint') return MasterPlanFocus.SPRINT;
  if (focus === 'custom') return MasterPlanFocus.CUSTOM;
  return MasterPlanFocus.ONGOING;
}

function fromPrismaFocus(focus: MasterPlanFocus): 'sprint' | 'ongoing' | 'custom' {
  if (focus === MasterPlanFocus.SPRINT) return 'sprint';
  if (focus === MasterPlanFocus.CUSTOM) return 'custom';
  return 'ongoing';
}

function fromEngagementStatus(
  status: MasterPlanEngagementStatus
): 'Active' | 'Needs attention' | 'Completed' {
  if (status === MasterPlanEngagementStatus.NEEDS_ATTENTION) return 'Needs attention';
  if (status === MasterPlanEngagementStatus.COMPLETED) return 'Completed';
  return 'Active';
}

function fromScopeChangeStatus(
  status: ScopeChangeStatus
): 'Pending review' | 'Approved' | 'Declined' {
  if (status === ScopeChangeStatus.APPROVED) return 'Approved';
  if (status === ScopeChangeStatus.DECLINED) return 'Declined';
  return 'Pending review';
}

@Injectable()
export class MasterPlanService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService
  ) {}

  async getMyBusinessMasterPlan(user: SafeUserEntity) {
    const business = await this.prisma.business.findUnique({
      where: { ownerUserId: user.id },
      select: { id: true, name: true },
    });
    if (!business) {
      throw new NotFoundException({
        code: 'BUSINESS_NOT_FOUND',
        message: 'Business profile not found.',
      });
    }

    const [inquiries, engagement] = await Promise.all([
      this.prisma.masterPlanInquiry.findMany({
        where: { businessId: business.id },
        include: {
          assignedExpertUser: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.masterPlanEngagement.findUnique({
        where: { businessId: business.id },
        include: {
          expertUser: { select: { id: true, fullName: true, email: true } },
          meetingReports: { orderBy: { createdAt: 'desc' } },
          scopeChanges: { orderBy: { createdAt: 'desc' } },
          conversation: { select: { id: true } },
        },
      }),
    ]);

    return {
      inquiries: inquiries.map((inq) => ({
        id: inq.id,
        focusOption: fromPrismaFocus(inq.focusOption),
        businessGoal: inq.businessGoal,
        preferredStart: inq.preferredStart,
        message: inq.message,
        status: inq.status,
        assignedExpertName: inq.assignedExpertUser?.fullName || undefined,
        createdAt: inq.createdAt.toISOString(),
      })),
      engagement: engagement ? this.serializeEngagementForBusiness(engagement) : null,
    };
  }

  async submitBusinessInquiry(
    user: SafeUserEntity,
    dto: CreateMasterPlanInquiryDto,
    meta: RequestMeta
  ) {
    const business = await this.prisma.business.findUnique({
      where: { ownerUserId: user.id },
      select: { id: true, name: true },
    });
    if (!business) {
      throw new NotFoundException({
        code: 'BUSINESS_NOT_FOUND',
        message: 'Business profile not found.',
      });
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const inquiry = await tx.masterPlanInquiry.create({
        data: {
          businessId: business.id,
          userId: user.id,
          focusOption: toPrismaFocus(dto.focusOption),
          businessGoal: dto.businessGoal,
          preferredStart: dto.preferredStart,
          message: dto.message,
          status: MasterPlanInquiryStatus.NEW,
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'MASTER_PLAN_INQUIRY_SUBMITTED',
          entityType: 'master_plan_inquiry',
          entityId: inquiry.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { focusOption: dto.focusOption, businessId: business.id },
        },
        tx
      );

      return inquiry;
    });

    await this.notifications.notifyAdmins({
      type: NotificationType.SYSTEM,
      title: `New Master Plan request from ${business.name || user.fullName}`,
      message: dto.businessGoal,
      linkView: 'admin-master-plan',
      recordId: created.id,
    });

    return this.getMyBusinessMasterPlan(user);
  }

  async listAdminMasterPlanOverview() {
    const [inquiries, engagements, experts] = await Promise.all([
      this.prisma.masterPlanInquiry.findMany({
        include: {
          business: {
            include: { owner: { select: { id: true, fullName: true, email: true } } },
          },
          assignedExpertUser: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.masterPlanEngagement.findMany({
        include: {
          business: {
            include: { owner: { select: { id: true, fullName: true, email: true } } },
          },
          expertUser: { select: { id: true, fullName: true, email: true } },
          meetingReports: { orderBy: { createdAt: 'desc' } },
          scopeChanges: { orderBy: { createdAt: 'desc' } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.user.findMany({
        where: { role: UserRole.EXPERT, status: UserStatus.ACTIVE },
        select: { id: true, fullName: true, email: true },
        orderBy: { fullName: 'asc' },
      }),
    ]);

    return {
      experts,
      inquiries: inquiries.map((inq) => ({
        id: inq.id,
        businessId: inq.businessId,
        businessName: inq.business.name || `${inq.business.owner.fullName}'s Business`,
        ownerName: inq.business.owner.fullName,
        ownerEmail: inq.business.owner.email,
        focusOption: fromPrismaFocus(inq.focusOption),
        businessGoal: inq.businessGoal,
        preferredStart: inq.preferredStart,
        message: inq.message,
        status: inq.status,
        assignedExpertId: inq.assignedExpertUserId || undefined,
        assignedExpertName: inq.assignedExpertUser?.fullName || undefined,
        createdAt: inq.createdAt.toISOString(),
      })),
      engagements: engagements.map((eng) => ({
        id: eng.id,
        businessId: eng.businessId,
        businessName: eng.business.name || `${eng.business.owner.fullName}'s Business`,
        ownerName: eng.business.owner.fullName,
        expertUserId: eng.expertUserId,
        expertName: eng.expertUser.fullName,
        serviceFocus: eng.serviceFocus,
        status: fromEngagementStatus(eng.status),
        nextDueItem: eng.nextDueItem,
        nextDueDate: eng.nextDueDate,
        reportsCount: eng.meetingReports.length,
        scopeChangesCount: eng.scopeChanges.length,
        updatedAt: eng.updatedAt.toISOString(),
      })),
    };
  }

  async assignExpertToInquiry(
    inquiryId: string,
    admin: SafeUserEntity,
    dto: AssignExpertDto,
    meta: RequestMeta
  ) {
    const inquiry = await this.prisma.masterPlanInquiry.findUnique({
      where: { id: inquiryId },
      include: {
        business: {
          include: { owner: { select: { id: true, fullName: true } } },
        },
      },
    });
    if (!inquiry) {
      throw new NotFoundException({
        code: 'INQUIRY_NOT_FOUND',
        message: 'Master Plan inquiry was not found.',
      });
    }

    const expert = await this.prisma.user.findUnique({
      where: { id: dto.expertUserId },
      select: { id: true, fullName: true, role: true, status: true },
    });
    if (!expert || expert.role !== UserRole.EXPERT || expert.status !== UserStatus.ACTIVE) {
      throw new BadRequestException({
        code: 'INVALID_EXPERT_USER',
        message: 'Please select an active Growth Expert staff account.',
      });
    }

    const defaultScope =
      dto.agreedScope && dto.agreedScope.length > 0
        ? dto.agreedScope
        : [
            inquiry.businessGoal,
            'Coordinate specialist sourcing and deliverable checkpoints',
            'Scheduled weekly progress check-in & written summary',
          ];

    const serviceFocus = dto.serviceFocus?.trim() || inquiry.businessGoal;
    const nextDueItem = dto.nextDueItem?.trim() || 'Kickoff consultation & priority plan';
    const nextDueDate = dto.nextDueDate?.trim() || inquiry.preferredStart || 'This week';

    await this.prisma.$transaction(async (tx) => {
      await tx.masterPlanInquiry.update({
        where: { id: inquiry.id },
        data: {
          status: MasterPlanInquiryStatus.ASSIGNED,
          assignedExpertUserId: expert.id,
        },
      });

      const engagement = await tx.masterPlanEngagement.upsert({
        where: { businessId: inquiry.businessId },
        create: {
          businessId: inquiry.businessId,
          expertUserId: expert.id,
          inquiryId: inquiry.id,
          serviceFocus,
          agreedScope: defaultScope,
          nextDueItem,
          nextDueDate,
          status: MasterPlanEngagementStatus.ACTIVE,
        },
        update: {
          expertUserId: expert.id,
          inquiryId: inquiry.id,
          serviceFocus,
          agreedScope: defaultScope,
          nextDueItem,
          nextDueDate,
          status: MasterPlanEngagementStatus.ACTIVE,
        },
      });

      // Ensure a persistent DB conversation links this Business owner & assigned Expert
      const existingConv = await tx.conversation.findUnique({
        where: { masterPlanEngagementId: engagement.id },
        include: { participants: true },
      });
      if (!existingConv) {
        await tx.conversation.create({
          data: {
            masterPlanEngagementId: engagement.id,
            businessId: inquiry.businessId,
            expertUserId: expert.id,
            title: `Master Plan • ${inquiry.business.name || inquiry.business.owner.fullName}`,
            lastMessageAt: new Date(),
            participants: {
              create: [
                { userId: inquiry.business.ownerUserId, role: UserRole.BUSINESS },
                { userId: expert.id, role: UserRole.EXPERT },
              ],
            },
          },
        });
      } else {
        const hasExpert = existingConv.participants.some((p) => p.userId === expert.id);
        await tx.conversation.update({
          where: { id: existingConv.id },
          data: { expertUserId: expert.id },
        });
        if (!hasExpert) {
          await tx.conversationParticipant.create({
            data: { conversationId: existingConv.id, userId: expert.id, role: UserRole.EXPERT },
          });
        }
      }

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'ADMIN_MASTER_PLAN_EXPERT_ASSIGNED',
          entityType: 'master_plan_engagement',
          entityId: engagement.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { inquiryId: inquiry.id, expertUserId: expert.id, businessId: inquiry.businessId },
        },
        tx
      );
    });

    await Promise.all([
      this.notifications.notifyUser({
        userId: inquiry.business.ownerUserId,
        type: NotificationType.SYSTEM,
        title: 'Growth Expert assigned to your Master Plan',
        message: `${expert.fullName} is now your assigned AIZDIGI Growth Expert coordinator.`,
        linkView: 'master-plan',
        recordId: inquiry.id,
      }),
      this.notifications.notifyUser({
        userId: expert.id,
        type: NotificationType.SYSTEM,
        title: 'New Master Plan client assigned',
        message: `You were assigned to ${inquiry.business.name || inquiry.business.owner.fullName}.`,
        linkView: 'expert-dashboard',
        recordId: inquiry.businessId,
      }),
    ]);

    return this.listAdminMasterPlanOverview();
  }

  async listExpertClients(expert: SafeUserEntity) {
    const engagements = await this.prisma.masterPlanEngagement.findMany({
      where: { expertUserId: expert.id },
      include: {
        business: {
          include: { owner: { select: { id: true, fullName: true, email: true } } },
        },
        meetingReports: {
          include: { expertUser: { select: { fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
        scopeChanges: { orderBy: { createdAt: 'desc' } },
        conversation: { select: { id: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return this.formatExpertWorkspacePayload(engagements);
  }

  async createExpertMeetingReport(
    engagementId: string,
    expert: SafeUserEntity,
    dto: CreateMeetingReportDto,
    meta: RequestMeta
  ) {
    const engagement = await this.assertExpertOwnership(engagementId, expert.id);

    const attendees = [
      expert.fullName,
      engagement.business.owner.fullName,
    ];
    const nextSteps = dto.nextStep?.trim() ? [dto.nextStep.trim()] : [];

    await this.prisma.$transaction(async (tx) => {
      const report = await tx.expertMeetingReport.create({
        data: {
          engagementId: engagement.id,
          expertUserId: expert.id,
          title: dto.title,
          mode: dto.mode,
          summary: dto.summary,
          nextSteps,
          attendees,
        },
      });

      await this.audit.log(
        {
          actorUserId: expert.id,
          action: 'EXPERT_MEETING_REPORT_CREATED',
          entityType: 'expert_meeting_report',
          entityId: report.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { engagementId: engagement.id },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: engagement.business.ownerUserId,
      type: NotificationType.SYSTEM,
      title: `New Master Plan meeting report: ${dto.title}`,
      message: dto.summary.slice(0, 140),
      linkView: 'master-plan',
      recordId: engagement.id,
    });

    return this.listExpertClients(expert);
  }

  async createExpertScopeChange(
    engagementId: string,
    expert: SafeUserEntity,
    dto: CreateScopeChangeDto,
    meta: RequestMeta
  ) {
    const engagement = await this.assertExpertOwnership(engagementId, expert.id);

    await this.prisma.$transaction(async (tx) => {
      const change = await tx.expertScopeChange.create({
        data: {
          engagementId: engagement.id,
          requestedBy: `${engagement.business.owner.fullName} / ${expert.fullName}`,
          title: dto.title,
          reason: dto.reason,
          impact: dto.impact?.trim() || 'Reviewed with client',
          status: ScopeChangeStatus.PENDING_REVIEW,
        },
      });

      await this.audit.log(
        {
          actorUserId: expert.id,
          action: 'EXPERT_SCOPE_CHANGE_CREATED',
          entityType: 'expert_scope_change',
          entityId: change.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { engagementId: engagement.id },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: engagement.business.ownerUserId,
      type: NotificationType.SYSTEM,
      title: `Master Plan scope update: ${dto.title}`,
      message: dto.reason.slice(0, 140),
      linkView: 'master-plan',
      recordId: engagement.id,
    });

    return this.listExpertClients(expert);
  }

  async decideScopeChange(
    changeId: string,
    actor: SafeUserEntity,
    dto: DecideScopeChangeDto,
    meta: RequestMeta
  ) {
    const change = await this.prisma.expertScopeChange.findUnique({
      where: { id: changeId },
      include: {
        engagement: {
          include: { business: { select: { ownerUserId: true } } },
        },
      },
    });
    if (!change) {
      throw new NotFoundException({
        code: 'SCOPE_CHANGE_NOT_FOUND',
        message: 'Scope change record was not found.',
      });
    }

    const isExpertOwner = change.engagement.expertUserId === actor.id;
    const isBusinessOwner = change.engagement.business.ownerUserId === actor.id;
    if (!isExpertOwner && !isBusinessOwner) {
      throw new ForbiddenException({
        code: 'SCOPE_CHANGE_FORBIDDEN',
        message: 'You are not assigned to this Master Plan engagement.',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.expertScopeChange.update({
        where: { id: change.id },
        data: {
          status:
            dto.decision === 'APPROVED'
              ? ScopeChangeStatus.APPROVED
              : ScopeChangeStatus.DECLINED,
          decisionNote: dto.decisionNote?.trim() || null,
          decidedAt: new Date(),
        },
      });

      await this.audit.log(
        {
          actorUserId: actor.id,
          action: 'MASTER_PLAN_SCOPE_CHANGE_DECIDED',
          entityType: 'expert_scope_change',
          entityId: change.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { decision: dto.decision },
        },
        tx
      );
    });

    if (actor.role === UserRole.EXPERT) {
      return this.listExpertClients(actor);
    }
    return this.getMyBusinessMasterPlan(actor);
  }

  private async assertExpertOwnership(engagementId: string, expertUserId: string) {
    const engagement = await this.prisma.masterPlanEngagement.findUnique({
      where: { id: engagementId },
      include: {
        business: { include: { owner: { select: { id: true, fullName: true } } } },
      },
    });
    if (!engagement || engagement.expertUserId !== expertUserId) {
      throw new ForbiddenException({
        code: 'EXPERT_CLIENT_ACCESS_DENIED',
        message: 'You can only access Master Plan clients assigned to you.',
      });
    }
    return engagement;
  }

  private serializeEngagementForBusiness(eng: any) {
    return {
      id: eng.id,
      expertName: eng.expertUser.fullName,
      expertEmail: eng.expertUser.email,
      serviceFocus: eng.serviceFocus,
      agreedScope: Array.isArray(eng.agreedScope) ? eng.agreedScope : [],
      nextDueItem: eng.nextDueItem,
      nextDueDate: eng.nextDueDate,
      status: fromEngagementStatus(eng.status),
      conversationId: eng.conversation?.id || undefined,
      reports: (eng.meetingReports || []).map((r: any) => ({
        id: r.id,
        clientId: eng.id,
        date: r.createdAt.toISOString(),
        mode: r.mode,
        title: r.title,
        summary: r.summary,
        nextSteps: Array.isArray(r.nextSteps) ? r.nextSteps : [],
        attendees: Array.isArray(r.attendees) ? r.attendees : [],
      })),
      scopeChanges: (eng.scopeChanges || []).map((c: any) => ({
        id: c.id,
        clientId: eng.id,
        title: c.title,
        requestedBy: c.requestedBy,
        reason: c.reason,
        impact: c.impact,
        status: fromScopeChangeStatus(c.status),
        createdAt: c.createdAt.toISOString(),
      })),
    };
  }

  private formatExpertWorkspacePayload(engagements: any[]) {
    const clients = engagements.map((eng) => ({
      id: eng.id,
      assignedExpertId: eng.expertUserId,
      businessName: eng.business.name || `${eng.business.owner.fullName}'s Business`,
      ownerName: eng.business.owner.fullName,
      industry: eng.business.industry || 'Business',
      location: eng.business.location || 'India',
      serviceFocus: eng.serviceFocus,
      agreedScope: Array.isArray(eng.agreedScope) ? eng.agreedScope : [],
      status: fromEngagementStatus(eng.status),
      nextDueItem: eng.nextDueItem,
      nextDueDate: eng.nextDueDate,
      linkedProjectId: eng.linkedProjectId || undefined,
      conversationId: eng.conversation?.id || undefined,
    }));

    const meetings = engagements.flatMap((eng) =>
      (eng.meetingReports || []).map((r: any) => ({
        id: r.id,
        clientId: eng.id,
        date: new Date(r.createdAt).toLocaleDateString(),
        mode: r.mode as 'Online call' | 'In-person' | 'Written update',
        title: r.title,
        summary: r.summary,
        nextSteps: Array.isArray(r.nextSteps) ? r.nextSteps : [],
        attendees: Array.isArray(r.attendees) ? r.attendees : [],
      }))
    );

    const scopeChanges = engagements.flatMap((eng) =>
      (eng.scopeChanges || []).map((c: any) => ({
        id: c.id,
        clientId: eng.id,
        title: c.title,
        requestedBy: c.requestedBy,
        reason: c.reason,
        impact: c.impact,
        status: fromScopeChangeStatus(c.status),
        createdAt: new Date(c.createdAt).toLocaleDateString(),
      }))
    );

    return { clients, meetings, scopeChanges };
  }
}

@Controller('master-plan')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.BUSINESS)
export class BusinessMasterPlanController {
  constructor(private readonly masterPlanService: MasterPlanService) {}

  @Get('me')
  async getMine(@CurrentUser() user: SafeUserEntity) {
    return this.masterPlanService.getMyBusinessMasterPlan(user);
  }

  @Post('inquiries')
  async submitInquiry(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: CreateMasterPlanInquiryDto,
    @Req() req: RequestWithAuth
  ) {
    return this.masterPlanService.submitBusinessInquiry(user, dto, this.meta(req));
  }

  @Post('scope-changes/:changeId/decide')
  async decideScopeChange(
    @Param('changeId') changeId: string,
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: DecideScopeChangeDto,
    @Req() req: RequestWithAuth
  ) {
    return this.masterPlanService.decideScopeChange(changeId, user, dto, this.meta(req));
  }

  private meta(req: RequestWithAuth): RequestMeta {
    return {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    };
  }
}

@Controller('expert')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.EXPERT)
export class ExpertController {
  constructor(private readonly masterPlanService: MasterPlanService) {}

  @Get('clients')
  async listClients(@CurrentUser() expert: SafeUserEntity) {
    return this.masterPlanService.listExpertClients(expert);
  }

  @Post('clients/:engagementId/reports')
  async createReport(
    @Param('engagementId') engagementId: string,
    @CurrentUser() expert: SafeUserEntity,
    @Body() dto: CreateMeetingReportDto,
    @Req() req: RequestWithAuth
  ) {
    return this.masterPlanService.createExpertMeetingReport(
      engagementId,
      expert,
      dto,
      this.meta(req)
    );
  }

  @Post('clients/:engagementId/scope-changes')
  async createScopeChange(
    @Param('engagementId') engagementId: string,
    @CurrentUser() expert: SafeUserEntity,
    @Body() dto: CreateScopeChangeDto,
    @Req() req: RequestWithAuth
  ) {
    return this.masterPlanService.createExpertScopeChange(
      engagementId,
      expert,
      dto,
      this.meta(req)
    );
  }

  @Post('scope-changes/:changeId/decide')
  async decideScopeChange(
    @Param('changeId') changeId: string,
    @CurrentUser() expert: SafeUserEntity,
    @Body() dto: DecideScopeChangeDto,
    @Req() req: RequestWithAuth
  ) {
    return this.masterPlanService.decideScopeChange(changeId, expert, dto, this.meta(req));
  }

  private meta(req: RequestWithAuth): RequestMeta {
    return {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    };
  }
}

@Controller('admin/master-plan')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.ADMIN)
export class AdminMasterPlanController {
  constructor(private readonly masterPlanService: MasterPlanService) {}

  @Get()
  async overview() {
    return this.masterPlanService.listAdminMasterPlanOverview();
  }

  @Post('inquiries/:id/assign')
  async assign(
    @Param('id') id: string,
    @CurrentUser() admin: SafeUserEntity,
    @Body() dto: AssignExpertDto,
    @Req() req: RequestWithAuth
  ) {
    return this.masterPlanService.assignExpertToInquiry(id, admin, dto, {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    });
  }
}

@Module({
  controllers: [BusinessMasterPlanController, ExpertController, AdminMasterPlanController],
  providers: [MasterPlanService],
  exports: [MasterPlanService],
})
export class MasterPlanModule {}
