import { Controller, Get, Injectable, Module, NotFoundException, UseGuards } from '@nestjs/common';
import { PresenceLevel, UserRole } from '@prisma/client';
import { PLAN_CATALOG, toFrontendPlanId } from '../billing/billing.module';
import { CurrentUser, Roles, type SafeUserEntity } from '../common/decorators';
import { RolesGuard } from '../common/roles.guard';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdvisorService {
  constructor(private readonly prisma: PrismaService) {}

  getProviderStatus() {
    const hasGemini = Boolean((process.env.GEMINI_API_KEY || '').trim());
    const hasOpenAi = Boolean((process.env.OPENAI_API_KEY || '').trim());
    const providerConfigured = hasGemini || hasOpenAi;

    return {
      providerConfigured,
      providerName: hasGemini ? 'Gemini API' : hasOpenAi ? 'OpenAI API' : null,
      mode: providerConfigured ? 'LIVE_AI_PROVIDER' : 'DETERMINISTIC_CONTEXT_ENGINE',
      missingConfigurationNote: providerConfigured
        ? null
        : 'External LLM provider credentials (GEMINI_API_KEY or OPENAI_API_KEY) are not configured. Showing deterministic recommendations derived from your saved Business profile and official AIZDIGI service categories without simulating LLM chat.',
    };
  }

  async getBusinessContextGuidance(user: SafeUserEntity) {
    const business = await this.prisma.business.findUnique({
      where: { ownerUserId: user.id },
      include: {
        growthActions: { select: { recommendationKey: true, status: true } },
        subscription: true,
      },
    });
    if (!business) {
      throw new NotFoundException({
        code: 'BUSINESS_NOT_FOUND',
        message: 'Business profile not found.',
      });
    }

    const categories = await this.prisma.serviceCategory.findMany({
      where: { isActive: true, isRetired: false },
      orderBy: { sortOrder: 'asc' },
    });

    const catBySlug = new Map(categories.map((c) => [c.slug, c]));
    const acceptedKeys = new Set(
      business.growthActions.map((g) => g.recommendationKey).filter(Boolean)
    );

    const goals = Array.isArray(business.goals) ? (business.goals as string[]) : [];
    const challenges = Array.isArray(business.primaryChallenges)
      ? (business.primaryChallenges as string[])
      : [];

    const suggestions = [];

    // Deterministic recommendation 1: Website & conversion foundation
    const webCat = catBySlug.get('web-development') || categories[0];
    if (
      business.currentPresence === PresenceLevel.NONE ||
      business.currentPresence === PresenceLevel.BASIC ||
      !business.websiteUrl
    ) {
      const key = 'ctx_web_foundation';
      suggestions.push({
        id: key,
        title: `Strengthen ${business.name || 'your business'} online storefront and conversion pages`,
        reason: `Your saved digital presence is "${business.currentPresence}"${business.websiteUrl ? ` (${business.websiteUrl})` : ''}. A clear storefront improves lead/checkout conversion before scaling ad spend.`,
        priority: 'High' as const,
        serviceCategoryId: webCat?.code || webCat?.id,
        serviceCategoryName: webCat?.name || 'Website Design & Development',
        dependencies: ['Complete Business profile & goals'],
        risks: ['Running paid acquisition before fixing landing experience wastes ad budget.'],
        nextStep: 'Add to your Growth Plan and browse verified web specialists.',
        status: acceptedKeys.has(key) ? ('Accepted' as const) : ('New' as const),
        confidence: 'Higher confidence' as const,
        factsUsed: [
          `Presence level: ${business.currentPresence}`,
          `Stage: ${business.stage}`,
          `Monthly budget: ${business.monthlyBudget || 'Not specified'}`,
        ],
      });
    }

    // Deterministic recommendation 2: Branding / Creative or Social Marketing based on saved goals/challenges
    const brandCat =
      catBySlug.get('graphic-design') ||
      catBySlug.get('branding') ||
      categories[1] ||
      categories[0];
    const socialCat =
      catBySlug.get('social-media-marketing') ||
      catBySlug.get('seo-content') ||
      categories[2] ||
      categories[0];

    const key2 = 'ctx_brand_positioning';
    suggestions.push({
      id: key2,
      title: `Align brand assets for "${goals[0] || challenges[0] || 'customer trust'}"`,
      reason: `Derived from your saved primary challenge ("${challenges[0] || 'Scaling customer acquisition'}") and industry (${business.industry || 'General'}). Consistent visual positioning increases visitor trust.`,
      priority: 'Medium' as const,
      serviceCategoryId: brandCat?.code || brandCat?.id,
      serviceCategoryName: brandCat?.name || 'Brand & Design',
      dependencies: [],
      risks: ['Generic creative messaging lowers ad click-through and repeat retention.'],
      nextStep: 'Save to your Growth Plan or compare verified specialists.',
      status: acceptedKeys.has(key2) ? ('Accepted' as const) : ('New' as const),
      confidence: 'Standard confidence' as const,
      factsUsed: [
        `Primary goal: ${goals[0] || 'Growth'}`,
        `Challenge: ${challenges[0] || 'Customer acquisition'}`,
      ],
    });

    const key3 = 'ctx_audience_acquisition';
    suggestions.push({
      id: key3,
      title: `Launch targeted channel outreach toward ${business.targetAudience || 'core buyers'}`,
      reason: `Mapped directly from your target audience ("${business.targetAudience || 'Target market'}") and budget tier (${business.monthlyBudget || 'Flexible'}).`,
      priority: 'Medium' as const,
      serviceCategoryId: socialCat?.code || socialCat?.id,
      serviceCategoryName: socialCat?.name || 'Digital Marketing',
      dependencies: ['Storefront & brand messaging ready'],
      risks: ['Unfocused targeting dilutes return on marketing spend.'],
      nextStep: 'Track in Growth Plan and request proposals from verified marketers.',
      status: acceptedKeys.has(key3) ? ('Accepted' as const) : ('New' as const),
      confidence: 'Standard confidence' as const,
      factsUsed: [
        `Target audience: ${business.targetAudience || 'Not set'}`,
        `Location: ${business.location || 'India'}`,
      ],
    });

    const planId = business.subscription ? toFrontendPlanId(business.subscription.planId) : 'free';
    const planEntry = PLAN_CATALOG[planId];

    return {
      ...this.getProviderStatus(),
      planId,
      aiUsageCount: business.subscription?.aiUsageCount ?? 0,
      aiUsageLimit: planEntry.aiUsageLimit,
      recommendations: suggestions,
    };
  }
}

@Controller('advisor')
@UseGuards(SessionAuthGuard, RolesGuard)
export class AdvisorController {
  constructor(private readonly advisorService: AdvisorService) {}

  @Get('status')
  @Roles(UserRole.BUSINESS, UserRole.ADMIN)
  getStatus() {
    return this.advisorService.getProviderStatus();
  }

  @Get('guidance')
  @Roles(UserRole.BUSINESS)
  async getBusinessGuidance(@CurrentUser() user: SafeUserEntity) {
    return this.advisorService.getBusinessContextGuidance(user);
  }
}

@Module({
  controllers: [AdvisorController],
  providers: [AdvisorService],
  exports: [AdvisorService],
})
export class AdvisorModule {}
