import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  BusinessStage,
  PresenceLevel,
  ProjectStatus,
  TokenType,
  UserRole,
  UserStatus,
} from '@prisma/client';
import argon2 from 'argon2';
import { AuditService } from '../audit/audit.module';
import {
  generateNumericCode,
  generateOpaqueToken,
  normalizeEmail,
  sha256Hex,
  timingSafeEqualStr,
} from '../common/crypto.util';
import type { SafeUserEntity } from '../common/decorators';
import { loadAppConfig } from '../config/env.config';
import { MailService } from '../mail/mail.module';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AcceptInviteDto,
  ForgotPasswordDto,
  LoginDto,
  NotificationPrefsDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateAccountDto,
} from './dto/auth.dto';

export interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export interface AuthSessionResult {
  user: ReturnType<typeof serializeUser>;
  rawSessionToken: string;
  csrfSecret: string;
  expiresAt: Date;
}

const RESET_TOKEN_TTL_MINUTES = 30;
const MAX_CODE_ATTEMPTS = 5;
const DUMMY_ARGON2_HASH =
  '$argon2id$v=19$m=65536,t=3,p=1$aaaaaaaaaaaaaaaaaaaaaa$bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

export function serializeRoleToFrontend(
  role: UserRole
): 'business' | 'freelancer' | 'admin' | 'expert' {
  switch (role) {
    case UserRole.FREELANCER:
      return 'freelancer';
    case UserRole.ADMIN:
      return 'admin';
    case UserRole.EXPERT:
      return 'expert';
    case UserRole.BUSINESS:
    default:
      return 'business';
  }
}

export function serializeUser(user: SafeUserEntity, businessName?: string) {
  const role = serializeRoleToFrontend(user.role);
  const title =
    role === 'freelancer'
      ? 'Verified Freelancer'
      : role === 'admin'
        ? 'Operations Admin'
        : role === 'expert'
          ? 'Growth Expert'
          : 'Business Owner';

  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role,
    title,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    ...(businessName !== undefined ? { businessName } : {}),
  };
}

