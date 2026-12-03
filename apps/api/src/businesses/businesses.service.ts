import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  BusinessStage,
  GrowthActionPriority,
  GrowthActionStatus,
  MilestoneStatus,
  PresenceLevel,
  Prisma,
  ProjectStatus,
  type Business,
} from '@prisma/client';
import { AuditService } from '../audit/audit.module';
import type { RequestMeta } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  calculateBusinessCompleteness,
  normalizeStringArray,
  serializeBusiness,
  toPrismaPresence,
  toPrismaStage,
  type SerializedBusinessProfile,
} from './business.mapper';
import type {
  CreateBusinessMetricDto,
  CreateGrowthActionDto,
  UpsertBusinessDto,
  UpdateGrowthActionStatusDto,
} from './dto/business.dto';

@Injectable()
export class BusinessesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async getOrCreateForOwner(ownerUserId: string): Promise<SerializedBusinessProfile> {
    let business = await this.prisma.business.findUnique({
      where: { ownerUserId },
    });

    if (!business) {
      business = await this.prisma.business.create({
        data: {
          ownerUserId,
          name: '',
          industry: '',
          businessType: '',
          stage: BusinessStage.EARLY_STAGE,
          location: '',
          targetAudience: '',
          goals: [],
          monthlyBudget: '',
          currentPresence: PresenceLevel.NONE,
          websiteUrl: '',
          socialMediaStatus: '',
          marketingActivities: [],
          teamSize: '',
          primaryChallenges: [],
          onboardingStep: 1,
          onboardingCompleted: false,
          completeness: 0,
        },
      });
    }

