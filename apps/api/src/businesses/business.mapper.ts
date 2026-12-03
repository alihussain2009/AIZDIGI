import { BusinessStage, PresenceLevel, type Business } from '@prisma/client';

export type FrontendBusinessStage = 'Idea' | 'Early Stage' | 'Growing' | 'Established';
export type FrontendPresenceLevel = 'None' | 'Basic' | 'Established';

export interface SerializedBusinessProfile {
  id: string;
  ownerUserId: string;
  name: string;
  industry: string;
  type: string;
  stage: FrontendBusinessStage;
  location: string;
  targetAudience: string;
  goals: string[];
  monthlyBudget: string;
  currentPresence: FrontendPresenceLevel;
  websiteUrl: string;
  socialMediaStatus: string;
  marketingActivities: string[];
  teamSize: string;
  primaryChallenges: string[];
  completeness: number;
  onboardingStep: number;
  onboardingCompleted: boolean;
  onboardingCompletedAt: string | null;
  updatedAt: string;
}

export function toPrismaStage(stage?: string): BusinessStage {
  switch (stage) {
    case 'Idea':
    case 'IDEA':
      return BusinessStage.IDEA;
    case 'Growing':
    case 'GROWING':
      return BusinessStage.GROWING;
    case 'Established':
    case 'ESTABLISHED':
      return BusinessStage.ESTABLISHED;
    case 'Early Stage':
    case 'EARLY_STAGE':
    default:
      return BusinessStage.EARLY_STAGE;
  }
}

export function fromPrismaStage(stage: BusinessStage): FrontendBusinessStage {
  switch (stage) {
    case BusinessStage.IDEA:
      return 'Idea';
    case BusinessStage.GROWING:
      return 'Growing';
    case BusinessStage.ESTABLISHED:
      return 'Established';
    case BusinessStage.EARLY_STAGE:
    default:
      return 'Early Stage';
  }
}

export function toPrismaPresence(presence?: string): PresenceLevel {
  switch (presence) {
    case 'Basic':
    case 'BASIC':
      return PresenceLevel.BASIC;
    case 'Established':
    case 'ESTABLISHED':
      return PresenceLevel.ESTABLISHED;
    case 'None':
    case 'NONE':
    default:
      return PresenceLevel.NONE;
  }
}

export function fromPrismaPresence(presence: PresenceLevel): FrontendPresenceLevel {
  switch (presence) {
    case PresenceLevel.BASIC:
      return 'Basic';
    case PresenceLevel.ESTABLISHED:
      return 'Established';
    case PresenceLevel.NONE:
    default:
      return 'None';
  }
}

export function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function calculateBusinessCompleteness(data: {
  name: string;
  industry: string;
  businessType: string;
  location: string;
  targetAudience: string;
  goals: string[];
  monthlyBudget: string;
  websiteUrl: string;
  socialMediaStatus: string;
  marketingActivities: string[];
  teamSize: string;
  primaryChallenges: string[];
  onboardingCompleted: boolean;
}): number {
  const checks = [
    data.name.trim().length >= 2,
    data.industry.trim().length > 0,
    data.businessType.trim().length > 0 || data.location.trim().length > 0,
    data.targetAudience.trim().length > 0,
    data.goals.length > 0,
    data.monthlyBudget.trim().length > 0,
    data.websiteUrl.trim().length > 0 || data.socialMediaStatus.trim().length > 0,
    data.marketingActivities.length > 0 || data.teamSize.trim().length > 0,
    data.primaryChallenges.length > 0,
  ];
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  if (data.onboardingCompleted) {
    return Math.max(score, 85);
  }
  return score;
}

export function serializeBusiness(business: Business): SerializedBusinessProfile {
  return {
    id: business.id,
    ownerUserId: business.ownerUserId,
    name: business.name,
    industry: business.industry,
    type: business.businessType,
    stage: fromPrismaStage(business.stage),
    location: business.location,
    targetAudience: business.targetAudience,
    goals: normalizeStringArray(business.goals),
    monthlyBudget: business.monthlyBudget,
    currentPresence: fromPrismaPresence(business.currentPresence),
    websiteUrl: business.websiteUrl,
    socialMediaStatus: business.socialMediaStatus,
    marketingActivities: normalizeStringArray(business.marketingActivities),
    teamSize: business.teamSize,
    primaryChallenges: normalizeStringArray(business.primaryChallenges),
    completeness: business.completeness,
    onboardingStep: business.onboardingStep,
    onboardingCompleted: business.onboardingCompleted,
    onboardingCompletedAt: business.onboardingCompletedAt
      ? business.onboardingCompletedAt.toISOString()
      : null,
    updatedAt: business.updatedAt.toISOString(),
  };
}
