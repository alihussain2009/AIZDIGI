import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  BillingPaymentMode,
  NotificationType,
  PlanTier,
  SubscriptionStatus,
  UserRole,
} from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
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

export const PLAN_CATALOG = {
  free: {
    planId: 'free' as const,
    tier: PlanTier.FREE,
    name: 'Free Plan',
    priceINR: 0,
    aiUsageLimit: 10,
    features: [
      '10 AI Advisor guidance checks per month',
      'Full Business onboarding & Growth Plan persistence',
      'Browse all verified marketplace professionals',
      'Hiring requests, milestones & project messaging',
    ],
  },
  growth: {
    planId: 'growth' as const,
    tier: PlanTier.GROWTH,
    name: 'Growth Pro',
    priceINR: 1499,
    aiUsageLimit: 100,
    features: [
      'Expanded 100 monthly Advisor allowance',
      'Persistent Workspace Analytics & KPI tracking',
      'Priority support requests & team tracking',
      'Provisional tier configuration (online gateway deferred)',
    ],
  },
  enterprise: {
    planId: 'enterprise' as const,
    tier: PlanTier.ENTERPRISE,
    name: 'Master Plan (Managed)',
    priceINR: 0,
    aiUsageLimit: 500,
    features: [
      'Dedicated AIZDIGI Growth Expert coordination',
      'Managed multi-project scoping & meeting notes',
      'Direct Expert workspace messaging & reporting',
      'Custom scope finalized after Admin consultation',
    ],
  },
};

export function toFrontendPlanId(tier: PlanTier): 'free' | 'growth' | 'enterprise' {
  if (tier === PlanTier.GROWTH) return 'growth';
  if (tier === PlanTier.ENTERPRISE) return 'enterprise';
  return 'free';
}

export function toPrismaPlanTier(planId: string): PlanTier {
  const normalized = planId.trim().toLowerCase();
  if (normalized === 'growth') return PlanTier.GROWTH;
  if (normalized === 'enterprise') return PlanTier.ENTERPRISE;
  if (normalized === 'free') return PlanTier.FREE;
  throw new BadRequestException({
    code: 'INVALID_PLAN_ID',
    message: 'Supported plans are free, growth, or enterprise.',
  });
}

export function currentMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export class SelectPlanDto {
  @Trim()
  @IsIn(['free', 'growth', 'enterprise'])
  planId!: 'free' | 'growth' | 'enterprise';
}

export class AdminRecordBillingDto {
  @IsUUID()
  businessId!: string;

