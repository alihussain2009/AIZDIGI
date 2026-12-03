import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EngagementStatus,
  HiringActor,
  HiringStatus,
  MilestoneStatus,
  NotificationType,
  ProjectStatus,
  UserRole,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { AuditService } from '../audit/audit.module';
import type { RequestMeta } from '../auth/auth.service';
import type { SafeUserEntity } from '../common/decorators';
import { fromPricingModelEnum, toPricingModelEnum } from '../freelancers/freelancer.mapper';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AcceptProposalDto,
  CreateCounterProposalDto,
  CreateHiringRequestDto,
  DeclineOrWithdrawHiringDto,
} from './dto/hiring.dto';

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80';

const HIRING_INCLUDE = {
  business: {
    include: { owner: { select: { id: true, fullName: true } } },
  },
  freelancer: {
    include: { user: { select: { id: true, fullName: true } } },
  },
  proposals: {
    orderBy: { version: 'asc' as const },
  },
  project: {
    select: { id: true },
  },
  engagement: {
    select: { id: true },
  },
};

function serializeHiringStatus(
  status: HiringStatus
): 'Requested' | 'Negotiating' | 'Accepted' | 'Declined' | 'Withdrawn' | 'Expired' {
  switch (status) {
    case HiringStatus.NEGOTIATING:
      return 'Negotiating';
    case HiringStatus.ACCEPTED:
      return 'Accepted';
    case HiringStatus.DECLINED:
      return 'Declined';
    case HiringStatus.WITHDRAWN:
      return 'Withdrawn';
    case HiringStatus.EXPIRED:
      return 'Expired';
    case HiringStatus.REQUESTED:
    default:
      return 'Requested';
  }
}

export function serializeHiringRequest(record: any) {
  return {
    id: record.id,
    businessId: record.businessId,
    businessName: record.business?.name || record.business?.owner?.fullName || 'Business client',
    freelancerId: record.freelancerId,
    freelancerName: record.freelancer?.user?.fullName || 'Freelancer',
    freelancerAvatar: record.freelancer?.avatarUrl || DEFAULT_AVATAR,
    serviceCategory: record.serviceCategoryName,
    projectTitle: record.projectTitle,
    scopeRequirements: record.scopeRequirements,
    budget: record.budget,
    timeline: record.timeline,
    pricingModel: fromPricingModelEnum(record.pricingModel),
    additionalTerms: record.additionalTerms || undefined,
    attachmentDownloadUrl: record.attachmentFileId
      ? `/api/v1/files/${record.attachmentFileId}/download`
      : undefined,
    status: serializeHiringStatus(record.status),
    rawStatus: record.status,
    createdDate: record.createdAt.toISOString(),
    currentVersion: record.currentVersion,
    proposals: (record.proposals || []).map((p: any) => ({
      id: p.id,
      version: p.version,
      proposedBy: p.proposedByActor === HiringActor.FREELANCER ? 'freelancer' : 'business',
      createdAt: p.createdAt.toISOString(),
      budget: p.budget,
      timeline: p.timeline,
      pricingModel: fromPricingModelEnum(p.pricingModel),
      scopeRequirements: p.scopeRequirements,
      additionalTerms: p.additionalTerms || undefined,
      notes: p.notes || undefined,
      attachmentDownloadUrl: p.attachmentFileId
        ? `/api/v1/files/${p.attachmentFileId}/download`
        : undefined,
    })),
    businessAcceptedVersion: record.businessAcceptedVersion,
    freelancerAcceptedVersion: record.freelancerAcceptedVersion,
    acceptedByBusiness:
      record.businessAcceptedVersion !== null &&
      record.businessAcceptedVersion === record.currentVersion,
    acceptedByFreelancer:
      record.freelancerAcceptedVersion !== null &&
      record.freelancerAcceptedVersion === record.currentVersion,
    declineReason: record.declineReason || undefined,
    withdrawReason: record.withdrawReason || undefined,
    engagementId: record.engagement?.id || undefined,
    projectId: record.project?.id || undefined,
  };
}

