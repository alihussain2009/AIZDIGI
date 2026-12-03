import {
  AvailabilityStatus,
  PricingModel,
  VerificationStatus,
  type Certification,
  type FreelancerProfile,
  type FreelancerService,
  type PortfolioItem,
  type ServiceCategory,
  type StoredFile,
  type User,
  type VerificationReview,
} from '@prisma/client';

export type FullFreelancerRecord = FreelancerProfile & {
  user: Pick<User, 'id' | 'fullName' | 'email' | 'status'>;
  services: Array<FreelancerService & { category: ServiceCategory }>;
  portfolioItems: Array<PortfolioItem & { category: ServiceCategory | null; file: StoredFile | null }>;
  certifications: Array<Certification & { file: StoredFile | null }>;
  verificationReviews?: Array<
    VerificationReview & { actorUser?: Pick<User, 'id' | 'fullName' | 'role'> }
  >;
  verificationDocFile?: StoredFile | null;
};

export function toPricingModelEnum(value?: string): PricingModel {
  switch ((value || '').trim().toUpperCase()) {
    case 'HOURLY':
      return PricingModel.HOURLY;
    case 'DAILY':
      return PricingModel.DAILY;
    case 'MILESTONE':
      return PricingModel.MILESTONE;
    case 'CAMPAIGN':
      return PricingModel.CAMPAIGN;
    case 'CUSTOM':
      return PricingModel.CUSTOM;
    case 'PROJECT':
    default:
      return PricingModel.PROJECT;
  }
}

export function fromPricingModelEnum(
  value: PricingModel
): 'Hourly' | 'Daily' | 'Project' | 'Milestone' | 'Campaign' | 'Custom' {
  switch (value) {
    case PricingModel.HOURLY:
      return 'Hourly';
    case PricingModel.DAILY:
      return 'Daily';
    case PricingModel.MILESTONE:
      return 'Milestone';
    case PricingModel.CAMPAIGN:
      return 'Campaign';
    case PricingModel.CUSTOM:
      return 'Custom';
    case PricingModel.PROJECT:
    default:
      return 'Project';
  }
}

export function toAvailabilityEnum(value?: string): AvailabilityStatus {
  const normalized = (value || '').trim().toUpperCase();
  if (normalized === 'AVAILABLE_IN_1_WEEK' || normalized === 'AVAILABLE IN 1 WEEK') {
    return AvailabilityStatus.AVAILABLE_IN_1_WEEK;
  }
  if (normalized === 'LIMITED_AVAILABILITY' || normalized === 'LIMITED AVAILABILITY') {
    return AvailabilityStatus.LIMITED_AVAILABILITY;
  }
  if (normalized === 'UNAVAILABLE') {
    return AvailabilityStatus.UNAVAILABLE;
  }
  return AvailabilityStatus.AVAILABLE_NOW;
}

export function fromAvailabilityEnum(
  value: AvailabilityStatus
): 'Available now' | 'Available in 1 week' | 'Limited availability' | 'Unavailable' {
  switch (value) {
    case AvailabilityStatus.AVAILABLE_IN_1_WEEK:
      return 'Available in 1 week';
    case AvailabilityStatus.LIMITED_AVAILABILITY:
      return 'Limited availability';
    case AvailabilityStatus.UNAVAILABLE:
      return 'Unavailable';
    case AvailabilityStatus.AVAILABLE_NOW:
    default:
      return 'Available now';
  }
}

export function fromVerificationStatusEnum(
  value: VerificationStatus
): 'Approved' | 'Under review' | 'Pending' | 'Changes requested' | 'Rejected' | 'Suspended' {
  switch (value) {
    case VerificationStatus.APPROVED:
      return 'Approved';
    case VerificationStatus.SUBMITTED:
    case VerificationStatus.UNDER_REVIEW:
      return 'Under review';
    case VerificationStatus.CHANGES_REQUESTED:
      return 'Changes requested';
    case VerificationStatus.REJECTED:
      return 'Rejected';
    case VerificationStatus.SUSPENDED:
      return 'Suspended';
    case VerificationStatus.DRAFT:
    default:
      return 'Pending';
  }
}