@Injectable()
export class AuthService {
  private readonly config = loadAppConfig();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly mail: MailService
  ) {}

  async register(dto: RegisterDto, meta: RequestMeta): Promise<AuthSessionResult> {
    const email = normalizeEmail(dto.email);
    const fullName = dto.fullName.trim();
    const role = this.parsePublicRegistrationRole(dto.role);

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'An account with this email address already exists.',
      });
    }

    const passwordHash = await this.hashPassword(dto.password);
    const rawSessionToken = generateOpaqueToken(32);
    const csrfSecret = generateOpaqueToken(24);
    const expiresAt = new Date(Date.now() + this.config.sessionTtlHours * 60 * 60 * 1000);
    const now = new Date();

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          fullName,
          passwordHash,
          role,
          status: UserStatus.ACTIVE,
          emailVerifiedAt: null,
          lastLoginAt: now,
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
        },
      });

      if (role === UserRole.BUSINESS) {
        await tx.business.create({
          data: {
            ownerUserId: created.id,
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
      } else if (role === UserRole.FREELANCER) {
        await tx.freelancerProfile.create({
          data: {
            userId: created.id,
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

      await tx.session.create({
        data: {
          userId: created.id,
          tokenHash: sha256Hex(rawSessionToken),
          csrfSecret,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ? meta.userAgent.slice(0, 512) : null,
          expiresAt,
        },
      });

      await this.audit.log(
        {
          actorUserId: created.id,
          action: 'AUTH_REGISTERED',
          entityType: 'user',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { role: created.role },
        },
        tx
      );

      return created;
    });

    return {
      user: serializeUser(user),
      rawSessionToken,
      csrfSecret,
      expiresAt,
    };
  }

  async login(dto: LoginDto, meta: RequestMeta): Promise<AuthSessionResult> {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        business: {
          select: { name: true },
        },
      },
    });

    if (!user || !user.passwordHash) {
      // Constant-time mitigation against user enumeration
      await argon2.verify(DUMMY_ARGON2_HASH, dto.password).catch(() => false);
      await this.audit.log({
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'user',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        metadata: { email, reason: 'not_found' },
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    const passwordValid = await argon2.verify(user.passwordHash, dto.password).catch(() => false);
    if (!passwordValid) {
      await this.audit.log({
        actorUserId: user.id,
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'user',
        entityId: user.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
        metadata: { reason: 'bad_password' },
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    if (user.status === UserStatus.SUSPENDED) {
      await this.audit.log({
        actorUserId: user.id,
        action: 'AUTH_LOGIN_BLOCKED_SUSPENDED',
        entityType: 'user',
        entityId: user.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
      });
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'This account has been suspended. Please contact AIZDIGI support.',
      });
    }

    const rawSessionToken = generateOpaqueToken(32);
    const csrfSecret = generateOpaqueToken(24);
    const expiresAt = new Date(Date.now() + this.config.sessionTtlHours * 60 * 60 * 1000);
    const now = new Date();

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      await tx.session.create({
        data: {
          userId: user.id,
          tokenHash: sha256Hex(rawSessionToken),
          csrfSecret,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ? meta.userAgent.slice(0, 512) : null,
          expiresAt,
        },
      });

      const savedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          lastLoginAt: now,
          // Pre-existing accounts waiting only on email verification become ACTIVE on login
          // while preserving honest emailVerifiedAt (still null unless independently verified).
          ...(user.status === UserStatus.UNVERIFIED ? { status: UserStatus.ACTIVE } : {}),
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
        },
      });

      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'AUTH_LOGIN_SUCCESS',
          entityType: 'user',
          entityId: user.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );

      return savedUser;
    });

    return {
      user: serializeUser(updatedUser, user.business?.name || undefined),
      rawSessionToken,
      csrfSecret,
      expiresAt,
    };
  }

  async logout(sessionId: string, actorUserId: string, meta: RequestMeta): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.session.updateMany({
        where: { id: sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      await this.audit.log(
        {
          actorUserId,
          action: 'AUTH_LOGOUT',
          entityType: 'session',
          entityId: sessionId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );
    });
  }

  async forgotPassword(dto: ForgotPasswordDto, meta: RequestMeta) {
    this.mail.ensureConfigured?.();

    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (user && user.status !== UserStatus.SUSPENDED) {
      const rawToken = generateOpaqueToken(32);
      const resetCode = generateNumericCode(6);
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);
      const now = new Date();

      const createdToken = await this.prisma.$transaction(async (tx) => {
        await tx.authToken.updateMany({
          where: {
            userId: user.id,
            type: TokenType.PASSWORD_RESET,
            usedAt: null,
          },
          data: { usedAt: now },
        });

        const created = await tx.authToken.create({
          data: {
            userId: user.id,
            email: user.email,
            type: TokenType.PASSWORD_RESET,
            tokenHash: sha256Hex(rawToken),
            shortCodeHash: sha256Hex(resetCode),
            expiresAt,
          },
        });

        await this.audit.log(
          {
            actorUserId: user.id,
            action: 'AUTH_PASSWORD_RESET_REQUESTED',
            entityType: 'user',
            entityId: user.id,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            requestId: meta.requestId,
          },
          tx
        );

        return created;
      });

      const resetUrl = `${this.config.publicAppUrl.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(rawToken)}`;
      try {
        await this.mail.sendPasswordResetEmail({
          to: user.email,
          fullName: user.fullName,
          resetUrl,
          code: resetCode,
          expiresMinutes: RESET_TOKEN_TTL_MINUTES,
        });
      } catch (error) {
        if (createdToken?.id) {
          await this.prisma.authToken
            .updateMany({
              where: { id: createdToken.id, usedAt: null },
              data: { usedAt: new Date() },
            })
            .catch(() => undefined);
        }

        await this.audit
          .log({
            actorUserId: user.id,
            action: 'AUTH_PASSWORD_RESET_EMAIL_FAILED',
            entityType: 'user',
            entityId: user.id,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            requestId: meta.requestId,
          })
          .catch(() => undefined);

        throw error;
      }
    }

    return {
      message:
        'If an account exists for that email address, password reset instructions have been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto, meta: RequestMeta) {
    const tokenInput = dto.token?.trim();
    const codeInput = dto.code?.trim();
    const emailInput = dto.email ? normalizeEmail(dto.email) : undefined;

    if (!tokenInput && !codeInput) {
      throw new BadRequestException({
        code: 'RESET_TOKEN_REQUIRED',
        message: 'Please provide your reset token or confirmation code.',
      });
    }
    if (codeInput && !tokenInput && !emailInput) {
      throw new BadRequestException({
        code: 'EMAIL_REQUIRED_FOR_CODE',
        message: 'Email address is required when resetting with a 6-digit code.',
      });
    }

    const now = new Date();
    const tokenRecord = await this.findTokenRecord({
      type: TokenType.PASSWORD_RESET,
      rawToken: tokenInput,
      email: emailInput,
      shortCode: codeInput,
    });

    if (!tokenRecord || !tokenRecord.user || tokenRecord.type !== TokenType.PASSWORD_RESET) {
      throw new BadRequestException({
        code: 'INVALID_RESET_TOKEN',
        message: 'Password reset token or code is invalid.',
      });
    }

    if (tokenRecord.usedAt) {
      throw new BadRequestException({
        code: 'RESET_TOKEN_USED',
        message: 'This password reset link or code has already been used.',
      });
    }

    if (tokenRecord.expiresAt <= now) {
      throw new BadRequestException({
        code: 'RESET_TOKEN_EXPIRED',
        message: 'This password reset link or code has expired. Please request a new one.',
      });
    }

    if (codeInput && !tokenInput && tokenRecord.shortCodeHash) {
      if (tokenRecord.attempts >= MAX_CODE_ATTEMPTS) {
        throw new BadRequestException({
          code: 'RESET_ATTEMPTS_EXCEEDED',
          message: 'Too many incorrect attempts. Please request a new reset link.',
        });
      }
      const codeMatches = timingSafeEqualStr(sha256Hex(codeInput), tokenRecord.shortCodeHash);
      if (!codeMatches) {
        await this.prisma.authToken.update({
          where: { id: tokenRecord.id },
          data: { attempts: { increment: 1 } },
        });
        throw new BadRequestException({
          code: 'INVALID_RESET_CODE',
          message: 'Incorrect reset code. Please request a new one if needed.',
        });
      }
    }

    const passwordHash = await this.hashPassword(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: tokenRecord.user!.id },
        data: { passwordHash },
      });

      await tx.authToken.updateMany({
        where: {
          userId: tokenRecord.user!.id,
          type: TokenType.PASSWORD_RESET,
          usedAt: null,
        },
        data: { usedAt: now },
      });

      // Security requirement: invalidate ALL existing sessions upon password reset
      await tx.session.updateMany({
        where: {
          userId: tokenRecord.user!.id,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      await this.audit.log(
        {
          actorUserId: tokenRecord.user!.id,
          action: 'AUTH_PASSWORD_RESET_COMPLETED',
          entityType: 'user',
          entityId: tokenRecord.user!.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );
    });

    return {
      message: 'Your password has been updated and all prior sessions were signed out.',
    };
  }

  async acceptStaffInvite(dto: AcceptInviteDto, meta: RequestMeta): Promise<AuthSessionResult> {
    const tokenHash = sha256Hex(dto.token.trim());
    const now = new Date();

    const invite = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!invite || invite.type !== TokenType.STAFF_INVITE) {
      throw new BadRequestException({
        code: 'INVALID_INVITE_TOKEN',
        message: 'Staff invitation link is invalid.',
      });
    }
    if (invite.usedAt) {
      throw new BadRequestException({
        code: 'INVITE_TOKEN_USED',
        message: 'This invitation has already been accepted.',
      });
    }
    if (invite.expiresAt <= now) {
      throw new BadRequestException({
        code: 'INVITE_TOKEN_EXPIRED',
        message: 'This invitation has expired.',
      });
    }

    const metadata = (invite.metadata ?? {}) as Record<string, unknown>;
    const invitedRole =
      metadata.role === UserRole.EXPERT ? UserRole.EXPERT : UserRole.ADMIN;

    const passwordHash = await this.hashPassword(dto.password);
    const rawSessionToken = generateOpaqueToken(32);
    const csrfSecret = generateOpaqueToken(24);
    const expiresAt = new Date(Date.now() + this.config.sessionTtlHours * 60 * 60 * 1000);

    const activatedUser = await this.prisma.$transaction(async (tx) => {
      let userId = invite.userId;

      const userRecord = userId
        ? await tx.user.update({
            where: { id: userId },
            data: {
              fullName: dto.fullName.trim(),
              passwordHash,
              role: invitedRole,
              status: UserStatus.ACTIVE,
              emailVerifiedAt: now,
              lastLoginAt: now,
            },
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              status: true,
              emailVerifiedAt: true,
              lastLoginAt: true,
              createdAt: true,
            },
          })
        : await tx.user.create({
            data: {
              email: normalizeEmail(invite.email),
              fullName: dto.fullName.trim(),
              passwordHash,
              role: invitedRole,
              status: UserStatus.ACTIVE,
              emailVerifiedAt: now,
              lastLoginAt: now,
            },
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              status: true,
              emailVerifiedAt: true,
              lastLoginAt: true,
              createdAt: true,
            },
          });

      userId = userRecord.id;

      await tx.authToken.update({
        where: { id: invite.id },
        data: { usedAt: now, userId },
      });

      await tx.session.create({
        data: {
          userId,
          tokenHash: sha256Hex(rawSessionToken),
          csrfSecret,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ? meta.userAgent.slice(0, 512) : null,
          expiresAt,
        },
      });

      await this.audit.log(
        {
          actorUserId: userId,
          action: 'AUTH_STAFF_INVITE_ACCEPTED',
          entityType: 'user',
          entityId: userId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: { role: invitedRole },
        },
        tx
      );

      return userRecord;
    });

    return {
      user: serializeUser(activatedUser),
      rawSessionToken,
      csrfSecret,
      expiresAt,
    };
  }

  async updateAccount(
    userId: string,
    sessionId: string,
    dto: UpdateAccountDto,
    meta: RequestMeta
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { business: { select: { name: true } } },
    });
    if (!user) {
      throw new UnauthorizedException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }

    let nextPasswordHash: string | undefined;
    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException({
          code: 'CURRENT_PASSWORD_REQUIRED',
          message: 'Please enter your current password before choosing a new password.',
        });
      }
      const valid = user.passwordHash
        ? await argon2.verify(user.passwordHash, dto.currentPassword).catch(() => false)
        : false;
      if (!valid) {
        throw new BadRequestException({
          code: 'INVALID_CURRENT_PASSWORD',
          message: 'Current password is incorrect.',
        });
      }
      nextPasswordHash = await this.hashPassword(dto.newPassword);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.user.update({
        where: { id: user.id },
        data: {
          ...(dto.fullName ? { fullName: dto.fullName.trim() } : {}),
          ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
        },
      });

      if (nextPasswordHash) {
        await tx.session.updateMany({
          where: { userId: user.id, id: { not: sessionId }, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await this.audit.log(
        {
          actorUserId: user.id,
          action: nextPasswordHash ? 'AUTH_PASSWORD_CHANGED' : 'AUTH_PROFILE_UPDATED',
          entityType: 'user',
          entityId: user.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
          metadata: {
            fullNameUpdated: Boolean(dto.fullName),
            passwordChanged: Boolean(nextPasswordHash),
          },
        },
        tx
      );

      return saved;
    });

    return {
      user: serializeUser(updated, user.business?.name || undefined),
      message: nextPasswordHash
        ? 'Account details and password updated.'
        : 'Account details updated.',
    };
  }

  async getNotificationPreferences(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { notificationPrefs: true },
    });
    const raw = (user?.notificationPrefs ?? {}) as Record<string, unknown>;
    return {
      emailRecs: typeof raw.emailRecs === 'boolean' ? raw.emailRecs : true,
      emailHiring: typeof raw.emailHiring === 'boolean' ? raw.emailHiring : true,
      emailMilestones: typeof raw.emailMilestones === 'boolean' ? raw.emailMilestones : true,
      emailMarketing: typeof raw.emailMarketing === 'boolean' ? raw.emailMarketing : false,
    };
  }

  async updateNotificationPreferences(
    userId: string,
    dto: NotificationPrefsDto,
    meta: RequestMeta
  ) {
    const current = await this.getNotificationPreferences(userId);
    const nextPrefs = {
      emailRecs: typeof dto.emailRecs === 'boolean' ? dto.emailRecs : current.emailRecs,
      emailHiring: typeof dto.emailHiring === 'boolean' ? dto.emailHiring : current.emailHiring,
      emailMilestones:
        typeof dto.emailMilestones === 'boolean' ? dto.emailMilestones : current.emailMilestones,
      emailMarketing:
        typeof dto.emailMarketing === 'boolean' ? dto.emailMarketing : current.emailMarketing,
    };

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { notificationPrefs: nextPrefs },
      });

      await this.audit.log(
        {
          actorUserId: userId,
          action: 'USER_NOTIFICATION_PREFS_UPDATED',
          entityType: 'user',
          entityId: userId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );
    });

    return nextPrefs;
  }

  async exportWorkspaceData(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        notificationPrefs: true,
        createdAt: true,
        business: {
          include: {
            growthActions: true,
            metrics: true,
          },
        },
        freelancerProfile: {
          include: {
            portfolioItems: { select: { id: true, title: true, externalUrl: true } },
            certifications: { select: { id: true, name: true, issuer: true, issueYear: true } },
          },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }
    return {
      exportedAt: new Date().toISOString(),
      exportVersion: '2.0',
      account: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: serializeRoleToFrontend(user.role),
        status: user.status,
        notificationPrefs: user.notificationPrefs ?? null,
        createdAt: user.createdAt.toISOString(),
      },
      business: user.business,
      freelancerProfile: user.freelancerProfile,
    };
  }

  async closeMyAccount(user: SafeUserEntity, confirmation: string, meta: RequestMeta) {
    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException({
        code: 'ADMIN_CLOSURE_FORBIDDEN',
        message: 'Operations Admin accounts cannot be self-closed from workspace settings.',
      });
    }
    if (confirmation.trim() !== 'DELETE') {
      throw new BadRequestException({
        code: 'INVALID_CONFIRMATION',
        message: 'Please type DELETE to confirm account closure.',
      });
    }

    const activeProjects = await this.prisma.project.count({
      where: {
        status: {
          in: [
            ProjectStatus.NOT_STARTED,
            ProjectStatus.ACTIVE,
            ProjectStatus.SUBMITTED_FOR_REVIEW,
            ProjectStatus.CHANGES_REQUESTED,
            ProjectStatus.PAUSED,
          ],
        },
        OR: [
          { business: { ownerUserId: user.id } },
          { freelancer: { userId: user.id } },
        ],
      },
    });

    if (activeProjects > 0) {
      throw new BadRequestException({
        code: 'OPEN_PROJECTS_EXIST',
        message:
          'Your account cannot be closed while you have open or active projects. Finish or cancel open work first.',
      });
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { status: UserStatus.SUSPENDED },
      });
      await tx.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      });
      if (user.role === UserRole.FREELANCER) {
        await tx.freelancerProfile.updateMany({
          where: { userId: user.id },
          data: { isPublished: false },
        });
      }
      await this.audit.log(
        {
          actorUserId: user.id,
          action: 'USER_SELF_CLOSED',
          entityType: 'user',
          entityId: user.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          requestId: meta.requestId,
        },
        tx
      );
    });

    return { message: 'Your account has been closed and active sessions were signed out.' };
  }

  private parsePublicRegistrationRole(roleInput: string): UserRole {
    const normalized = roleInput.trim().toUpperCase();
    if (normalized === 'BUSINESS') {
      return UserRole.BUSINESS;
    }
    if (normalized === 'FREELANCER') {
      return UserRole.FREELANCER;
    }
    throw new ForbiddenException({
      code: 'ROLE_REGISTRATION_FORBIDDEN',
      message: 'Public registration is restricted to Business and Freelancer roles.',
    });
  }

  private async hashPassword(plain: string): Promise<string> {
    return argon2.hash(plain, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
  }

  private async findTokenRecord(params: {
    type: TokenType;
    rawToken?: string;
    email?: string;
    shortCode?: string;
  }) {
    if (params.rawToken) {
      return this.prisma.authToken.findUnique({
        where: { tokenHash: sha256Hex(params.rawToken) },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              status: true,
              emailVerifiedAt: true,
            },
          },
        },
      });
    }

    if (params.shortCode && params.email) {
      return this.prisma.authToken.findFirst({
        where: {
          type: params.type,
          email: params.email,
          usedAt: null,
        },
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              status: true,
              emailVerifiedAt: true,
            },
          },
        },
      });
    }

    return null;
  }
}
