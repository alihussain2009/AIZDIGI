import {
  BadRequestException,
  Body,
  ConflictException,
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
import {
  NotificationType,
  TokenType,
  UserRole,
  UserStatus,
  VerificationDecision,
  VerificationStatus,
} from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { AuditService } from '../audit/audit.module';
import type { RequestMeta } from '../auth/auth.service';
import { generateOpaqueToken, normalizeEmail, sha256Hex } from '../common/crypto.util';
import { CsrfGuard } from '../common/csrf.guard';
import {
  CurrentUser,
  Roles,
  type RequestWithAuth,
  type SafeUserEntity,
} from '../common/decorators';
import { RolesGuard } from '../common/roles.guard';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { loadAppConfig } from '../config/env.config';
import {
  serializeFreelancerProfile,
  type FullFreelancerRecord,
} from '../freelancers/freelancer.mapper';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';

const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

export class AdminApproveDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  reason?: string;

  @IsOptional()
  @IsBoolean()
  identityVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  workSamplesVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  certificationsVerified?: boolean;
}

export class AdminReasonDto {
  @Trim()
  @IsString()
  @MinLength(5, { message: 'Please provide a clear reason (at least 5 characters).' })
  @MaxLength(1000)
  reason!: string;
}

export class AdminCreateCategoryDto {
  @Trim()
  @IsString()
  @MinLength(2, { message: 'Category name must be at least 2 characters.' })
  @MaxLength(120)
  name!: string;

  @Trim()
  @IsString()
  @MinLength(5, { message: 'Description must be at least 5 characters.' })
  @MaxLength(500)
  description!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(64)
  iconName?: string;
}

export class AdminInviteStaffDto {
  @Trim()
  @IsEmail({}, { message: 'Please enter a valid staff email address.' })
  @MaxLength(255)
  email!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  fullName?: string;

  @IsIn(['ADMIN', 'EXPERT'], {
    message: 'Staff invitations can only assign ADMIN or EXPERT roles.',
  })
  role!: 'ADMIN' | 'EXPERT';
}