    return serializeBusiness(business);
  }

  async findByOwnerOrThrow(ownerUserId: string): Promise<SerializedBusinessProfile> {
    const business = await this.prisma.business.findUnique({
      where: { ownerUserId },
    });
    if (!business) {
      throw new NotFoundException({
        code: 'BUSINESS_NOT_FOUND',
        message: 'Business profile has not been initialized yet.',
      });
    }
    return serializeBusiness(business);
  }

  async upsertForOwner(
    ownerUserId: string,
    dto: UpsertBusinessDto,
    meta: RequestMeta
  ): Promise<SerializedBusinessProfile> {
    const websiteUrlNormalized = this.validateSafeUrl(dto.websiteUrl);
    const source = dto.source || 'onboarding';

    const existing = await this.prisma.business.findUnique({
      where: { ownerUserId },
    });

    const nextName = dto.name !== undefined ? dto.name.trim() : existing?.name ?? '';
    const nextIndustry =
      dto.industry !== undefined ? dto.industry.trim() : existing?.industry ?? '';
    const nextBusinessType =
      dto.type !== undefined ? dto.type.trim() : existing?.businessType ?? '';
    const nextStage =
      dto.stage !== undefined
        ? toPrismaStage(dto.stage)
        : existing?.stage ?? BusinessStage.EARLY_STAGE;
    const nextLocation =
      dto.location !== undefined ? dto.location.trim() : existing?.location ?? '';
    const nextTargetAudience =
      dto.targetAudience !== undefined
        ? dto.targetAudience.trim()
        : existing?.targetAudience ?? '';
    const nextGoals =
      dto.goals !== undefined
        ? normalizeStringArray(dto.goals)
        : normalizeStringArray(existing?.goals);
    const nextMonthlyBudget =
      dto.monthlyBudget !== undefined
        ? dto.monthlyBudget.trim()
        : existing?.monthlyBudget ?? '';
    const nextCurrentPresence =
      dto.currentPresence !== undefined
        ? toPrismaPresence(dto.currentPresence)
        : existing?.currentPresence ?? PresenceLevel.NONE;
    const nextWebsiteUrl =
      websiteUrlNormalized !== undefined ? websiteUrlNormalized : existing?.websiteUrl ?? '';
    const nextSocialMediaStatus =
      dto.socialMediaStatus !== undefined
        ? dto.socialMediaStatus.trim()
        : existing?.socialMediaStatus ?? '';
    const nextMarketingActivities =
      dto.marketingActivities !== undefined
        ? normalizeStringArray(dto.marketingActivities)
        : normalizeStringArray(existing?.marketingActivities);
    const nextTeamSize =
      dto.teamSize !== undefined ? dto.teamSize.trim() : existing?.teamSize ?? '';
    const nextPrimaryChallenges =
      dto.primaryChallenges !== undefined
        ? normalizeStringArray(dto.primaryChallenges)
        : normalizeStringArray(existing?.primaryChallenges);

    const nextOnboardingStep =
      dto.onboardingStep !== undefined ? dto.onboardingStep : existing?.onboardingStep ?? 1;
    const nextOnboardingCompleted =
      dto.onboardingCompleted !== undefined
        ? dto.onboardingCompleted
        : existing?.onboardingCompleted ?? false;

    if (nextOnboardingCompleted) {
      this.assertOnboardingComplete({
        name: nextName,
        industry: nextIndustry,
        goals: nextGoals,
        monthlyBudget: nextMonthlyBudget,
        primaryChallenges: nextPrimaryChallenges,
      });
    }

    const completeness = calculateBusinessCompleteness({
      name: nextName,
      industry: nextIndustry,
      businessType: nextBusinessType,
      location: nextLocation,
      targetAudience: nextTargetAudience,
      goals: nextGoals,
      monthlyBudget: nextMonthlyBudget,
      websiteUrl: nextWebsiteUrl,
      socialMediaStatus: nextSocialMediaStatus,
      marketingActivities: nextMarketingActivities,
      teamSize: nextTeamSize,
      primaryChallenges: nextPrimaryChallenges,
      onboardingCompleted: nextOnboardingCompleted,
    });

    const completedAt =
      nextOnboardingCompleted && !existing?.onboardingCompletedAt
        ? new Date()
        : nextOnboardingCompleted
          ? existing?.onboardingCompletedAt ?? new Date()
          : null;

    const saved = await this.prisma.$transaction(async (tx) => {
      const dataPayload = {
        name: nextName,
        industry: nextIndustry,
        businessType: nextBusinessType,
        stage: nextStage,
        location: nextLocation,
        targetAudience: nextTargetAudience,
        goals: nextGoals,
        monthlyBudget: nextMonthlyBudget,
        currentPresence: nextCurrentPresence,
        websiteUrl: nextWebsiteUrl,
        socialMediaStatus: nextSocialMediaStatus,
        marketingActivities: nextMarketingActivities,
        teamSize: nextTeamSize,
        primaryChallenges: nextPrimaryChallenges,
        onboardingStep: nextOnboardingStep,
        onboardingCompleted: nextOnboardingCompleted,
        onboardingCompletedAt: completedAt,
        completeness,
      };

      const record = existing
        ? await tx.business.update({
            where: { id: existing.id },
            data: dataPayload,
          })
        : await tx.business.create({
            data: {
              ownerUserId,
              ...dataPayload,
            },
          });

      await this.recordContextHistory(tx, existing, record, ownerUserId, source);

      const becameCompleted = nextOnboardingCompleted && !existing?.onboardingCompleted;
      await this.audit.log(
        {
          actorUserId: ownerUserId,
          action: becameCompleted ? 'BUSINESS_ONBOARDING_COMPLETED' : 'BUSINESS_PROFILE_UPDATED',
          entityType: 'business',
          entityId: record.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: {
            onboardingStep: record.onboardingStep,
            onboardingCompleted: record.onboardingCompleted,
            completeness: record.completeness,
            source,
          },
        },
        tx
      );

      return record;
    });

    return serializeBusiness(saved);
  }

  private validateSafeUrl(raw?: string): string | undefined {
    if (raw === undefined) {
      return undefined;
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return '';
    }
    const lower = trimmed.toLowerCase();
    if (
      lower.startsWith('javascript:') ||
      lower.startsWith('data:') ||
      lower.startsWith('vbscript:')
    ) {
      throw new BadRequestException({
        code: 'INVALID_WEBSITE_URL',
        message: 'Website URL uses a disallowed scheme.',
      });
    }
    return trimmed;
  }

  private assertOnboardingComplete(data: {
    name: string;
    industry: string;
    goals: string[];
    monthlyBudget: string;
    primaryChallenges: string[];
  }): void {
    const missing: string[] = [];
    if (data.name.trim().length < 2) missing.push('Business name');
    if (!data.industry.trim()) missing.push('Industry');
    if (data.goals.length === 0) missing.push('Business goals');
    if (!data.monthlyBudget.trim()) missing.push('Monthly budget');
    if (data.primaryChallenges.length === 0) missing.push('Primary challenges');

    if (missing.length > 0) {
      throw new BadRequestException({
        code: 'ONBOARDING_INCOMPLETE',
        message: `Please complete required onboarding details before finishing: ${missing.join(', ')}.`,
        details: missing,
      });
    }
  }

  private async recordContextHistory(
    tx: Prisma.TransactionClient,
    previous: Business | null,
    current: Business,
    actorUserId: string,
    source: string
  ): Promise<void> {
    const trackedKeys: Array<keyof Business> = [
      'name',
      'industry',
      'businessType',
      'stage',
      'location',
      'targetAudience',
      'goals',
      'monthlyBudget',
      'currentPresence',
      'websiteUrl',
      'socialMediaStatus',
      'marketingActivities',
      'teamSize',
      'primaryChallenges',
    ];

    const entries: Prisma.BusinessContextEntryCreateManyInput[] = [];
    for (const key of trackedKeys) {
      const prevVal = previous ? previous[key] : null;
      const nextVal = current[key];
      if (JSON.stringify(prevVal) !== JSON.stringify(nextVal)) {
        entries.push({
          businessId: current.id,
          updatedByUserId: actorUserId,
          fieldKey: String(key),
          previousValue: (prevVal ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          newValue: (nextVal ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          source,
        });
      }
    }

    if (entries.length > 0) {
      await tx.businessContextEntry.createMany({ data: entries });
    }
  }

  async listGrowthActions(ownerUserId: string) {
    const business = await this.getOrCreateBusinessRecord(ownerUserId);
    const items = await this.prisma.growthActionItem.findMany({
      where: { businessId: business.id },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((item) => this.serializeGrowthAction(item));
  }

  async createGrowthAction(
    ownerUserId: string,
    dto: CreateGrowthActionDto,
    meta: RequestMeta
  ) {
    const business = await this.getOrCreateBusinessRecord(ownerUserId);
    const title = dto.title.trim();
    const reason = dto.reason.trim();
    if (title.length < 2) {
      throw new BadRequestException({
        code: 'INVALID_ACTION_TITLE',
        message: 'Growth step title must be at least 2 characters.',
      });
    }

    if (dto.recommendationKey) {
      const existing = await this.prisma.growthActionItem.findFirst({
        where: { businessId: business.id, recommendationKey: dto.recommendationKey },
      });
      if (existing) {
        return this.serializeGrowthAction(existing);
      }
    }

    const priority =
      dto.priority === 'Low'
        ? GrowthActionPriority.LOW
        : dto.priority === 'Medium'
          ? GrowthActionPriority.MEDIUM
          : GrowthActionPriority.HIGH;

    const created = await this.prisma.$transaction(async (tx) => {
      const item = await tx.growthActionItem.create({
        data: {
          businessId: business.id,
          title,
          reason: reason || 'Added to Business Growth Plan.',
          priority,
          status: GrowthActionStatus.TO_DO,
          serviceCategoryId: dto.serviceCategoryId || null,
          serviceCategoryName: dto.serviceCategoryName || null,
          origin: dto.origin || 'Added by owner',
          recommendationKey: dto.recommendationKey || null,
        },
      });

      await this.audit.log(
        {
          actorUserId: ownerUserId,
          action: 'GROWTH_ACTION_CREATED',
          entityType: 'growth_action_item',
          entityId: item.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { title },
        },
        tx
      );

      return item;
    });

    return this.serializeGrowthAction(created);
  }

  async updateGrowthActionStatus(
    ownerUserId: string,
    actionId: string,
    dto: UpdateGrowthActionStatusDto,
    meta: RequestMeta
  ) {
    const business = await this.getOrCreateBusinessRecord(ownerUserId);
    const existing = await this.prisma.growthActionItem.findUnique({ where: { id: actionId } });
    if (!existing || existing.businessId !== business.id) {
      throw new NotFoundException({
        code: 'GROWTH_ACTION_NOT_FOUND',
        message: 'Growth plan step was not found.',
      });
    }

    const status =
      dto.status === 'In progress'
        ? GrowthActionStatus.IN_PROGRESS
        : dto.status === 'Snoozed'
          ? GrowthActionStatus.SNOOZED
          : dto.status === 'Completed'
            ? GrowthActionStatus.COMPLETED
            : dto.status === 'Dismissed'
              ? GrowthActionStatus.DISMISSED
              : GrowthActionStatus.TO_DO;

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.growthActionItem.update({
        where: { id: existing.id },
        data: { status },
      });

      await this.audit.log(
        {
          actorUserId: ownerUserId,
          action: 'GROWTH_ACTION_STATUS_UPDATED',
          entityType: 'growth_action_item',
          entityId: existing.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { status },
        },
        tx
      );

      return saved;
    });

    return this.serializeGrowthAction(updated);
  }

  async getBusinessAnalytics(ownerUserId: string) {
    const business = await this.getOrCreateBusinessRecord(ownerUserId);
    const [
      totalRequests,
      acceptedRequests,
      activeProjects,
      completedProjects,
      milestonesTotal,
      milestonesApproved,
      milestonesDelivered,
      growthTotal,
      growthDone,
      customMetrics,
    ] = await Promise.all([
      this.prisma.hiringRequest.count({ where: { businessId: business.id } }),
      this.prisma.hiringRequest.count({ where: { businessId: business.id, status: 'ACCEPTED' } }),
      this.prisma.project.count({
        where: { businessId: business.id, status: { in: [ProjectStatus.ACTIVE, ProjectStatus.SUBMITTED_FOR_REVIEW, ProjectStatus.CHANGES_REQUESTED] } },
      }),
      this.prisma.project.count({
        where: { businessId: business.id, status: ProjectStatus.COMPLETED },
      }),
      this.prisma.projectMilestone.count({
        where: { project: { businessId: business.id } },
      }),
      this.prisma.projectMilestone.count({
        where: { project: { businessId: business.id }, status: MilestoneStatus.APPROVED },
      }),
      this.prisma.projectMilestone.count({
        where: { project: { businessId: business.id }, status: MilestoneStatus.DELIVERED },
      }),
      this.prisma.growthActionItem.count({ where: { businessId: business.id } }),
      this.prisma.growthActionItem.count({
        where: { businessId: business.id, status: GrowthActionStatus.COMPLETED },
      }),
      this.prisma.businessMetric.findMany({
        where: { businessId: business.id },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);

    const platformKpis = [
      {
        id: 'kpi_hiring_requests',
        label: 'Hiring Requests Sent',
        value: String(totalRequests),
        change: `${acceptedRequests} accepted`,
        source: 'MySQL Hiring Records',
        updatedDate: 'Live',
      },
      {
        id: 'kpi_projects_active',
        label: 'Active & Completed Projects',
        value: String(activeProjects + completedProjects),
        change: `${completedProjects} completed`,
        source: 'MySQL Project Records',
        updatedDate: 'Live',
      },
      {
        id: 'kpi_milestones_approved',
        label: 'Approved Deliverables',
        value: `${milestonesApproved}/${milestonesTotal}`,
        change: `${milestonesDelivered} awaiting review`,
        source: 'MySQL Milestone Records',
        updatedDate: 'Live',
      },
    ];

    const customKpis = customMetrics.map((m) => ({
      id: m.id,
      label: m.label,
      value: m.value,
      change: m.changeText,
      source: m.source,
      updatedDate: m.recordedAtLabel,
    }));

    return {
      kpis: [...customKpis, ...platformKpis],
      summary: {
        totalRequests,
        acceptedRequests,
        activeProjects,
        completedProjects,
        milestonesTotal,
        milestonesApproved,
        milestonesDelivered,
        growthTotal,
        growthDone,
        profileCompleteness: business.completeness,
        integrationsConfigured: false,
      },
    };
  }

  async addBusinessMetric(
    ownerUserId: string,
    dto: CreateBusinessMetricDto,
    meta: RequestMeta
  ) {
    const business = await this.getOrCreateBusinessRecord(ownerUserId);
    const label = dto.label.trim();
    const value = dto.value.trim();
    if (label.length < 2 || !value) {
      throw new BadRequestException({
        code: 'INVALID_METRIC',
        message: 'Metric label and current figure are required.',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      const created = await tx.businessMetric.create({
        data: {
          businessId: business.id,
          label,
          value,
          changeText: 'Added by owner',
          source: dto.source?.trim() || 'Manual store report',
          recordedAtLabel: new Date().toLocaleDateString(),
        },
      });

      await this.audit.log(
        {
          actorUserId: ownerUserId,
          action: 'BUSINESS_METRIC_ADDED',
          entityType: 'business_metric',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { label },
        },
        tx
      );
    });

    return this.getBusinessAnalytics(ownerUserId);
  }

  private async getOrCreateBusinessRecord(ownerUserId: string): Promise<Business> {
    let business = await this.prisma.business.findUnique({ where: { ownerUserId } });
    if (!business) {
      business = await this.prisma.business.create({
        data: {
          ownerUserId,
          name: '',
          industry: '',
          businessType: '',
          stage: BusinessStage.EARLY_STAGE,
          location: '',
          targetAudience: '',
          goals: [],
          monthlyBudget: '',
          currentPresence: PresenceLevel.NONE,
          websiteUrl: '',
          socialMediaStatus: '',
          marketingActivities: [],
          teamSize: '',
          primaryChallenges: [],
          onboardingStep: 1,
          onboardingCompleted: false,
          completeness: 0,
        },
      });
    }
    return business;
  }

  private serializeGrowthAction(item: any) {
    const priority: 'High' | 'Medium' | 'Low' =
      item.priority === GrowthActionPriority.LOW
        ? 'Low'
        : item.priority === GrowthActionPriority.MEDIUM
          ? 'Medium'
          : 'High';

    const status: 'To do' | 'In progress' | 'Snoozed' | 'Completed' | 'Dismissed' =
      item.status === GrowthActionStatus.IN_PROGRESS
        ? 'In progress'
        : item.status === GrowthActionStatus.SNOOZED
          ? 'Snoozed'
          : item.status === GrowthActionStatus.COMPLETED
            ? 'Completed'
            : item.status === GrowthActionStatus.DISMISSED
              ? 'Dismissed'
              : 'To do';

    return {
      id: item.id,
      recommendationId: item.recommendationKey || undefined,
      title: item.title,
      reason: item.reason,
      priority,
      status,
      serviceCategoryId: item.serviceCategoryId || undefined,
      serviceCategoryName: item.serviceCategoryName || undefined,
      linkedProjectId: item.linkedProjectId || undefined,
      origin: item.origin,
    };
  }
}
