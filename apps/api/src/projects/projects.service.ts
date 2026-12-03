import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ChangeRequestStatus,
  EngagementStatus,
  MilestoneStatus,
  NotificationType,
  ProjectStatus,
  UserRole,
} from '@prisma/client';
import { AuditService } from '../audit/audit.module';
import type { RequestMeta } from '../auth/auth.service';
import type { SafeUserEntity } from '../common/decorators';
import { fromPricingModelEnum } from '../freelancers/freelancer.mapper';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateMilestoneDto,
  CreateProjectChangeRequestDto,
  DecideChangeRequestDto,
  RequestMilestoneChangesDto,
  SubmitDeliverableDto,
  UpdateProjectStatusDto,
} from './dto/project.dto';

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80';

const PROJECT_FULL_INCLUDE = {
  business: { include: { owner: { select: { id: true, fullName: true } } } },
  freelancer: { include: { user: { select: { id: true, fullName: true } } } },
  engagement: true,
  milestones: {
    orderBy: { sortOrder: 'asc' as const },
    include: {
      deliverables: {
        orderBy: { version: 'asc' as const },
        include: { file: true },
      },
    },
  },
  changeRequests: { orderBy: { createdAt: 'desc' as const } },
  activities: { orderBy: { createdAt: 'desc' as const }, take: 50 },
  conversation: { select: { id: true } },
};

function mapProjectStatusToFrontend(
  status: ProjectStatus
): 'Active' | 'On hold' | 'Completion pending' | 'Completed' | 'Cancelled' {
  switch (status) {
    case ProjectStatus.COMPLETED:
      return 'Completed';
    case ProjectStatus.CANCELLED:
      return 'Cancelled';
    case ProjectStatus.PAUSED:
      return 'On hold';
    case ProjectStatus.SUBMITTED_FOR_REVIEW:
      return 'Completion pending';
    case ProjectStatus.NOT_STARTED:
    case ProjectStatus.CHANGES_REQUESTED:
    case ProjectStatus.ACTIVE:
    default:
      return 'Active';
  }
}

function mapMilestoneStatusToFrontend(
  status: MilestoneStatus
): 'Upcoming' | 'Due soon' | 'Delivered' | 'Approved' | 'Changes requested' {
  switch (status) {
    case MilestoneStatus.DUE_SOON:
      return 'Due soon';
    case MilestoneStatus.DELIVERED:
      return 'Delivered';
    case MilestoneStatus.APPROVED:
      return 'Approved';
    case MilestoneStatus.CHANGES_REQUESTED:
      return 'Changes requested';
    case MilestoneStatus.UPCOMING:
    default:
      return 'Upcoming';
  }
}