const ADMIN_FREELANCER_INCLUDE = {
  user: { select: { id: true, fullName: true, email: true, status: true } },
  services: { include: { category: true } },
  portfolioItems: {
    include: { category: true, file: true },
    orderBy: { sortOrder: 'asc' as const },
  },
  certifications: {
    include: { file: true },
    orderBy: { createdAt: 'desc' as const },
  },
  verificationDocFile: true,
  verificationReviews: {
    include: { actorUser: { select: { id: true, fullName: true, role: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
};

@Injectable()
export class AdminService {
  private readonly config = loadAppConfig();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService
  ) {}

  async getStats() {
    const [
      totalUsers,
      businessUsers,
      freelancerUsers,
      staffUsers,
      pendingReviewQueue,
      draftProfiles,
      approvedProfiles,
      rejectedProfiles,
      suspendedProfiles,
      activeCategories,
      activeHiringRequests,
      activeProjects,
      openSupportTickets,
      openDisputes,
      openModerationFlags,
      masterPlanInquiries,
      activeMasterPlanEngagements,
      billingRecordsCount,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: UserRole.BUSINESS } }),
      this.prisma.user.count({ where: { role: UserRole.FREELANCER } }),
      this.prisma.user.count({ where: { role: { in: [UserRole.ADMIN, UserRole.EXPERT] } } }),
      this.prisma.freelancerProfile.count({
        where: {
          verificationStatus: {
            in: [
              VerificationStatus.SUBMITTED,
              VerificationStatus.UNDER_REVIEW,
              VerificationStatus.CHANGES_REQUESTED,
            ],
          },
        },
      }),
      this.prisma.freelancerProfile.count({ where: { verificationStatus: VerificationStatus.DRAFT } }),
      this.prisma.freelancerProfile.count({
        where: { verificationStatus: VerificationStatus.APPROVED, isPublished: true },
      }),
      this.prisma.freelancerProfile.count({ where: { verificationStatus: VerificationStatus.REJECTED } }),
      this.prisma.freelancerProfile.count({ where: { verificationStatus: VerificationStatus.SUSPENDED } }),
      this.prisma.serviceCategory.count({ where: { isActive: true, isRetired: false } }),
      this.prisma.hiringRequest.count(),
      this.prisma.project.count(),
      this.prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      this.prisma.disputeReport.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      this.prisma.moderationFlag.count({ where: { status: 'OPEN' } }),
      this.prisma.masterPlanInquiry.count(),
      this.prisma.masterPlanEngagement.count({ where: { status: 'ACTIVE' } }),
      this.prisma.billingRecord.count(),
    ]);

    return {
      totalUsers,
      businessUsers,
      freelancerUsers,
      staffUsers,
      pendingReviewQueue,
      draftProfiles,
      approvedProfiles,
      rejectedProfiles,
      suspendedProfiles,
      activeCategories,
      activeHiringRequests,
      activeProjects,
      openSupportTickets,
      openDisputes,
      openModerationFlags,
      masterPlanInquiries,
      activeMasterPlanEngagements,
      billingRecordsCount,
      aiProviderConfigured: Boolean(
        (process.env.GEMINI_API_KEY || '').trim() || (process.env.OPENAI_API_KEY || '').trim()
      ),
    };
  }

  async listUsers(params: { q?: string; role?: string; status?: string }) {
    const q = params.q?.trim();
    const roleFilter = params.role?.trim().toUpperCase();
    const statusFilter = params.status?.trim().toUpperCase();

    const where: Record<string, unknown> = {};
    if (roleFilter && roleFilter !== 'ALL' && Object.values(UserRole).includes(roleFilter as UserRole)) {
      where.role = roleFilter as UserRole;
    }
    if (
      statusFilter &&
      statusFilter !== 'ALL' &&
      Object.values(UserStatus).includes(statusFilter as UserStatus)
    ) {
      where.status = statusFilter as UserStatus;
    }
    if (q) {
      where.OR = [{ fullName: { contains: q } }, { email: { contains: q } }];
    }

    const users = await this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        lastLoginAt: true,
        business: { select: { id: true, name: true, onboardingCompleted: true } },
        freelancerProfile: {
          select: { id: true, verificationStatus: true, isPublished: true, headline: true },
        },
      },
    });

    return users.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt.toISOString(),
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      businessName: u.business?.name || undefined,
      freelancerProfileId: u.freelancerProfile?.id || undefined,
      verificationStatus: u.freelancerProfile?.verificationStatus || undefined,
      isPublished: u.freelancerProfile?.isPublished ?? undefined,
    }));
  }

  async suspendUser(
    targetUserId: string,
    admin: SafeUserEntity,
    dto: AdminReasonDto,
    meta: RequestMeta
  ) {
    if (targetUserId === admin.id) {
      throw new ForbiddenException({
        code: 'SELF_SUSPENSION_FORBIDDEN',
        message: 'Operations administrators cannot suspend their own account.',
      });
    }

    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      include: { freelancerProfile: { select: { id: true } } },
    });
    if (!target) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User account was not found.',
      });
    }
    if (target.role === UserRole.ADMIN) {
      throw new ForbiddenException({
        code: 'ADMIN_PROTECTION',
        message: 'Admin accounts cannot be suspended from the dashboard.',
      });
    }

    const now = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: target.id },
        data: { status: UserStatus.SUSPENDED },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          lastLoginAt: true,
        },
      });

      await tx.session.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: now },
      });

      if (target.freelancerProfile) {
        await tx.freelancerProfile.update({
          where: { id: target.freelancerProfile.id },
          data: { isPublished: false },
        });
      }

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'USER_ACCOUNT_SUSPENDED',
          entityType: 'user',
          entityId: target.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { reason: dto.reason, targetRole: target.role },
        },
        tx
      );

      return user;
    });

    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      lastLoginAt: updated.lastLoginAt ? updated.lastLoginAt.toISOString() : null,
    };
  }

  async reactivateUser(targetUserId: string, admin: SafeUserEntity, meta: RequestMeta) {
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
    });
    if (!target) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User account was not found.',
      });
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: target.id },
        data: { status: UserStatus.ACTIVE },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          lastLoginAt: true,
        },
      });

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'USER_ACCOUNT_REACTIVATED',
          entityType: 'user',
          entityId: target.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { targetRole: target.role },
        },
        tx
      );

      return user;
    });

    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      lastLoginAt: updated.lastLoginAt ? updated.lastLoginAt.toISOString() : null,
    };
  }

  async listAllCategories() {
    return this.prisma.serviceCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        code: true,
        slug: true,
        name: true,
        description: true,
        iconName: true,
        sortOrder: true,
        isActive: true,
        isRetired: true,
      },
    });
  }

  async createCategory(dto: AdminCreateCategoryDto, admin: SafeUserEntity, meta: RequestMeta) {
    const baseSlug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64);

    if (!baseSlug) {
      throw new BadRequestException({
        code: 'INVALID_CATEGORY_NAME',
        message: 'Category name must contain letters or digits.',
      });
    }

    const existing = await this.prisma.serviceCategory.findFirst({
      where: {
        OR: [{ slug: baseSlug }, { name: dto.name }],
      },
    });
    if (existing) {
      throw new ConflictException({
        code: 'CATEGORY_ALREADY_EXISTS',
        message: 'A service category with this name or slug already exists.',
      });
    }

    const agg = await this.prisma.serviceCategory.aggregate({ _max: { sortOrder: true } });
    const nextSortOrder = (agg._max.sortOrder ?? 0) + 1;
    const code = `CAT_${baseSlug.replace(/-/g, '_').toUpperCase().slice(0, 20)}_${nextSortOrder}`;

    const created = await this.prisma.$transaction(async (tx) => {
      const cat = await tx.serviceCategory.create({
        data: {
          code,
          slug: baseSlug,
          name: dto.name,
          description: dto.description,
          iconName: dto.iconName?.trim() || 'Tag',
          sortOrder: nextSortOrder,
          isActive: true,
          isRetired: false,
        },
        select: {
          id: true,
          code: true,
          slug: true,
          name: true,
          description: true,
          iconName: true,
          sortOrder: true,
          isActive: true,
          isRetired: true,
        },
      });

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'SERVICE_CATEGORY_CREATED',
          entityType: 'service_category',
          entityId: cat.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { slug: cat.slug, name: cat.name },
        },
        tx
      );

      return cat;
    });

    return created;
  }

  async toggleCategoryActive(categoryId: string, admin: SafeUserEntity, meta: RequestMeta) {
    const existing = await this.prisma.serviceCategory.findUnique({ where: { id: categoryId } });
    if (!existing) {
      throw new NotFoundException({
        code: 'CATEGORY_NOT_FOUND',
        message: 'Service category was not found.',
      });
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const cat = await tx.serviceCategory.update({
        where: { id: existing.id },
        data: { isActive: !existing.isActive },
        select: {
          id: true,
          code: true,
          slug: true,
          name: true,
          description: true,
          iconName: true,
          sortOrder: true,
          isActive: true,
          isRetired: true,
        },
      });

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'SERVICE_CATEGORY_UPDATED',
          entityType: 'service_category',
          entityId: cat.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { isActive: cat.isActive },
        },
        tx
      );

      return cat;
    });

    return updated;
  }

  async createStaffInvite(dto: AdminInviteStaffDto, admin: SafeUserEntity, meta: RequestMeta) {
    const email = normalizeEmail(dto.email);
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: 'USER_ALREADY_EXISTS',
        message: 'An account with this email address already exists on the platform.',
      });
    }

    const rawToken = generateOpaqueToken(32);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const now = new Date();
    const invitedRole = dto.role === 'EXPERT' ? UserRole.EXPERT : UserRole.ADMIN;

    await this.prisma.$transaction(async (tx) => {
      await tx.authToken.updateMany({
        where: { email, type: TokenType.STAFF_INVITE, usedAt: null },
        data: { usedAt: now },
      });

      await tx.authToken.create({
        data: {
          email,
          type: TokenType.STAFF_INVITE,
          tokenHash: sha256Hex(rawToken),
          metadata: {
            role: invitedRole,
            invitedByUserId: admin.id,
            ...(dto.fullName ? { fullName: dto.fullName } : {}),
          },
          expiresAt,
        },
      });

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'ADMIN_STAFF_INVITE_CREATED',
          entityType: 'auth_token',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { invitedEmail: email, invitedRole },
        },
        tx
      );
    });

    const inviteUrl = `${this.config.publicAppUrl.replace(/\/$/, '')}/invite/${encodeURIComponent(rawToken)}`;
    return {
      email,
      role: invitedRole,
      expiresAt: expiresAt.toISOString(),
      inviteUrl,
    };
  }

  async listVerifications(statusFilter?: string) {
    const normalized = (statusFilter || 'ALL').trim().toUpperCase();
    let where: Record<string, unknown> = {};

    if (normalized === 'QUEUE') {
      where = {
        verificationStatus: {
          in: [
            VerificationStatus.SUBMITTED,
            VerificationStatus.UNDER_REVIEW,
            VerificationStatus.CHANGES_REQUESTED,
          ],
        },
      };
    } else if (
      normalized !== 'ALL' &&
      Object.values(VerificationStatus).includes(normalized as VerificationStatus)
    ) {
      where = { verificationStatus: normalized as VerificationStatus };
    }

    const rows = await this.prisma.freelancerProfile.findMany({
      where,
      orderBy: [{ submittedAt: 'desc' }, { updatedAt: 'desc' }],
      include: ADMIN_FREELANCER_INCLUDE,
    });

    return rows.map((r) =>
      serializeFreelancerProfile(r as unknown as FullFreelancerRecord, { includePrivate: true })
    );
  }

  async getVerificationDetail(freelancerId: string) {
    const row = await this.prisma.freelancerProfile.findUnique({
      where: { id: freelancerId },
      include: ADMIN_FREELANCER_INCLUDE,
    });
    if (!row) {
      throw new NotFoundException({
        code: 'FREELANCER_NOT_FOUND',
        message: 'Freelancer profile was not found.',
      });
    }
    return serializeFreelancerProfile(row as unknown as FullFreelancerRecord, {
      includePrivate: true,
    });
  }

  async markUnderReview(freelancerId: string, admin: SafeUserEntity, meta: RequestMeta) {
    const profile = await this.findProfileOrThrow(freelancerId);
    if (
      profile.verificationStatus !== VerificationStatus.SUBMITTED &&
      profile.verificationStatus !== VerificationStatus.UNDER_REVIEW
    ) {
      throw new BadRequestException({
        code: 'INVALID_VERIFICATION_TRANSITION',
        message: 'Only submitted profiles can be moved to under review.',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.freelancerProfile.update({
        where: { id: profile.id },
        data: { verificationStatus: VerificationStatus.UNDER_REVIEW },
      });
      await tx.verificationReview.create({
        data: {
          freelancerId: profile.id,
          actorUserId: admin.id,
          decision: VerificationDecision.UNDER_REVIEW,
          reason: 'Verification review started by operations.',
        },
      });
      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'FREELANCER_VERIFICATION_UNDER_REVIEW',
          entityType: 'freelancer_profile',
          entityId: profile.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );
    });

    return this.getVerificationDetail(profile.id);
  }

  async approve(
    freelancerId: string,
    admin: SafeUserEntity,
    dto: AdminApproveDto,
    meta: RequestMeta
  ) {
    const profile = await this.findProfileOrThrow(freelancerId);
    if (profile.userId === admin.id) {
      throw new ForbiddenException({
        code: 'SELF_APPROVAL_FORBIDDEN',
        message: 'Reviewers cannot approve their own profile.',
      });
    }
    if (
      profile.verificationStatus !== VerificationStatus.SUBMITTED &&
      profile.verificationStatus !== VerificationStatus.UNDER_REVIEW &&
      profile.verificationStatus !== VerificationStatus.CHANGES_REQUESTED
    ) {
      throw new BadRequestException({
        code: 'INVALID_VERIFICATION_TRANSITION',
        message: `Cannot approve profile currently in ${profile.verificationStatus} state.`,
      });
    }

    const reason = dto.reason?.trim() || 'Verification review approved.';
    const identityChecked = dto.identityVerified ?? Boolean(profile.identityDocType);
    const workSamplesChecked = dto.workSamplesVerified ?? profile.portfolioItems.length > 0;
    const certChecked = dto.certificationsVerified ?? false;

    await this.prisma.$transaction(async (tx) => {
      await tx.freelancerProfile.update({
        where: { id: profile.id },
        data: {
          verificationStatus: VerificationStatus.APPROVED,
          isPublished: true,
          approvedAt: new Date(),
          verificationFeedback: null,
          identityVerified: identityChecked,
          workSamplesVerified: workSamplesChecked,
          certificationsVerified: certChecked,
        },
      });

      if (certChecked) {
        await tx.certification.updateMany({
          where: { freelancerId: profile.id },
          data: { isVerified: true },
        });
      }

      await tx.verificationReview.create({
        data: {
          freelancerId: profile.id,
          actorUserId: admin.id,
          decision: VerificationDecision.APPROVED,
          reason,
          metadata: {
            identityVerified: identityChecked,
            workSamplesVerified: workSamplesChecked,
            certificationsVerified: certChecked,
          },
        },
      });

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'FREELANCER_APPROVED',
          entityType: 'freelancer_profile',
          entityId: profile.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { reason, identityChecked, workSamplesChecked, certChecked },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: profile.userId,
      type: NotificationType.VERIFICATION,
      title: 'Freelancer profile approved',
      message: 'Your verification review passed. Your profile is now listed in the marketplace.',
      linkView: 'pro-verification',
      recordId: profile.id,
    });

    return this.getVerificationDetail(profile.id);
  }

  async requestChanges(
    freelancerId: string,
    admin: SafeUserEntity,
    dto: AdminReasonDto,
    meta: RequestMeta
  ) {
    const profile = await this.findProfileOrThrow(freelancerId);
    await this.prisma.$transaction(async (tx) => {
      await tx.freelancerProfile.update({
        where: { id: profile.id },
        data: {
          verificationStatus: VerificationStatus.CHANGES_REQUESTED,
          verificationFeedback: dto.reason,
          isPublished: false,
        },
      });
      await tx.verificationReview.create({
        data: {
          freelancerId: profile.id,
          actorUserId: admin.id,
          decision: VerificationDecision.CHANGES_REQUESTED,
          reason: dto.reason,
        },
      });
      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'FREELANCER_CHANGES_REQUESTED',
          entityType: 'freelancer_profile',
          entityId: profile.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { reason: dto.reason },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: profile.userId,
      type: NotificationType.VERIFICATION,
      title: 'Verification updates requested',
      message: dto.reason,
      linkView: 'pro-verification',
      recordId: profile.id,
    });

    return this.getVerificationDetail(profile.id);
  }

  async reject(
    freelancerId: string,
    admin: SafeUserEntity,
    dto: AdminReasonDto,
    meta: RequestMeta
  ) {
    const profile = await this.findProfileOrThrow(freelancerId);
    await this.prisma.$transaction(async (tx) => {
      await tx.freelancerProfile.update({
        where: { id: profile.id },
        data: {
          verificationStatus: VerificationStatus.REJECTED,
          verificationFeedback: dto.reason,
          isPublished: false,
        },
      });
      await tx.verificationReview.create({
        data: {
          freelancerId: profile.id,
          actorUserId: admin.id,
          decision: VerificationDecision.REJECTED,
          reason: dto.reason,
        },
      });
      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'FREELANCER_VERIFICATION_REJECTED',
          entityType: 'freelancer_profile',
          entityId: profile.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { reason: dto.reason },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: profile.userId,
      type: NotificationType.VERIFICATION,
      title: 'Verification application rejected',
      message: dto.reason,
      linkView: 'pro-verification',
      recordId: profile.id,
    });

    return this.getVerificationDetail(profile.id);
  }

  async suspend(
    freelancerId: string,
    admin: SafeUserEntity,
    dto: AdminReasonDto,
    meta: RequestMeta
  ) {
    const profile = await this.findProfileOrThrow(freelancerId);
    await this.prisma.$transaction(async (tx) => {
      await tx.freelancerProfile.update({
        where: { id: profile.id },
        data: {
          verificationStatus: VerificationStatus.SUSPENDED,
          verificationFeedback: dto.reason,
          isPublished: false,
        },
      });
      await tx.verificationReview.create({
        data: {
          freelancerId: profile.id,
          actorUserId: admin.id,
          decision: VerificationDecision.SUSPENDED,
          reason: dto.reason,
        },
      });
      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'FREELANCER_SUSPENDED',
          entityType: 'freelancer_profile',
          entityId: profile.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { reason: dto.reason },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: profile.userId,
      type: NotificationType.VERIFICATION,
      title: 'Marketplace listing suspended',
      message: dto.reason,
      linkView: 'pro-verification',
      recordId: profile.id,
    });

    return this.getVerificationDetail(profile.id);
  }

  async listAuditLogs(limit = 50) {
    const rows = await this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(limit, 1), 100),
      include: {
        actorUser: { select: { id: true, fullName: true, role: true } },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      timestamp: row.createdAt.toISOString(),
      actor: row.actorUser?.fullName || 'System',
      action: row.action,
      targetType: row.entityType,
      targetId: row.entityId || '-',
      details: row.metadata ? JSON.stringify(row.metadata) : row.action,
    }));
  }

  private async findProfileOrThrow(freelancerId: string) {
    const profile = await this.prisma.freelancerProfile.findUnique({
      where: { id: freelancerId },
      include: { portfolioItems: true },
    });
    if (!profile) {
      throw new NotFoundException({
        code: 'FREELANCER_NOT_FOUND',
        message: 'Freelancer profile was not found.',
      });
    }
    return profile;
  }
}

