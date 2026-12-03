import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  NotificationType,
  Prisma,
  UserStatus,
  VerificationDecision,
  VerificationStatus,
} from '@prisma/client';
import { AuditService } from '../audit/audit.module';
import type { RequestMeta } from '../auth/auth.service';
import type { SafeUserEntity } from '../common/decorators';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateCertificationDto,
  CreatePortfolioItemDto,
  MarketplaceQueryDto,
  SetFreelancerServicesDto,
  SubmitVerificationDto,
  UpdateFreelancerProfileDto,
} from './dto/freelancer.dto';
import {
  fromVerificationStatusEnum,
  normalizeJsonStringList,
  serializeFreelancerProfile,
  toAvailabilityEnum,
  toPricingModelEnum,
  type FullFreelancerRecord,
} from './freelancer.mapper';

const FREELANCER_FULL_INCLUDE = {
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
export class FreelancersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService
  ) {}

  async getOrCreateForUser(userId: string) {
    let profile = await this.prisma.freelancerProfile.findUnique({
      where: { userId },
      include: FREELANCER_FULL_INCLUDE,
    });

    if (!profile) {
      profile = await this.prisma.freelancerProfile.create({
        data: {
          userId,
          headline: '',
          bio: '',
          avatarUrl: '',
          experienceYears: 0,
          location: '',
          serviceArea: '',
          languages: [],
          skills: [],
        },
        include: FREELANCER_FULL_INCLUDE,
      });
    }

    return serializeFreelancerProfile(profile as unknown as FullFreelancerRecord, {
      includePrivate: true,
    });
  }

  async updateMyProfile(user: SafeUserEntity, dto: UpdateFreelancerProfileDto, meta: RequestMeta) {
    const existing = await this.getOrCreateEntity(user.id);
    this.assertSafeOptionalUrl(dto.avatarUrl, 'avatarUrl');

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.freelancerProfile.update({
        where: { id: existing.id },
        data: {
          ...(dto.headline !== undefined ? { headline: dto.headline } : {}),
          ...(dto.bio !== undefined ? { bio: dto.bio } : {}),
          ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl } : {}),
          ...(dto.experienceYears !== undefined ? { experienceYears: dto.experienceYears } : {}),
          ...(dto.location !== undefined ? { location: dto.location } : {}),
          ...(dto.serviceArea !== undefined ? { serviceArea: dto.serviceArea } : {}),
          ...(dto.languages !== undefined
            ? { languages: normalizeJsonStringList(dto.languages) }
            : {}),
          ...(dto.skills !== undefined ? { skills: normalizeJsonStringList(dto.skills) } : {}),
          ...(dto.pricingModel !== undefined
            ? { pricingModel: toPricingModelEnum(dto.pricingModel) }
            : {}),
          ...(dto.startingPrice !== undefined ? { startingPrice: dto.startingPrice } : {}),
          ...(dto.availability !== undefined
            ? { availability: toAvailabilityEnum(dto.availability) }
            : {}),
        },
        include: FREELANCER_FULL_INCLUDE,
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'FREELANCER_PROFILE_UPDATED',
          entityType: 'freelancer_profile',
          entityId: saved.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );

      return saved;
    });

    return serializeFreelancerProfile(updated as unknown as FullFreelancerRecord, {
      includePrivate: true,
    });
  }

  async setMyServices(user: SafeUserEntity, dto: SetFreelancerServicesDto, meta: RequestMeta) {
    const profile = await this.getOrCreateEntity(user.id);
    const categories = await this.prisma.serviceCategory.findMany({
      where: { isActive: true, isRetired: false },
    });

    const catByKey = new Map<string, (typeof categories)[number]>();
    for (const cat of categories) {
      catByKey.set(cat.id, cat);
      catByKey.set(cat.code.toLowerCase(), cat);
      catByKey.set(cat.slug.toLowerCase(), cat);
    }

    const seenCatIds = new Set<string>();
    const resolvedItems = dto.services.map((item, idx) => {
      const match =
        catByKey.get(item.categoryIdOrSlug) ||
        catByKey.get(item.categoryIdOrSlug.trim().toLowerCase());
      if (!match) {
        throw new BadRequestException({
          code: 'INVALID_SERVICE_CATEGORY',
          message: `Unknown or retired service category: ${item.categoryIdOrSlug}`,
        });
      }
      if (seenCatIds.has(match.id)) {
        throw new BadRequestException({
          code: 'DUPLICATE_SERVICE_CATEGORY',
          message: `Category "${match.name}" was selected more than once.`,
        });
      }
      seenCatIds.add(match.id);
      return {
        freelancerId: profile.id,
        categoryId: match.id,
        customTitle: item.customTitle || null,
        pricingModel: toPricingModelEnum(item.pricingModel),
        rateAmount: item.rateAmount ?? 0,
        isPrimary: item.isPrimary ?? idx === 0,
      };
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.freelancerService.deleteMany({ where: { freelancerId: profile.id } });
      if (resolvedItems.length > 0) {
        await tx.freelancerService.createMany({ data: resolvedItems });
      }
      const saved = await tx.freelancerProfile.findUniqueOrThrow({
        where: { id: profile.id },
        include: FREELANCER_FULL_INCLUDE,
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'FREELANCER_SERVICES_UPDATED',
          entityType: 'freelancer_profile',
          entityId: profile.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { serviceCount: resolvedItems.length },
        },
        tx
      );
      return saved;
    });

    return serializeFreelancerProfile(updated as unknown as FullFreelancerRecord, {
      includePrivate: true,
    });
  }

  async addPortfolioItem(user: SafeUserEntity, dto: CreatePortfolioItemDto, meta: RequestMeta) {
    const profile = await this.getOrCreateEntity(user.id);
    this.assertSafeOptionalUrl(dto.externalUrl, 'externalUrl');
    this.assertSafeOptionalUrl(dto.imageUrl, 'imageUrl');

    if (dto.fileId) {
      await this.assertFileOwnership(dto.fileId, user.id);
    }

    let categoryId: string | null = null;
    if (dto.categoryIdOrSlug) {
      const cat = await this.prisma.serviceCategory.findFirst({
        where: {
          isActive: true,
          isRetired: false,
          OR: [
            { id: dto.categoryIdOrSlug },
            { code: dto.categoryIdOrSlug },
            { slug: dto.categoryIdOrSlug },
          ],
        },
      });
      if (!cat) {
        throw new BadRequestException({
          code: 'INVALID_SERVICE_CATEGORY',
          message: 'Selected portfolio category is invalid.',
        });
      }
      categoryId = cat.id;
    }

    const existingCount = await this.prisma.portfolioItem.count({
      where: { freelancerId: profile.id },
    });

    await this.prisma.portfolioItem.create({
      data: {
        freelancerId: profile.id,
        categoryId,
        title: dto.title,
        description: dto.description || null,
        externalUrl: dto.externalUrl || null,
        imageUrl: dto.imageUrl || null,
        fileId: dto.fileId || null,
        sortOrder: existingCount + 1,
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'FREELANCER_PORTFOLIO_ADDED',
      entityType: 'freelancer_profile',
      entityId: profile.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: { title: dto.title },
    });

    return this.getOrCreateForUser(user.id);
  }

  async removePortfolioItem(user: SafeUserEntity, itemId: string, meta: RequestMeta) {
    const profile = await this.getOrCreateEntity(user.id);
    const existing = await this.prisma.portfolioItem.findUnique({ where: { id: itemId } });
    if (!existing || existing.freelancerId !== profile.id) {
      throw new NotFoundException({
        code: 'PORTFOLIO_ITEM_NOT_FOUND',
        message: 'Portfolio item not found for your profile.',
      });
    }

    await this.prisma.portfolioItem.delete({ where: { id: itemId } });
    await this.audit.log({
      actorUserId: user.id,
      action: 'FREELANCER_PORTFOLIO_REMOVED',
      entityType: 'portfolio_item',
      entityId: itemId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return this.getOrCreateForUser(user.id);
  }

  async addCertification(user: SafeUserEntity, dto: CreateCertificationDto, meta: RequestMeta) {
    const profile = await this.getOrCreateEntity(user.id);
    this.assertSafeOptionalUrl(dto.credentialUrl, 'credentialUrl');

    if (dto.fileId) {
      await this.assertFileOwnership(dto.fileId, user.id);
    }

    await this.prisma.certification.create({
      data: {
        freelancerId: profile.id,
        name: dto.name,
        issuer: dto.issuer,
        issueYear: dto.issueYear,
        credentialUrl: dto.credentialUrl || null,
        fileId: dto.fileId || null,
        isVerified: false,
      },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'FREELANCER_CERTIFICATION_ADDED',
      entityType: 'freelancer_profile',
      entityId: profile.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
      metadata: { name: dto.name, issuer: dto.issuer },
    });

    return this.getOrCreateForUser(user.id);
  }

  async removeCertification(user: SafeUserEntity, certId: string, meta: RequestMeta) {
    const profile = await this.getOrCreateEntity(user.id);
    const existing = await this.prisma.certification.findUnique({ where: { id: certId } });
    if (!existing || existing.freelancerId !== profile.id) {
      throw new NotFoundException({
        code: 'CERTIFICATION_NOT_FOUND',
        message: 'Certification record not found for your profile.',
      });
    }

    await this.prisma.certification.delete({ where: { id: certId } });
    await this.audit.log({
      actorUserId: user.id,
      action: 'FREELANCER_CERTIFICATION_REMOVED',
      entityType: 'certification',
      entityId: certId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return this.getOrCreateForUser(user.id);
  }

  async submitForVerification(
    user: SafeUserEntity,
    dto: SubmitVerificationDto,
    meta: RequestMeta
  ) {
    const profile = await this.prisma.freelancerProfile.findUnique({
      where: { userId: user.id },
      include: { services: true, portfolioItems: true },
    });
    if (!profile) {
      throw new NotFoundException({
        code: 'FREELANCER_PROFILE_NOT_FOUND',
        message: 'Create your freelancer profile before submitting verification.',
      });
    }

    if (profile.verificationStatus === VerificationStatus.SUSPENDED) {
      throw new ForbiddenException({
        code: 'FREELANCER_SUSPENDED',
        message: 'Suspended profiles cannot be resubmitted directly. Please contact operations.',
      });
    }

    if (profile.verificationStatus === VerificationStatus.APPROVED) {
      throw new BadRequestException({
        code: 'ALREADY_APPROVED',
        message: 'Your freelancer profile is already approved.',
      });
    }

    if (dto.portfolioLink) {
      this.assertSafeOptionalUrl(dto.portfolioLink, 'portfolioLink');
    }
    if (dto.verificationDocFileId) {
      await this.assertFileOwnership(dto.verificationDocFileId, user.id);
    }

    const missing: string[] = [];
    if (!profile.headline.trim()) missing.push('Professional title');
    if (!profile.bio.trim()) missing.push('Short introduction / bio');
    if (!profile.location.trim()) missing.push('Location');
    if (profile.services.length === 0) missing.push('At least one service category');
    if (profile.portfolioItems.length === 0 && !dto.portfolioLink?.trim()) {
      missing.push('At least one portfolio sample or portfolio link');
    }

    if (missing.length > 0) {
      throw new BadRequestException({
        code: 'FREELANCER_VERIFICATION_INCOMPLETE',
        message: `Please complete required profile details before submitting: ${missing.join(', ')}.`,
        details: missing,
      });
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.freelancerProfile.update({
        where: { id: profile.id },
        data: {
          verificationStatus: VerificationStatus.SUBMITTED,
          identityDocType: dto.identityDocType,
          verificationDocFileId: dto.verificationDocFileId ?? profile.verificationDocFileId,
          verificationFeedback: null,
          isPublished: false,
          submittedAt: now,
        },
      });

      await tx.verificationReview.create({
        data: {
          freelancerId: profile.id,
          actorUserId: user.id,
          decision: VerificationDecision.SUBMITTED,
          reason: dto.notes || 'Submitted for verification review.',
          identityDocType: dto.identityDocType,
          portfolioUrlSnapshot: dto.portfolioLink || null,
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'FREELANCER_VERIFICATION_SUBMITTED',
          entityType: 'freelancer_profile',
          entityId: profile.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { identityDocType: dto.identityDocType },
        },
        tx
      );
    });

    await this.notifications.notifyAdmins({
      type: NotificationType.VERIFICATION,
      title: 'New freelancer verification submission',
      message: `${user.fullName} submitted profile verification for review.`,
      linkView: 'admin-verification',
      recordId: profile.id,
    });

    return this.getOrCreateForUser(user.id);
  }

  async searchApprovedMarketplace(query: MarketplaceQueryDto) {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException({
        code: 'INVALID_PRICE_RANGE',
        message: 'Minimum price cannot exceed maximum price.',
      });
    }

    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 50);

    const where: Prisma.FreelancerProfileWhereInput = {
      verificationStatus: VerificationStatus.APPROVED,
      isPublished: true,
      user: { status: UserStatus.ACTIVE },
    };

    if (query.category && query.category.toLowerCase() !== 'all') {
      where.services = {
        some: {
          category: {
            isActive: true,
            isRetired: false,
            OR: [{ id: query.category }, { code: query.category }, { slug: query.category }],
          },
        },
      };
    }

    if (query.location && query.location.toLowerCase() !== 'all') {
      where.location = { contains: query.location };
    }

    if (query.pricingModel) {
      where.pricingModel = toPricingModelEnum(query.pricingModel);
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.startingPrice = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }

    if (query.minExperience !== undefined) {
      where.experienceYears = { gte: query.minExperience };
    }

    if (query.hasCertifications === 'true') {
      where.certifications = { some: {} };
    }

    if (query.availability && query.availability.toLowerCase() !== 'all') {
      where.availability = toAvailabilityEnum(query.availability);
    }

    const orderBy: Prisma.FreelancerProfileOrderByWithRelationInput[] =
      query.sort === 'price_asc'
        ? [{ startingPrice: 'asc' }, { approvedAt: 'desc' }]
        : query.sort === 'price_desc'
          ? [{ startingPrice: 'desc' }, { approvedAt: 'desc' }]
          : query.sort === 'experience_desc'
            ? [{ experienceYears: 'desc' }, { approvedAt: 'desc' }]
            : [{ approvedAt: 'desc' }, { experienceYears: 'desc' }];

    const rows = await this.prisma.freelancerProfile.findMany({
      where,
      orderBy,
      include: FREELANCER_FULL_INCLUDE,
    });

    // Apply JSON array keyword/skill filters safely in-memory after SQL filtering
    const keyword = query.q?.trim().toLowerCase();
    const skillFilter = query.skill?.trim().toLowerCase();

    const filtered = rows.filter((row) => {
      const skillsList = normalizeJsonStringList(row.skills).map((s) => s.toLowerCase());
      if (skillFilter && !skillsList.some((s) => s.includes(skillFilter))) {
        return false;
      }
      if (keyword) {
        const haystack = [
          row.user.fullName,
          row.headline,
          row.bio,
          row.location,
          ...skillsList,
          ...row.services.map((s) => s.category.name),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(keyword)) {
          return false;
        }
      }
      return true;
    });

    const total = filtered.length;
    const startIdx = (page - 1) * limit;
    const paged = filtered.slice(startIdx, startIdx + limit);

    return {
      freelancers: paged.map((row) =>
        serializeFreelancerProfile(row as unknown as FullFreelancerRecord, { includePrivate: false })
      ),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getPublicApprovedFreelancer(freelancerId: string) {
    const profile = await this.prisma.freelancerProfile.findFirst({
      where: {
        id: freelancerId,
        verificationStatus: VerificationStatus.APPROVED,
        isPublished: true,
        user: { status: UserStatus.ACTIVE },
      },
      include: FREELANCER_FULL_INCLUDE,
    });

    if (!profile) {
      // Check if an unapproved profile exists ONLY to throw a safe generic non-public error without leaking private info
      const exists = await this.prisma.freelancerProfile.findUnique({
        where: { id: freelancerId },
        select: { verificationStatus: true },
      });
      if (exists) {
        throw new ForbiddenException({
          code: 'FREELANCER_NOT_APPROVED',
          message: `This professional profile is currently ${fromVerificationStatusEnum(exists.verificationStatus).toLowerCase()} and is not listed in the public marketplace.`,
        });
      }
      throw new NotFoundException({
        code: 'FREELANCER_NOT_FOUND',
        message: 'Approved freelancer profile was not found.',
      });
    }

    return {
      freelancer: serializeFreelancerProfile(profile as unknown as FullFreelancerRecord, {
        includePrivate: false,
      }),
    };
  }

  private async getOrCreateEntity(userId: string) {
    let existing = await this.prisma.freelancerProfile.findUnique({
      where: { userId },
    });
    if (!existing) {
      existing = await this.prisma.freelancerProfile.create({
        data: {
          userId,
          headline: '',
          bio: '',
          avatarUrl: '',
          experienceYears: 0,
          location: '',
          serviceArea: '',
          languages: [],
          skills: [],
        },
      });
    }
    return existing;
  }

  private assertSafeOptionalUrl(url: string | undefined, field: string): void {
    if (!url || !url.trim()) return;
    const lower = url.trim().toLowerCase();
    if (
      lower.startsWith('javascript:') ||
      lower.startsWith('data:') ||
      lower.startsWith('vbscript:')
    ) {
      throw new BadRequestException({
        code: 'INVALID_URL',
        message: `${field} contains a disallowed URL scheme.`,
      });
    }
  }

  private async assertFileOwnership(fileId: string, userId: string): Promise<void> {
    const file = await this.prisma.storedFile.findUnique({
      where: { id: fileId },
      select: { id: true, ownerUserId: true },
    });
    if (!file || file.ownerUserId !== userId) {
      throw new ForbiddenException({
        code: 'FILE_OWNERSHIP_DENIED',
        message: 'You can only attach files uploaded by your account.',
      });
    }
  }
}