export function serializeProject(record: any) {
  return {
    id: record.id,
    engagementId: record.engagementId,
    hiringRequestId: record.hiringRequestId,
    conversationId: record.conversation?.id || undefined,
    title: record.title,
    freelancerId: record.freelancerId,
    freelancerName: record.freelancer?.user?.fullName || 'Freelancer',
    freelancerAvatar: record.freelancer?.avatarUrl || DEFAULT_AVATAR,
    businessName: record.business?.name || record.business?.owner?.fullName || 'Business client',
    serviceCategory: record.serviceCategoryName,
    status: mapProjectStatusToFrontend(record.status),
    rawStatus: record.status,
    progressPercentage: record.progressPercentage,
    agreedTerms: {
      scope: record.engagement?.agreedScope || '',
      totalAmount: record.engagement?.agreedBudget || 0,
      timeline: record.engagement?.agreedTimeline || '',
      pricingModel: record.engagement
        ? fromPricingModelEnum(record.engagement.agreedPricingModel)
        : 'Project',
      acceptedDate: record.engagement?.acceptedAt
        ? record.engagement.acceptedAt.toISOString()
        : record.createdAt.toISOString(),
      version: record.engagement?.acceptedVersion || 1,
    },
    milestones: (record.milestones || []).map((m: any) => {
      const history = (m.deliverables || []).map((d: any) => ({
        id: d.id,
        name: d.fileName,
        fileId: d.fileId || undefined,
        url: d.fileId ? `/api/v1/files/${d.fileId}/download` : undefined,
        uploadedAt: d.createdAt.toISOString(),
        version: d.version,
        size: d.file?.sizeBytes ? `${Math.max(1, Math.round(d.file.sizeBytes / 1024))} KB` : undefined,
        notes: d.notes || undefined,
      }));
      const latest = history.length > 0 ? history[history.length - 1] : undefined;
      return {
        id: m.id,
        title: m.title,
        description: m.description || undefined,
        dueDate: m.dueDate ? m.dueDate.toISOString() : m.dueDateLabel || 'Scheduled',
        amount: m.amount,
        status: mapMilestoneStatusToFrontend(m.status),
        rawStatus: m.status,
        changeRequestFeedback: m.reviewFeedback || undefined,
        deliverableFile: latest,
        deliverableHistory: history,
      };
    }),
    changeRequests: (record.changeRequests || []).map((c: any) => ({
      id: c.id,
      title: c.title,
      reason: c.reason,
      impact: c.impact || undefined,
      status: c.status,
      decisionNote: c.decisionNote || undefined,
      createdAt: c.createdAt.toISOString(),
    })),
    activities: (record.activities || []).map((a: any) => ({
      id: a.id,
      action: a.action,
      summary: a.summary,
      createdAt: a.createdAt.toISOString(),
    })),
    completedAt: record.completedAt ? record.completedAt.toISOString() : undefined,
  };
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService
  ) {}

  async listEngagementsForUser(user: SafeUserEntity) {
    const projects = await this.findProjectsForUser(user);
    return projects.map((p: any) => ({
      id: p.engagement.id,
      projectId: p.id,
      hiringRequestId: p.hiringRequestId,
      acceptedVersion: p.engagement.acceptedVersion,
      agreedBudget: p.engagement.agreedBudget,
      agreedPricingModel: fromPricingModelEnum(p.engagement.agreedPricingModel),
      agreedTimeline: p.engagement.agreedTimeline,
      agreedScope: p.engagement.agreedScope,
      status: p.engagement.status,
      acceptedAt: p.engagement.acceptedAt.toISOString(),
    }));
  }

  async listProjectsForUser(user: SafeUserEntity) {
    const rows = await this.findProjectsForUser(user);
    return rows.map(serializeProject);
  }

  async getProjectByIdForUser(projectId: string, user: SafeUserEntity) {
    const project = await this.findAuthorizedProject(projectId, user);
    return serializeProject(project);
  }

  async createMilestone(
    projectId: string,
    user: SafeUserEntity,
    dto: CreateMilestoneDto,
    meta: RequestMeta
  ) {
    const project = await this.findAuthorizedProject(projectId, user);
    if (
      project.status === ProjectStatus.COMPLETED ||
      project.status === ProjectStatus.CANCELLED
    ) {
      throw new ConflictException({
        code: 'PROJECT_CLOSED',
        message: 'Milestones cannot be added to completed or cancelled projects.',
      });
    }

    const nextOrder = (project.milestones?.length || 0) + 1;
    await this.prisma.$transaction(async (tx) => {
      const created = await tx.projectMilestone.create({
        data: {
          projectId: project.id,
          sortOrder: nextOrder,
          title: dto.title,
          description: dto.description || null,
          dueDateLabel: dto.dueDateLabel || `Stage ${nextOrder}`,
          amount: dto.amount ?? 0,
          status: MilestoneStatus.UPCOMING,
        },
      });

      const totalCount = nextOrder;
      const approvedCount = (project.milestones || []).filter(
        (m: any) => m.status === MilestoneStatus.APPROVED
      ).length;
      const progressPercentage = Math.round((approvedCount / totalCount) * 100);

      await tx.project.update({
        where: { id: project.id },
        data: { progressPercentage },
      });

      await tx.projectActivity.create({
        data: {
          projectId: project.id,
          actorUserId: user.id,
          action: 'MILESTONE_CREATED',
          summary: `Created milestone "${dto.title}".`,
          metadata: { milestoneId: created.id },
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'PROJECT_MILESTONE_CREATED',
          entityType: 'project_milestone',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { projectId: project.id, title: dto.title },
        },
        tx
      );
    });

    return this.getProjectByIdForUser(project.id, user);
  }

  async submitDeliverable(
    projectId: string,
    milestoneId: string,
    user: SafeUserEntity,
    dto: SubmitDeliverableDto,
    meta: RequestMeta
  ) {
    const project = await this.findAuthorizedProject(projectId, user);
    if (project.freelancer.userId !== user.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN_ACTION',
        message: 'Only the assigned freelancer can submit milestone deliverables.',
      });
    }
    if (
      project.status === ProjectStatus.COMPLETED ||
      project.status === ProjectStatus.CANCELLED
    ) {
      throw new ConflictException({
        code: 'PROJECT_CLOSED',
        message: 'Cannot submit deliverables on a closed project.',
      });
    }

    const milestone = project.milestones.find((m: any) => m.id === milestoneId);
    if (!milestone) {
      throw new NotFoundException({
        code: 'MILESTONE_NOT_FOUND',
        message: 'Milestone does not belong to this project.',
      });
    }
    if (milestone.status === MilestoneStatus.APPROVED) {
      throw new ConflictException({
        code: 'MILESTONE_ALREADY_APPROVED',
        message: 'Approved milestones cannot receive new deliverable versions.',
      });
    }

    if (dto.fileId) {
      const file = await this.prisma.storedFile.findUnique({
        where: { id: dto.fileId },
        select: { ownerUserId: true },
      });
      if (!file || file.ownerUserId !== user.id) {
        throw new ForbiddenException({
          code: 'FILE_OWNERSHIP_DENIED',
          message: 'You can only attach files uploaded by your account.',
        });
      }
    }

    const nextVersion = (milestone.deliverables?.length || 0) + 1;

    await this.prisma.$transaction(async (tx) => {
      const deliv = await tx.deliverable.create({
        data: {
          projectId: project.id,
          milestoneId: milestone.id,
          uploadedByUserId: user.id,
          fileId: dto.fileId || null,
          fileName: dto.fileName,
          version: nextVersion,
          notes: dto.notes || null,
        },
      });

      await tx.projectMilestone.update({
        where: { id: milestone.id },
        data: { status: MilestoneStatus.DELIVERED },
      });

      await tx.project.update({
        where: { id: project.id },
        data: { status: ProjectStatus.SUBMITTED_FOR_REVIEW },
      });

      await tx.projectActivity.create({
        data: {
          projectId: project.id,
          actorUserId: user.id,
          action: 'DELIVERABLE_SUBMITTED',
          summary: `Submitted deliverable "${dto.fileName}" (v${nextVersion}) for "${milestone.title}".`,
          metadata: { deliverableId: deliv.id, milestoneId: milestone.id, version: nextVersion },
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'DELIVERABLE_SUBMITTED',
          entityType: 'deliverable',
          entityId: deliv.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { projectId: project.id, milestoneId: milestone.id, version: nextVersion },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: project.business.ownerUserId,
      type: NotificationType.PROJECT,
      title: 'Deliverable ready for review',
      message: `${project.freelancer.user.fullName} submitted "${dto.fileName}" for "${project.title}".`,
      linkView: 'project',
      recordId: project.id,
    });

    return this.getProjectByIdForUser(project.id, user);
  }

  async approveMilestone(
    projectId: string,
    milestoneId: string,
    user: SafeUserEntity,
    meta: RequestMeta
  ) {
    const project = await this.findAuthorizedProject(projectId, user);
    if (project.business.ownerUserId !== user.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN_ACTION',
        message: 'Only the client business owner can approve milestones.',
      });
    }
    const milestone = project.milestones.find((m: any) => m.id === milestoneId);
    if (!milestone) {
      throw new NotFoundException({
        code: 'MILESTONE_NOT_FOUND',
        message: 'Milestone does not belong to this project.',
      });
    }
    if (milestone.status === MilestoneStatus.APPROVED) {
      throw new ConflictException({
        code: 'MILESTONE_ALREADY_APPROVED',
        message: 'This milestone is already approved.',
      });
    }
    if (
      milestone.status !== MilestoneStatus.DELIVERED &&
      (milestone.deliverables?.length || 0) === 0
    ) {
      throw new BadRequestException({
        code: 'MILESTONE_NOT_DELIVERED',
        message: 'A deliverable must be submitted before approving this milestone.',
      });
    }

    const totalCount = project.milestones.length;
    const nextApprovedCount =
      project.milestones.filter((m: any) => m.status === MilestoneStatus.APPROVED).length + 1;
    const progressPercentage =
      totalCount > 0 ? Math.round((nextApprovedCount / totalCount) * 100) : 0;

    await this.prisma.$transaction(async (tx) => {
      await tx.projectMilestone.update({
        where: { id: milestone.id },
        data: {
          status: MilestoneStatus.APPROVED,
          reviewedByUserId: user.id,
          reviewedAt: new Date(),
        },
      });

      await tx.project.update({
        where: { id: project.id },
        data: {
          progressPercentage,
          status: ProjectStatus.ACTIVE,
        },
      });

      await tx.projectActivity.create({
        data: {
          projectId: project.id,
          actorUserId: user.id,
          action: 'MILESTONE_APPROVED',
          summary: `Approved milestone "${milestone.title}".`,
          metadata: { milestoneId: milestone.id, progressPercentage },
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'MILESTONE_APPROVED',
          entityType: 'project_milestone',
          entityId: milestone.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { projectId: project.id, progressPercentage },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: project.freelancer.userId,
      type: NotificationType.PROJECT,
      title: 'Milestone approved',
      message: `Milestone "${milestone.title}" was approved on "${project.title}".`,
      linkView: 'pro-projects',
      recordId: project.id,
    });

    return this.getProjectByIdForUser(project.id, user);
  }

  async requestMilestoneChanges(
    projectId: string,
    milestoneId: string,
    user: SafeUserEntity,
    dto: RequestMilestoneChangesDto,
    meta: RequestMeta
  ) {
    const project = await this.findAuthorizedProject(projectId, user);
    if (project.business.ownerUserId !== user.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN_ACTION',
        message: 'Only the client business owner can request milestone changes.',
      });
    }
    const milestone = project.milestones.find((m: any) => m.id === milestoneId);
    if (!milestone) {
      throw new NotFoundException({
        code: 'MILESTONE_NOT_FOUND',
        message: 'Milestone does not belong to this project.',
      });
    }
    if (milestone.status === MilestoneStatus.APPROVED) {
      throw new ConflictException({
        code: 'MILESTONE_ALREADY_APPROVED',
        message: 'Approved milestones cannot be reverted via change request.',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.projectMilestone.update({
        where: { id: milestone.id },
        data: {
          status: MilestoneStatus.CHANGES_REQUESTED,
          reviewFeedback: dto.feedback,
          reviewedByUserId: user.id,
          reviewedAt: new Date(),
        },
      });

      await tx.project.update({
        where: { id: project.id },
        data: { status: ProjectStatus.CHANGES_REQUESTED },
      });

      await tx.projectActivity.create({
        data: {
          projectId: project.id,
          actorUserId: user.id,
          action: 'MILESTONE_CHANGES_REQUESTED',
          summary: `Requested changes on "${milestone.title}": ${dto.feedback}`,
          metadata: { milestoneId: milestone.id },
        },
      });

      if (project.conversation?.id) {
        await tx.message.create({
          data: {
            conversationId: project.conversation.id,
            senderUserId: user.id,
            senderRole: user.role,
            body: `Changes requested on "${milestone.title}": ${dto.feedback}`,
          },
        });
        await tx.conversation.update({
          where: { id: project.conversation.id },
          data: { lastMessageAt: new Date() },
        });
      }

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'MILESTONE_CHANGES_REQUESTED',
          entityType: 'project_milestone',
          entityId: milestone.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { projectId: project.id, feedback: dto.feedback },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: project.freelancer.userId,
      type: NotificationType.PROJECT,
      title: 'Changes requested on deliverable',
      message: `Client feedback on "${milestone.title}": ${dto.feedback}`,
      linkView: 'pro-projects',
      recordId: project.id,
    });

    return this.getProjectByIdForUser(project.id, user);
  }

  async completeProject(projectId: string, user: SafeUserEntity, meta: RequestMeta) {
    const project = await this.findAuthorizedProject(projectId, user);
    if (project.business.ownerUserId !== user.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN_ACTION',
        message: 'Only the client business owner can mark a project complete.',
      });
    }
    if (project.status === ProjectStatus.COMPLETED) {
      return serializeProject(project);
    }

    if (
      !project.milestones ||
      project.milestones.length === 0 ||
      !project.milestones.every((m: any) => m.status === MilestoneStatus.APPROVED)
    ) {
      throw new BadRequestException({
        code: 'PROJECT_COMPLETION_CONDITIONS_NOT_MET',
        message: 'All project milestones must be approved before marking the project complete.',
      });
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { id: project.id },
        data: {
          status: ProjectStatus.COMPLETED,
          progressPercentage: 100,
          completedAt: now,
        },
      });

      await tx.engagement.update({
        where: { id: project.engagementId },
        data: { status: EngagementStatus.COMPLETED },
      });

      await tx.projectActivity.create({
        data: {
          projectId: project.id,
          actorUserId: user.id,
          action: 'PROJECT_COMPLETED',
          summary: 'All milestones approved and project marked complete.',
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'PROJECT_COMPLETED',
          entityType: 'project',
          entityId: project.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: project.freelancer.userId,
      type: NotificationType.PROJECT,
      title: 'Project marked complete',
      message: `Client confirmed completion for "${project.title}".`,
      linkView: 'pro-projects',
      recordId: project.id,
    });

    return this.getProjectByIdForUser(project.id, user);
  }

  async updateProjectStatus(
    projectId: string,
    user: SafeUserEntity,
    dto: UpdateProjectStatusDto,
    meta: RequestMeta
  ) {
    const project = await this.findAuthorizedProject(projectId, user);
    if (project.status === ProjectStatus.COMPLETED) {
      throw new ConflictException({
        code: 'PROJECT_ALREADY_COMPLETED',
        message: 'Completed projects cannot change status.',
      });
    }

    const targetStatus = dto.status as ProjectStatus;
    await this.prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { id: project.id },
        data: { status: targetStatus },
      });

      await tx.projectActivity.create({
        data: {
          projectId: project.id,
          actorUserId: user.id,
          action: 'PROJECT_STATUS_CHANGED',
          summary: dto.note
            ? `Status changed to ${targetStatus}: ${dto.note}`
            : `Status changed to ${targetStatus}.`,
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'PROJECT_STATUS_UPDATED',
          entityType: 'project',
          entityId: project.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { status: targetStatus, note: dto.note },
        },
        tx
      );
    });

    return this.getProjectByIdForUser(project.id, user);
  }

  async createChangeRequest(
    projectId: string,
    user: SafeUserEntity,
    dto: CreateProjectChangeRequestDto,
    meta: RequestMeta
  ) {
    const project = await this.findAuthorizedProject(projectId, user);
    await this.prisma.$transaction(async (tx) => {
      const cr = await tx.projectChangeRequest.create({
        data: {
          projectId: project.id,
          requestedByUserId: user.id,
          title: dto.title,
          reason: dto.reason,
          impact: dto.impact || null,
          status: ChangeRequestStatus.PENDING,
        },
      });

      await tx.projectActivity.create({
        data: {
          projectId: project.id,
          actorUserId: user.id,
          action: 'CHANGE_REQUEST_CREATED',
          summary: `Submitted change request "${dto.title}".`,
          metadata: { changeRequestId: cr.id },
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'PROJECT_CHANGE_REQUEST_CREATED',
          entityType: 'project_change_request',
          entityId: cr.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { projectId: project.id, title: dto.title },
        },
        tx
      );
    });

    const otherUserId =
      project.business.ownerUserId === user.id
        ? project.freelancer.userId
        : project.business.ownerUserId;
    await this.notifications.notifyUser({
      userId: otherUserId,
      type: NotificationType.PROJECT,
      title: 'Project change request submitted',
      message: `"${dto.title}" requires review on "${project.title}".`,
      linkView: otherUserId === project.business.ownerUserId ? 'project' : 'pro-projects',
      recordId: project.id,
    });

    return this.getProjectByIdForUser(project.id, user);
  }

  async decideChangeRequest(
    projectId: string,
    crId: string,
    user: SafeUserEntity,
    dto: DecideChangeRequestDto,
    meta: RequestMeta
  ) {
    const project = await this.findAuthorizedProject(projectId, user);
    const cr = project.changeRequests.find((c: any) => c.id === crId);
    if (!cr) {
      throw new NotFoundException({
        code: 'CHANGE_REQUEST_NOT_FOUND',
        message: 'Change request was not found on this project.',
      });
    }
    if (cr.requestedByUserId === user.id) {
      throw new ForbiddenException({
        code: 'SELF_DECISION_FORBIDDEN',
        message: 'The other party must approve or decline your change request.',
      });
    }
    if (cr.status !== ChangeRequestStatus.PENDING) {
      throw new ConflictException({
        code: 'CHANGE_REQUEST_DECIDED',
        message: 'This change request has already been decided.',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.projectChangeRequest.update({
        where: { id: cr.id },
        data: {
          status:
            dto.decision === 'APPROVED'
              ? ChangeRequestStatus.APPROVED
              : ChangeRequestStatus.DECLINED,
          decidedByUserId: user.id,
          decidedAt: new Date(),
          decisionNote: dto.decisionNote || null,
        },
      });

      await tx.projectActivity.create({
        data: {
          projectId: project.id,
          actorUserId: user.id,
          action: 'CHANGE_REQUEST_DECIDED',
          summary: `Change request "${cr.title}" was marked ${dto.decision}.`,
          metadata: { changeRequestId: cr.id, decision: dto.decision },
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'PROJECT_CHANGE_REQUEST_DECIDED',
          entityType: 'project_change_request',
          entityId: cr.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { projectId: project.id, decision: dto.decision },
        },
        tx
      );
    });

    return this.getProjectByIdForUser(project.id, user);
  }

  private async findProjectsForUser(user: SafeUserEntity) {
    if (user.role === UserRole.BUSINESS) {
      const business = await this.prisma.business.findUnique({
        where: { ownerUserId: user.id },
        select: { id: true },
      });
      if (!business) return [];
      return this.prisma.project.findMany({
        where: { businessId: business.id },
        orderBy: { createdAt: 'desc' },
        include: PROJECT_FULL_INCLUDE,
      });
    }

    if (user.role === UserRole.FREELANCER) {
      const freelancer = await this.prisma.freelancerProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      if (!freelancer) return [];
      return this.prisma.project.findMany({
        where: { freelancerId: freelancer.id },
        orderBy: { createdAt: 'desc' },
        include: PROJECT_FULL_INCLUDE,
      });
    }

    return [];
  }

  private async findAuthorizedProject(projectId: string, user: SafeUserEntity) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: PROJECT_FULL_INCLUDE,
    });
    if (!project) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project was not found.',
      });
    }
    const isOwner =
      project.business.ownerUserId === user.id || project.freelancer.userId === user.id;
    if (!isOwner) {
      throw new ForbiddenException({
        code: 'PROJECT_ACCESS_DENIED',
        message: 'You do not have permission to access this project.',
      });
    }
    return project;
  }
}