@Controller('admin')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('verifications')
  async listVerifications(@Query('status') status?: string) {
    const verifications = await this.adminService.listVerifications(status);
    return { verifications };
  }

  @Get('verifications/:freelancerId')
  async getVerification(@Param('freelancerId') freelancerId: string) {
    const verification = await this.adminService.getVerificationDetail(freelancerId);
    return { verification };
  }

  @Post('verifications/:freelancerId/under-review')
  async markUnderReview(
    @Param('freelancerId') freelancerId: string,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const verification = await this.adminService.markUnderReview(
      freelancerId,
      admin,
      this.meta(req)
    );
    return { verification };
  }

  @Post('verifications/:freelancerId/approve')
  async approve(
    @Param('freelancerId') freelancerId: string,
    @Body() dto: AdminApproveDto,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const verification = await this.adminService.approve(
      freelancerId,
      admin,
      dto,
      this.meta(req)
    );
    return { verification };
  }

  @Post('verifications/:freelancerId/request-changes')
  async requestChanges(
    @Param('freelancerId') freelancerId: string,
    @Body() dto: AdminReasonDto,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const verification = await this.adminService.requestChanges(
      freelancerId,
      admin,
      dto,
      this.meta(req)
    );
    return { verification };
  }

  @Post('verifications/:freelancerId/reject')
  async reject(
    @Param('freelancerId') freelancerId: string,
    @Body() dto: AdminReasonDto,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const verification = await this.adminService.reject(
      freelancerId,
      admin,
      dto,
      this.meta(req)
    );
    return { verification };
  }

  @Post('verifications/:freelancerId/suspend')
  async suspend(
    @Param('freelancerId') freelancerId: string,
    @Body() dto: AdminReasonDto,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const verification = await this.adminService.suspend(
      freelancerId,
      admin,
      dto,
      this.meta(req)
    );
    return { verification };
  }

  @Get('stats')
  async getStats() {
    const stats = await this.adminService.getStats();
    return { stats };
  }

  @Get('users')
  async listUsers(
    @Query('q') q?: string,
    @Query('role') role?: string,
    @Query('status') status?: string
  ) {
    const users = await this.adminService.listUsers({ q, role, status });
    return { users };
  }

  @Post('users/:userId/suspend')
  async suspendUser(
    @Param('userId') userId: string,
    @Body() dto: AdminReasonDto,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const user = await this.adminService.suspendUser(userId, admin, dto, this.meta(req));
    return { user };
  }

  @Post('users/:userId/reactivate')
  async reactivateUser(
    @Param('userId') userId: string,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const user = await this.adminService.reactivateUser(userId, admin, this.meta(req));
    return { user };
  }

  @Get('categories')
  async listCategories() {
    const categories = await this.adminService.listAllCategories();
    return { categories };
  }

  @Post('categories')
  async createCategory(
    @Body() dto: AdminCreateCategoryDto,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const category = await this.adminService.createCategory(dto, admin, this.meta(req));
    return { category };
  }

  @Post('categories/:categoryId/toggle')
  async toggleCategory(
    @Param('categoryId') categoryId: string,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const category = await this.adminService.toggleCategoryActive(
      categoryId,
      admin,
      this.meta(req)
    );
    return { category };
  }

  @Post('staff/invite')
  async inviteStaff(
    @Body() dto: AdminInviteStaffDto,
    @CurrentUser() admin: SafeUserEntity,
    @Req() req: RequestWithAuth
  ) {
    const invite = await this.adminService.createStaffInvite(dto, admin, this.meta(req));
    return { invite };
  }

  @Get('audit-logs')
  async listAuditLogs(@Query('limit') limitRaw?: string) {
    const limit = limitRaw ? Number(limitRaw) : 50;
    const logs = await this.adminService.listAuditLogs(Number.isFinite(limit) ? limit : 50);
    return { logs };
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
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