@Injectable()
export class HiringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService
  ) {}

  async listForUser(user: SafeUserEntity) {
    if (user.role === UserRole.BUSINESS) {
      const business = await this.prisma.business.findUnique({
        where: { ownerUserId: user.id },
        select: { id: true },
      });
      if (!business) return [];
      const rows = await this.prisma.hiringRequest.findMany({
        where: { businessId: business.id },
        orderBy: { createdAt: 'desc' },
        include: HIRING_INCLUDE,
      });
      return rows.map(serializeHiringRequest);
    }

    if (user.role === UserRole.FREELANCER) {
      const freelancer = await this.prisma.freelancerProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      if (!freelancer) return [];
      const rows = await this.prisma.hiringRequest.findMany({
        where: { freelancerId: freelancer.id },
        orderBy: { createdAt: 'desc' },
        include: HIRING_INCLUDE,
      });
      return rows.map(serializeHiringRequest);
    }

    return [];
  }

  async getByIdForUser(requestId: string, user: SafeUserEntity) {
    const row = await this.prisma.hiringRequest.findUnique({
      where: { id: requestId },
      include: HIRING_INCLUDE,
    });
    if (!row) {
      throw new NotFoundException({
        code: 'HIRING_REQUEST_NOT_FOUND',
        message: 'Hiring request was not found.',
      });
    }
    this.assertPartyAccess(row, user);
    return serializeHiringRequest(row);
  }

  async createRequest(user: SafeUserEntity, dto: CreateHiringRequestDto, meta: RequestMeta) {
    const business = await this.prisma.business.findUnique({
      where: { ownerUserId: user.id },
    });
    if (!business) {
      throw new NotFoundException({
        code: 'BUSINESS_NOT_FOUND',
        message: 'Please set up your business profile before sending a hiring request.',
      });
    }

    const freelancer = await this.prisma.freelancerProfile.findFirst({
      where: {
        id: dto.freelancerId,
        verificationStatus: VerificationStatus.APPROVED,
        isPublished: true,
        user: { status: UserStatus.ACTIVE },
      },
      include: {
        user: { select: { id: true, fullName: true } },
        services: { include: { category: true } },
      },
    });
    if (!freelancer) {
      throw new BadRequestException({
        code: 'FREELANCER_NOT_HIREABLE',
        message: 'Only approved and active marketplace freelancers can receive hiring requests.',
      });
    }

    if (dto.attachmentFileId) {
      await this.assertFileOwnership(dto.attachmentFileId, user.id);
    }

    let resolvedCategoryId: string | null = null;
    let resolvedCategoryName =
      dto.serviceCategory?.trim() ||
      freelancer.services[0]?.category?.name ||
      'Consulting & Strategy';

    if (dto.serviceCategoryIdOrSlug) {
      const cat = await this.prisma.serviceCategory.findFirst({
        where: {
          isActive: true,
          isRetired: false,
          OR: [
            { id: dto.serviceCategoryIdOrSlug },
            { code: dto.serviceCategoryIdOrSlug },
            { slug: dto.serviceCategoryIdOrSlug },
          ],
        },
      });
      if (cat) {
        resolvedCategoryId = cat.id;
        resolvedCategoryName = cat.name;
      }
    }

    const pricingModel = toPricingModelEnum(dto.pricingModel);

    const created = await this.prisma.$transaction(async (tx) => {
      const reqRecord = await tx.hiringRequest.create({
        data: {
          businessId: business.id,
          freelancerId: freelancer.id,
          serviceCategoryId: resolvedCategoryId,
          serviceCategoryName: resolvedCategoryName,
          projectTitle: dto.projectTitle,
          scopeRequirements: dto.scopeRequirements,
          budget: dto.budget,
          pricingModel,
          timeline: dto.timeline,
          additionalTerms: dto.additionalTerms || null,
          attachmentFileId: dto.attachmentFileId || null,
          status: HiringStatus.REQUESTED,
          currentVersion: 1,
          businessAcceptedVersion: 1,
          freelancerAcceptedVersion: null,
        },
      });

      await tx.hiringProposalVersion.create({
        data: {
          hiringRequestId: reqRecord.id,
          version: 1,
          proposedByActor: HiringActor.BUSINESS,
          proposedByUserId: user.id,
          budget: dto.budget,
          pricingModel,
          timeline: dto.timeline,
          scopeRequirements: dto.scopeRequirements,
          additionalTerms: dto.additionalTerms || null,
          notes: 'Initial project request',
          attachmentFileId: dto.attachmentFileId || null,
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'HIRING_REQUEST_CREATED',
          entityType: 'hiring_request',
          entityId: reqRecord.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { freelancerId: freelancer.id, budget: dto.budget, pricingModel },
        },
        tx
      );

      return tx.hiringRequest.findUniqueOrThrow({
        where: { id: reqRecord.id },
        include: HIRING_INCLUDE,
      });
    });

    await this.notifications.notifyUser({
      userId: freelancer.userId,
      type: NotificationType.HIRING,
      title: 'New hiring request received',
      message: `${business.name || user.fullName} sent a proposal for "${dto.projectTitle}".`,
      linkView: 'pro-requests',
      recordId: created.id,
    });

    return serializeHiringRequest(created);
  }

  async createCounterProposal(
    requestId: string,
    user: SafeUserEntity,
    dto: CreateCounterProposalDto,
    meta: RequestMeta
  ) {
    if (dto.attachmentFileId) {
      await this.assertFileOwnership(dto.attachmentFileId, user.id);
    }

    const { updated, notifyRecipientUserId, proposerLabel } = await this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.hiringRequest.findUnique({
          where: { id: requestId },
          include: HIRING_INCLUDE,
        });
        if (!existing) {
          throw new NotFoundException({
            code: 'HIRING_REQUEST_NOT_FOUND',
            message: 'Hiring request was not found.',
          });
        }

        const actor = this.assertPartyAccess(existing, user);

        if (
          existing.status !== HiringStatus.REQUESTED &&
          existing.status !== HiringStatus.NEGOTIATING
        ) {
          throw new ConflictException({
            code: 'HIRING_REQUEST_IMMUTABLE',
            message: `Cannot counter-propose when request is ${serializeHiringStatus(existing.status).toLowerCase()}.`,
          });
        }

        const nextVersion = existing.currentVersion + 1;
        const nextPricing = dto.pricingModel
          ? toPricingModelEnum(dto.pricingModel)
          : existing.pricingModel;

        // Optimistic concurrency guard on currentVersion
        const guardUpdate = await tx.hiringRequest.updateMany({
          where: {
            id: existing.id,
            currentVersion: existing.currentVersion,
            status: { in: [HiringStatus.REQUESTED, HiringStatus.NEGOTIATING] },
          },
          data: {
            status: HiringStatus.NEGOTIATING,
            currentVersion: nextVersion,
            budget: dto.budget,
            pricingModel: nextPricing,
            timeline: dto.timeline,
            scopeRequirements: dto.scopeRequirements,
            additionalTerms:
              dto.additionalTerms !== undefined ? dto.additionalTerms : existing.additionalTerms,
            businessAcceptedVersion: actor === HiringActor.BUSINESS ? nextVersion : null,
            freelancerAcceptedVersion: actor === HiringActor.FREELANCER ? nextVersion : null,
          },
        });

        if (guardUpdate.count !== 1) {
          throw new ConflictException({
            code: 'CONCURRENT_PROPOSAL_MODIFICATION',
            message: 'Another proposal update just occurred. Please refresh and review the latest version.',
          });
        }

        await tx.hiringProposalVersion.create({
          data: {
            hiringRequestId: existing.id,
            version: nextVersion,
            proposedByActor: actor,
            proposedByUserId: user.id,
            budget: dto.budget,
            pricingModel: nextPricing,
            timeline: dto.timeline,
            scopeRequirements: dto.scopeRequirements,
            additionalTerms:
              dto.additionalTerms !== undefined ? dto.additionalTerms : existing.additionalTerms,
            notes: dto.notes || `Updated proposal terms (v${nextVersion})`,
            attachmentFileId: dto.attachmentFileId || null,
          },
        });

        await this.audit.log(
          {
            actorUserId: user.id,
            action: 'PROPOSAL_VERSION_CREATED',
            entityType: 'hiring_request',
            entityId: existing.id,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            requestId: meta.requestId,
            metadata: { version: nextVersion, actor, budget: dto.budget },
          },
          tx
        );

        const fresh = await tx.hiringRequest.findUniqueOrThrow({
          where: { id: existing.id },
          include: HIRING_INCLUDE,
        });

        const recipient =
          actor === HiringActor.BUSINESS
            ? existing.freelancer.userId
            : existing.business.ownerUserId;

        return {
          updated: fresh,
          notifyRecipientUserId: recipient,
          proposerLabel: actor === HiringActor.BUSINESS ? 'Business' : 'Freelancer',
        };
      }
    );

    await this.notifications.notifyUser({
      userId: notifyRecipientUserId,
      type: NotificationType.HIRING,
      title: `Updated proposal v${updated.currentVersion}`,
      message: `${proposerLabel} shared updated terms for "${updated.projectTitle}".`,
      linkView:
        updated.business.ownerUserId === notifyRecipientUserId ? 'hiring' : 'pro-requests',
      recordId: updated.id,
    });

    return serializeHiringRequest(updated);
  }

  async acceptLatestProposal(
    requestId: string,
    user: SafeUserEntity,
    dto: AcceptProposalDto,
    meta: RequestMeta
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.hiringRequest.findUnique({
        where: { id: requestId },
        include: HIRING_INCLUDE,
      });
      if (!existing) {
        throw new NotFoundException({
          code: 'HIRING_REQUEST_NOT_FOUND',
          message: 'Hiring request was not found.',
        });
      }

      const actor = this.assertPartyAccess(existing, user);

      if (
        existing.status !== HiringStatus.REQUESTED &&
        existing.status !== HiringStatus.NEGOTIATING
      ) {
        throw new ConflictException({
          code: 'HIRING_REQUEST_NOT_OPEN',
          message: `Cannot accept proposal when request is ${serializeHiringStatus(existing.status).toLowerCase()}.`,
        });
      }

      if (dto.version !== existing.currentVersion) {
        throw new ConflictException({
          code: 'STALE_PROPOSAL_VERSION',
          message: `You must accept the latest proposal version (v${existing.currentVersion}).`,
        });
      }

      const nextBizVer =
        actor === HiringActor.BUSINESS ? dto.version : existing.businessAcceptedVersion;
      const nextFreeVer =
        actor === HiringActor.FREELANCER ? dto.version : existing.freelancerAcceptedVersion;

      const isDualAccepted =
        nextBizVer !== null &&
        nextFreeVer !== null &&
        nextBizVer === existing.currentVersion &&
        nextFreeVer === existing.currentVersion;

      const guard = await tx.hiringRequest.updateMany({
        where: {
          id: existing.id,
          currentVersion: existing.currentVersion,
          status: { in: [HiringStatus.REQUESTED, HiringStatus.NEGOTIATING] },
          ...(actor === HiringActor.BUSINESS
            ? { businessAcceptedVersion: existing.businessAcceptedVersion }
            : { freelancerAcceptedVersion: existing.freelancerAcceptedVersion }),
        },
        data: {
          ...(actor === HiringActor.BUSINESS
            ? { businessAcceptedVersion: dto.version }
            : { freelancerAcceptedVersion: dto.version }),
          status: isDualAccepted ? HiringStatus.ACCEPTED : HiringStatus.NEGOTIATING,
        },
      });

      if (guard.count !== 1) {
        throw new ConflictException({
          code: 'CONCURRENT_ACCEPTANCE_CONFLICT',
          message: 'Proposal state changed concurrently. Please refresh and try again.',
        });
      }

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'PROPOSAL_ACCEPTED',
          entityType: 'hiring_request',
          entityId: existing.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { actor, version: dto.version, mutualAcceptance: isDualAccepted },
        },
        tx
      );

      let createdProjectId: string | null = null;
      if (isDualAccepted) {
        const latestProposal = existing.proposals.find((p) => p.version === dto.version);
        if (!latestProposal) {
          throw new ConflictException({
            code: 'PROPOSAL_VERSION_MISSING',
            message: 'Accepted proposal snapshot could not be found.',
          });
        }

        const engagement = await tx.engagement.create({
          data: {
            hiringRequestId: existing.id,
            businessId: existing.businessId,
            freelancerId: existing.freelancerId,
            acceptedVersion: dto.version,
            agreedBudget: latestProposal.budget,
            agreedPricingModel: latestProposal.pricingModel,
            agreedTimeline: latestProposal.timeline,
            agreedScope: latestProposal.scopeRequirements,
            agreedTerms: latestProposal.additionalTerms,
            status: EngagementStatus.ACTIVE,
          },
        });

        const project = await tx.project.create({
          data: {
            engagementId: engagement.id,
            hiringRequestId: existing.id,
            businessId: existing.businessId,
            freelancerId: existing.freelancerId,
            title: existing.projectTitle,
            serviceCategoryName: existing.serviceCategoryName,
            status: ProjectStatus.ACTIVE,
            progressPercentage: 0,
            startDate: new Date(),
          },
        });
        createdProjectId = project.id;

        const m1Amount = Math.round(latestProposal.budget * 0.4);
        const m2Amount = Math.max(0, latestProposal.budget - m1Amount);

        await tx.projectMilestone.createMany({
          data: [
            {
              projectId: project.id,
              sortOrder: 1,
              title: 'Stage 1: Initial review and layout plan',
              description: 'Initial architecture, plan, or first deliverable package.',
              dueDateLabel: 'Stage 1',
              amount: m1Amount,
              status: MilestoneStatus.UPCOMING,
            },
            {
              projectId: project.id,
              sortOrder: 2,
              title: 'Stage 2: Final setup and handoff files',
              description: 'Final production deliverables and complete handoff.',
              dueDateLabel: 'Stage 2',
              amount: m2Amount,
              status: MilestoneStatus.UPCOMING,
            },
          ],
        });

        await tx.projectActivity.create({
          data: {
            projectId: project.id,
            actorUserId: user.id,
            action: 'PROJECT_CREATED',
            summary: `Mutual acceptance on proposal v${dto.version} created engagement and workspace.`,
            metadata: { engagementId: engagement.id, version: dto.version },
          },
        });

        const conversation = await tx.conversation.create({
          data: {
            projectId: project.id,
            hiringRequestId: existing.id,
            businessId: existing.businessId,
            freelancerId: existing.freelancerId,
            title: existing.projectTitle,
            lastMessageAt: new Date(),
          },
        });

        await tx.conversationParticipant.createMany({
          data: [
            {
              conversationId: conversation.id,
              userId: existing.business.ownerUserId,
              role: UserRole.BUSINESS,
            },
            {
              conversationId: conversation.id,
              userId: existing.freelancer.userId,
              role: UserRole.FREELANCER,
            },
          ],
        });

        await tx.message.create({
          data: {
            conversationId: conversation.id,
            senderUserId: user.id,
            senderRole: user.role,
            body: `Project workspace "${existing.projectTitle}" started under agreed terms v${dto.version}.`,
          },
        });

        await this.audit.log(
          {
            actorUserId: user.id,
            action: 'ENGAGEMENT_AND_PROJECT_CREATED',
            entityType: 'project',
            entityId: project.id,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            requestId: meta.requestId,
            metadata: {
              hiringRequestId: existing.id,
              engagementId: engagement.id,
              conversationId: conversation.id,
              acceptedVersion: dto.version,
            },
          },
          tx
        );
      }

      const fresh = await tx.hiringRequest.findUniqueOrThrow({
        where: { id: existing.id },
        include: HIRING_INCLUDE,
      });

      return {
        hiringRequest: fresh,
        isDualAccepted,
        createdProjectId,
        actor,
      };
    });

    if (result.isDualAccepted) {
      await Promise.all([
        this.notifications.notifyUser({
          userId: result.hiringRequest.business.ownerUserId,
          type: NotificationType.PROJECT,
          title: 'Project workspace created',
          message: `Agreement v${result.hiringRequest.currentVersion} accepted by both sides for "${result.hiringRequest.projectTitle}".`,
          linkView: 'projects',
          recordId: result.createdProjectId || undefined,
        }),
        this.notifications.notifyUser({
          userId: result.hiringRequest.freelancer.userId,
          type: NotificationType.PROJECT,
          title: 'Project workspace created',
          message: `Agreement v${result.hiringRequest.currentVersion} accepted by both sides for "${result.hiringRequest.projectTitle}".`,
          linkView: 'pro-projects',
          recordId: result.createdProjectId || undefined,
        }),
      ]);
    } else {
      const otherUserId =
        result.actor === HiringActor.BUSINESS
          ? result.hiringRequest.freelancer.userId
          : result.hiringRequest.business.ownerUserId;
      await this.notifications.notifyUser({
        userId: otherUserId,
        type: NotificationType.HIRING,
        title: `Proposal v${result.hiringRequest.currentVersion} accepted`,
        message: `Your confirmation is needed on "${result.hiringRequest.projectTitle}" v${result.hiringRequest.currentVersion}.`,
        linkView:
          otherUserId === result.hiringRequest.business.ownerUserId ? 'hiring' : 'pro-requests',
        recordId: result.hiringRequest.id,
      });
    }

    return serializeHiringRequest(result.hiringRequest);
  }

  async declineRequest(
    requestId: string,
    user: SafeUserEntity,
    dto: DeclineOrWithdrawHiringDto,
    meta: RequestMeta
  ) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.hiringRequest.findUnique({
        where: { id: requestId },
        include: HIRING_INCLUDE,
      });
      if (!existing) {
        throw new NotFoundException({
          code: 'HIRING_REQUEST_NOT_FOUND',
          message: 'Hiring request was not found.',
        });
      }
      const actor = this.assertPartyAccess(existing, user);
      if (actor !== HiringActor.FREELANCER) {
        throw new ForbiddenException({
          code: 'FORBIDDEN_ACTION',
          message: 'Only the invited freelancer can decline this request.',
        });
      }
      if (
        existing.status !== HiringStatus.REQUESTED &&
        existing.status !== HiringStatus.NEGOTIATING
      ) {
        throw new ConflictException({
          code: 'HIRING_REQUEST_NOT_OPEN',
          message: 'Only active hiring requests can be declined.',
        });
      }

      await tx.hiringRequest.update({
        where: { id: existing.id },
        data: {
          status: HiringStatus.DECLINED,
          declineReason: dto.reason,
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'HIRING_REQUEST_DECLINED',
          entityType: 'hiring_request',
          entityId: existing.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { reason: dto.reason },
        },
        tx
      );

      return tx.hiringRequest.findUniqueOrThrow({
        where: { id: existing.id },
        include: HIRING_INCLUDE,
      });
    });

    await this.notifications.notifyUser({
      userId: updated.business.ownerUserId,
      type: NotificationType.HIRING,
      title: 'Hiring request declined',
      message: `${updated.freelancer.user.fullName} declined "${updated.projectTitle}": ${dto.reason}`,
      linkView: 'hiring',
      recordId: updated.id,
    });

    return serializeHiringRequest(updated);
  }

  async withdrawRequest(
    requestId: string,
    user: SafeUserEntity,
    reasonRaw: string | undefined,
    meta: RequestMeta
  ) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.hiringRequest.findUnique({
        where: { id: requestId },
        include: HIRING_INCLUDE,
      });
      if (!existing) {
        throw new NotFoundException({
          code: 'HIRING_REQUEST_NOT_FOUND',
          message: 'Hiring request was not found.',
        });
      }
      const actor = this.assertPartyAccess(existing, user);
      if (actor !== HiringActor.BUSINESS) {
        throw new ForbiddenException({
          code: 'FORBIDDEN_ACTION',
          message: 'Only the initiating business can withdraw this request.',
        });
      }
      if (
        existing.status !== HiringStatus.REQUESTED &&
        existing.status !== HiringStatus.NEGOTIATING
      ) {
        throw new ConflictException({
          code: 'HIRING_REQUEST_NOT_OPEN',
          message: 'Only pending or negotiating requests can be withdrawn.',
        });
      }

      await tx.hiringRequest.update({
        where: { id: existing.id },
        data: {
          status: HiringStatus.WITHDRAWN,
          withdrawReason: reasonRaw?.trim() || 'Withdrawn by business client.',
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'HIRING_REQUEST_WITHDRAWN',
          entityType: 'hiring_request',
          entityId: existing.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );

      return tx.hiringRequest.findUniqueOrThrow({
        where: { id: existing.id },
        include: HIRING_INCLUDE,
      });
    });

    await this.notifications.notifyUser({
      userId: updated.freelancer.userId,
      type: NotificationType.HIRING,
      title: 'Hiring request withdrawn',
      message: `The hiring request "${updated.projectTitle}" was withdrawn by the client.`,
      linkView: 'pro-requests',
      recordId: updated.id,
    });

    return serializeHiringRequest(updated);
  }

  private assertPartyAccess(record: any, user: SafeUserEntity): HiringActor {
    if (record.business?.ownerUserId === user.id) {
      return HiringActor.BUSINESS;
    }
    if (record.freelancer?.userId === user.id) {
      return HiringActor.FREELANCER;
    }
    throw new ForbiddenException({
      code: 'HIRING_ACCESS_DENIED',
      message: 'You do not have access to this hiring request.',
    });
  }

  private async assertFileOwnership(fileId: string, userId: string): Promise<void> {
    const file = await this.prisma.storedFile.findUnique({
      where: { id: fileId },
      select: { ownerUserId: true },
    });
    if (!file || file.ownerUserId !== userId) {
      throw new ForbiddenException({
        code: 'FILE_OWNERSHIP_DENIED',
        message: 'You can only attach files uploaded by your account.',
      });
    }
  }
}