export function normalizeJsonStringList(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter(Boolean);
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80';
const DEFAULT_PORTFOLIO_IMAGE =
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80';

export function serializeFreelancerProfile(
  record: FullFreelancerRecord,
  options: { includePrivate?: boolean } = {}
) {
  const isApproved = record.verificationStatus === VerificationStatus.APPROVED;

  return {
    id: record.id,
    userId: record.userId,
    name: record.user.fullName,
    ...(options.includePrivate ? { email: record.user.email } : {}),
    headline: record.headline || 'Service Specialist',
    avatar: record.avatarUrl || DEFAULT_AVATAR,
    categories: record.services.map((s) => s.category.name),
    serviceDetails: record.services.map((s) => ({
      id: s.id,
      categoryId: s.categoryId,
      categoryCode: s.category.code,
      categorySlug: s.category.slug,
      categoryName: s.category.name,
      customTitle: s.customTitle || undefined,
      pricingModel: fromPricingModelEnum(s.pricingModel),
      rateAmount: s.rateAmount,
      isPrimary: s.isPrimary,
    })),
    skills: normalizeJsonStringList(record.skills),
    languages: normalizeJsonStringList(record.languages),
    experienceYears: record.experienceYears,
    location: record.location,
    serviceArea: record.serviceArea,
    availability: fromAvailabilityEnum(record.availability),
    availabilityCode: record.availability,
    pricingModel: fromPricingModelEnum(record.pricingModel),
    pricingModelCode: record.pricingModel,
    startingPrice: record.startingPrice,
    verificationStatus: fromVerificationStatusEnum(record.verificationStatus),
    rawVerificationStatus: record.verificationStatus,
    verificationFeedback: record.verificationFeedback || undefined,
    isPublished: record.isPublished,
    verifiedBadges: {
      // Never report badges as checked unless verification actually approved that check
      identity: isApproved && record.identityVerified,
      workSamples: isApproved && record.workSamplesVerified,
      certifications: isApproved && record.certificationsVerified,
    },
    ...(options.includePrivate
      ? {
          identityDocType: record.identityDocType || undefined,
          verificationDocFile: record.verificationDocFile
            ? {
                id: record.verificationDocFile.id,
                originalName: record.verificationDocFile.originalName,
                mimeType: record.verificationDocFile.mimeType,
                sizeBytes: record.verificationDocFile.sizeBytes,
                downloadUrl: `/api/v1/files/${record.verificationDocFile.id}/download`,
              }
            : undefined,
        }
      : {}),
    certifications: record.certifications.map((c) => ({
      id: c.id,
      name: c.name,
      issuer: c.issuer,
      year: c.issueYear,
      credentialUrl: c.credentialUrl || undefined,
      fileId: c.fileId || undefined,
      downloadUrl: c.fileId ? `/api/v1/files/${c.fileId}/download` : undefined,
      verified: isApproved && c.isVerified,
    })),
    portfolio: record.portfolioItems.map((p) => {
      const downloadUrl = p.fileId ? `/api/v1/files/${p.fileId}/download` : undefined;
      const isImageFile = Boolean(p.file?.mimeType?.startsWith('image/'));
      return {
        id: p.id,
        title: p.title,
        description: p.description || undefined,
        externalUrl: p.externalUrl || undefined,
        image:
          p.imageUrl || (isImageFile && downloadUrl ? downloadUrl : DEFAULT_PORTFOLIO_IMAGE),
        fileId: p.fileId || undefined,
        downloadUrl,
        category: p.category?.name || 'General',
        categoryId: p.categoryId || undefined,
      };
    }),
    ...(record.verificationReviews
      ? {
          verificationHistory: record.verificationReviews.map((r) => ({
            id: r.id,
            decision: r.decision,
            reason: r.reason || undefined,
            actorName: r.actorUser?.fullName || 'Platform Review',
            actorRole: r.actorUser?.role || undefined,
            createdAt: r.createdAt.toISOString(),
          })),
        }
      : {}),
    // Genuine completed engagement reviews only (not fabricated until review table exists)
    rating: 0,
    reviewCount: 0,
    bio: record.bio,
    submittedAt: record.submittedAt ? record.submittedAt.toISOString() : null,
    approvedAt: record.approvedAt ? record.approvedAt.toISOString() : null,
    updatedAt: record.updatedAt.toISOString(),
  };
}