  @Trim()
  @IsIn(['free', 'growth', 'enterprise'])
  planId!: 'free' | 'growth' | 'enterprise';

  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  description!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000000)
  amountInr!: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  referenceCode?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService
  ) {}

  async getOrCreateSubscriptionForBusiness(businessId: string) {
    const month = currentMonthKey();
    let sub = await this.prisma.businessSubscription.findUnique({
      where: { businessId },
    });

    if (!sub) {
      sub = await this.prisma.businessSubscription.create({
        data: {
          businessId,
          planId: PlanTier.FREE,
          status: SubscriptionStatus.ACTIVE,
          aiUsageCount: 0,
          aiUsageMonth: month,
        },
      });
    } else if (sub.aiUsageMonth !== month) {
      sub = await this.prisma.businessSubscription.update({
        where: { id: sub.id },
        data: { aiUsageCount: 0, aiUsageMonth: month },
      });
    }

    return sub;
  }

  async getMyBillingSummary(user: SafeUserEntity) {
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

    const sub = await this.getOrCreateSubscriptionForBusiness(business.id);
    const planId = toFrontendPlanId(sub.planId);
    const catalogEntry = PLAN_CATALOG[planId];

    const records = await this.prisma.billingRecord.findMany({
      where: { businessId: business.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return {
      subscription: {
        id: sub.id,
        planId,
        planName: catalogEntry.name,
        status: sub.status === SubscriptionStatus.ACTIVE ? 'Active' : 'Provisional (Unbilled)',
        aiUsageCount: sub.aiUsageCount,
        aiUsageLimit: catalogEntry.aiUsageLimit,
        aiUsageMonth: sub.aiUsageMonth,
        paymentGatewayConfigured: false,
      },
      records: records.map((r) => ({
        id: r.id,
        planId: toFrontendPlanId(r.planId),
        description: r.description,
        amountInr: r.amountInr,
        paymentMode: r.paymentMode,
        statusLabel: r.statusLabel,
        referenceCode: r.referenceCode || undefined,
        notes: r.notes || undefined,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async selectMyPlan(user: SafeUserEntity, dto: SelectPlanDto, meta: RequestMeta) {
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

    const tier = toPrismaPlanTier(dto.planId);
    const catalogEntry = PLAN_CATALOG[dto.planId];
    const month = currentMonthKey();
    const isFree = tier === PlanTier.FREE;

    await this.prisma.$transaction(async (tx) => {
      await tx.businessSubscription.upsert({
        where: { businessId: business.id },
        create: {
          businessId: business.id,
          planId: tier,
          status: isFree ? SubscriptionStatus.ACTIVE : SubscriptionStatus.PROVISIONAL,
          aiUsageCount: 0,
          aiUsageMonth: month,
        },
        update: {
          planId: tier,
          status: isFree ? SubscriptionStatus.ACTIVE : SubscriptionStatus.PROVISIONAL,
        },
      });

      await tx.billingRecord.create({
        data: {
          businessId: business.id,
          planId: tier,
          description: isFree
            ? 'Switched to Free Plan'
            : `${catalogEntry.name} selected (Provisional — online payment gateway deferred)`,
          amountInr: isFree ? 0 : catalogEntry.priceINR,
          paymentMode: isFree ? BillingPaymentMode.FREE_TIER : BillingPaymentMode.PROVISIONAL_UNBILLED,
          statusLabel: isFree ? 'Active' : 'Provisional (Unbilled)',
          recordedByUserId: user.id,
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'BUSINESS_PLAN_UPDATED',
          entityType: 'business_subscription',
          entityId: business.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { planId: dto.planId, provisional: !isFree },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: user.id,
      type: NotificationType.SYSTEM,
      title: 'Workspace plan updated',
      message: isFree
        ? 'Your account is active on the Free Plan.'
        : `${catalogEntry.name} tier saved. Live gateway billing remains disabled in MVP.`,
      linkView: 'plans',
      recordId: business.id,
    });

    return this.getMyBillingSummary(user);
  }

  async getAdminBillingOverview() {
    const [subscriptions, records, businesses] = await Promise.all([
      this.prisma.businessSubscription.findMany({
        include: {
          business: {
            include: { owner: { select: { id: true, fullName: true, email: true } } },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.billingRecord.findMany({
        include: {
          business: { select: { id: true, name: true } },
          recordedByUser: { select: { id: true, fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.business.findMany({
        include: { owner: { select: { id: true, fullName: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      gatewayConfigured: false,
      plans: Object.values(PLAN_CATALOG),
      businesses: businesses.map((b) => ({
        id: b.id,
        name: b.name || `${b.owner.fullName}'s Business`,
        ownerName: b.owner.fullName,
        ownerEmail: b.owner.email,
      })),
      subscriptions: subscriptions.map((s) => ({
        id: s.id,
        businessId: s.businessId,
        businessName: s.business.name || `${s.business.owner.fullName}'s Business`,
        ownerEmail: s.business.owner.email,
        planId: toFrontendPlanId(s.planId),
        status: s.status,
        aiUsageCount: s.aiUsageCount,
        aiUsageLimit: PLAN_CATALOG[toFrontendPlanId(s.planId)].aiUsageLimit,
        aiUsageMonth: s.aiUsageMonth,
        updatedAt: s.updatedAt.toISOString(),
      })),
      records: records.map((r) => ({
        id: r.id,
        businessId: r.businessId,
        businessName: r.business.name || 'Business Workspace',
        planId: toFrontendPlanId(r.planId),
        description: r.description,
        amountInr: r.amountInr,
        paymentMode: r.paymentMode,
        statusLabel: r.statusLabel,
        referenceCode: r.referenceCode || undefined,
        notes: r.notes || undefined,
        recordedByName: r.recordedByUser?.fullName || 'System',
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async adminCreateManualBillingRecord(
    admin: SafeUserEntity,
    dto: AdminRecordBillingDto,
    meta: RequestMeta
  ) {
    const business = await this.prisma.business.findUnique({
      where: { id: dto.businessId },
      include: { owner: { select: { id: true, fullName: true } } },
    });
    if (!business) {
      throw new NotFoundException({
        code: 'BUSINESS_NOT_FOUND',
        message: 'Target business workspace was not found.',
      });
    }

    const tier = toPrismaPlanTier(dto.planId);
    const month = currentMonthKey();

    await this.prisma.$transaction(async (tx) => {
      await tx.businessSubscription.upsert({
        where: { businessId: business.id },
        create: {
          businessId: business.id,
          planId: tier,
          status: SubscriptionStatus.ACTIVE,
          aiUsageCount: 0,
          aiUsageMonth: month,
        },
        update: {
          planId: tier,
          status: SubscriptionStatus.ACTIVE,
        },
      });

      const created = await tx.billingRecord.create({
        data: {
          businessId: business.id,
          planId: tier,
          description: dto.description,
          amountInr: dto.amountInr,
          paymentMode: BillingPaymentMode.MANUAL_RECORD,
          statusLabel: 'Manual Record (Offline / Verified)',
          referenceCode: dto.referenceCode || null,
          notes: dto.notes || null,
          recordedByUserId: admin.id,
        },
      });

      await this.audit.log(
        {
          actorUserId: admin.id,
          action: 'ADMIN_BILLING_RECORD_CREATED',
          entityType: 'billing_record',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: {
            businessId: business.id,
            planId: dto.planId,
            amountInr: dto.amountInr,
            paymentMode: 'MANUAL_RECORD',
          },
        },
        tx
      );
    });

    await this.notifications.notifyUser({
      userId: business.ownerUserId,
      type: NotificationType.SYSTEM,
      title: 'Billing ledger entry recorded',
      message: `${dto.description} (${dto.amountInr > 0 ? `₹${dto.amountInr}` : 'Recorded'}) added by platform operations.`,
      linkView: 'billing',
      recordId: business.id,
    });

    return this.getAdminBillingOverview();
  }
}

@Controller('billing')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.BUSINESS)
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('me')
  async getMyBilling(@CurrentUser() user: SafeUserEntity) {
    return this.billingService.getMyBillingSummary(user);
  }

  @Post('me/plan')
  async selectPlan(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: SelectPlanDto,
    @Req() req: RequestWithAuth
  ) {
    return this.billingService.selectMyPlan(user, dto, {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    });
  }
}

@Controller('admin/billing')
@UseGuards(SessionAuthGuard, RolesGuard, CsrfGuard)
@Roles(UserRole.ADMIN)
export class AdminBillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  async getOverview() {
    return this.billingService.getAdminBillingOverview();
  }

  @Post('records')
  async createManualRecord(
    @CurrentUser() admin: SafeUserEntity,
    @Body() dto: AdminRecordBillingDto,
    @Req() req: RequestWithAuth
  ) {
    return this.billingService.adminCreateManualBillingRecord(admin, dto, {
      ipAddress: req.ip || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    });
  }
}

@Module({
  controllers: [BillingController, AdminBillingController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}
