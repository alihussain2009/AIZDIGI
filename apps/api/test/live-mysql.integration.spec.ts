import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TokenType, UserStatus } from '@prisma/client';
import argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { sha256Hex } from '../src/common/crypto.util';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import { MailService } from '../src/mail/mail.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * Real MySQL end-to-end integration test suite (Parts 9 & 10).
 * Tests direct registration without SMTP/email verification, login eligibility, session persistence,
 * Business onboarding, logout, password reset, and MySQL state integrity cleanly.
 */
describe('Live MySQL E2E Authentication & Business Onboarding Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const capturedMails: Array<{
    kind: 'reset';
    to: string;
    code: string;
    url: string;
  }> = [];

  const uniqueSuffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const businessEmail = `test_biz_${uniqueSuffix}@aizdigi.local.test`;
  const otherBusinessEmail = `test_biz_other_${uniqueSuffix}@aizdigi.local.test`;
  const legacyFreelancerEmail = `test_legacy_pro_${uniqueSuffix}@aizdigi.local.test`;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    const mailSpy: Partial<MailService> = {
      ensureConfigured: () => undefined,
      sendPasswordResetEmail: async (payload) => {
        capturedMails.push({
          kind: 'reset',
          to: payload.to,
          code: payload.code,
          url: payload.resetUrl,
        });
      },
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailService)
      .useValue(mailSpy)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      })
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma && createdUserIds.length > 0) {
      // Remove only the dedicated development test users/businesses/sessions/tokens (preserving audit_logs)
      await prisma.user
        .deleteMany({
          where: { id: { in: createdUserIds } },
        })
        .catch(() => undefined);
    }
    if (app) {
      await app.close();
    }
  });

  it('checks /api/v1/health and seeded 12 service categories in MySQL', async () => {
    const health = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.database).toBe('mysql');

    const services = await request(app.getHttpServer()).get('/api/v1/services').expect(200);
    expect(services.body.total).toBe(12);
    expect(services.body.categories).toHaveLength(12);
  });

  it('rejects public ADMIN and EXPERT registration', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Test Admin Attempt',
        email: `admin_attempt_${uniqueSuffix}@aizdigi.local.test`,
        password: 'StrongPassword123!',
        role: 'ADMIN',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Test Expert Attempt',
        email: `expert_attempt_${uniqueSuffix}@aizdigi.local.test`,
        password: 'StrongPassword123!',
        role: 'EXPERT',
      })
      .expect(400);
  });

  it('completes full registration without email verification, wrong-password rejection, legacy UNVERIFIED login, session restore, logout, password reset, and MySQL onboarding persistence', async () => {
    // 1. Immediate Business registration (no SMTP or email verification required)
    const agent = request.agent(app.getHttpServer());
    const regRes = await agent
      .post('/api/v1/auth/register')
      .send({
        fullName: 'E2E Test Business Owner',
        email: `  ${businessEmail.toUpperCase()} `,
        password: 'InitialPassword123!',
        role: 'business',
      })
      .expect(201);

    expect(regRes.body.user.email).toBe(businessEmail);
    expect(regRes.body.user.status).toBe(UserStatus.ACTIVE);
    expect(regRes.body.user.emailVerifiedAt).toBeNull();
    expect(regRes.body.csrfToken).toBeTruthy();
    createdUserIds.push(regRes.body.user.id);

    const csrfToken: string = regRes.body.csrfToken;

    // Verify stored user + Argon2id password hash + draft business + zero email verification tokens in actual MySQL
    const dbUserAfterReg = await prisma.user.findUnique({
      where: { email: businessEmail },
      include: { business: true, authTokens: true },
    });
    expect(dbUserAfterReg).not.toBeNull();
    expect(dbUserAfterReg!.status).toBe(UserStatus.ACTIVE);
    expect(dbUserAfterReg!.emailVerifiedAt).toBeNull();
    expect(dbUserAfterReg!.passwordHash).toMatch(/^\$argon2id\$/);
    expect(
      await argon2.verify(dbUserAfterReg!.passwordHash!, 'InitialPassword123!')
    ).toBe(true);
    expect(dbUserAfterReg!.business).not.toBeNull();
    expect(dbUserAfterReg!.business!.onboardingStep).toBe(1);
    expect(dbUserAfterReg!.business!.onboardingCompleted).toBe(false);
    expect(dbUserAfterReg!.authTokens.filter((t) => t.type === TokenType.EMAIL_VERIFICATION)).toHaveLength(0);

    // 2. Duplicate email rejection
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Duplicate Test',
        email: businessEmail,
        password: 'InitialPassword123!',
        role: 'business',
      })
      .expect(409);

    // 3. Reject incorrect password cleanly
    const badLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: businessEmail,
        password: 'WrongPassword999!',
      })
      .expect(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    // 4. Existing legacy UNVERIFIED user can log in cleanly without faking emailVerifiedAt (and SUSPENDED stays blocked)
    const legacyHash = await argon2.hash('LegacyPass123!', {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
    const legacyUser = await prisma.user.create({
      data: {
        email: legacyFreelancerEmail,
        fullName: 'Legacy Unverified Freelancer',
        passwordHash: legacyHash,
        role: 'FREELANCER',
        status: UserStatus.UNVERIFIED,
        emailVerifiedAt: null,
        freelancerProfile: {
          create: {
            headline: '',
            bio: '',
            avatarUrl: '',
            experienceYears: 0,
            location: '',
            serviceArea: '',
            languages: [],
            skills: [],
          },
        },
      },
    });
    createdUserIds.push(legacyUser.id);

    const legacyAgent = request.agent(app.getHttpServer());
    const legacyLogin = await legacyAgent
      .post('/api/v1/auth/login')
      .send({ email: legacyFreelancerEmail, password: 'LegacyPass123!' })
      .expect(200);
    expect(legacyLogin.body.user.status).toBe(UserStatus.ACTIVE);
    expect(legacyLogin.body.user.emailVerifiedAt).toBeNull();

    const legacyMe = await legacyAgent.get('/api/v1/auth/me').expect(200);
    expect(legacyMe.body.user.email).toBe(legacyFreelancerEmail);
    expect(legacyMe.body.user.emailVerifiedAt).toBeNull();

    // Suspended users remain blocked even when email verification is removed
    await prisma.user.update({
      where: { id: legacyUser.id },
      data: { status: UserStatus.SUSPENDED },
    });
    const suspendedLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: legacyFreelancerEmail, password: 'LegacyPass123!' })
      .expect(403);
    expect(suspendedLogin.body.error.code).toBe('ACCOUNT_SUSPENDED');

    // 5. Session restore (/auth/me) using immediate registration session cookie
    const meRes = await agent.get('/api/v1/auth/me').expect(200);
    expect(meRes.body.user.email).toBe(businessEmail);
    expect(meRes.body.user.role).toBe('business');
    expect(meRes.body.business.onboardingStep).toBe(1);

    // 7. Save onboarding step 1 -> step 2 in MySQL
    await agent
      .patch('/api/v1/businesses/me')
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Test Botanical Studio',
        industry: 'E-commerce & Retail',
        type: 'Online Store',
        stage: 'Early Stage',
        location: 'Bengaluru, India',
        onboardingStep: 2,
      })
      .expect(200);

    // Save additional steps (goals + budget) -> step 4
    await agent
      .patch('/api/v1/businesses/me')
      .set('X-CSRF-Token', csrfToken)
      .send({
        goals: ['Grow online store sales'],
        monthlyBudget: '₹50,000 - ₹1,50,000',
        onboardingStep: 4,
      })
      .expect(200);

    // Simulate reload: restore session and GET /businesses/me
    const restoredMe = await agent.get('/api/v1/auth/me').expect(200);
    expect(restoredMe.body.business.name).toBe('Test Botanical Studio');
    expect(restoredMe.body.business.onboardingStep).toBe(4);

    // Edit a saved answer & verify stored directly in MySQL + context entry history
    await agent
      .patch('/api/v1/businesses/me')
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Test Botanical Studio Updated',
        primaryChallenges: ['Need consistent visual branding'],
        onboardingStep: 7,
        onboardingCompleted: true,
      })
      .expect(200);

    const dbBusiness = await prisma.business.findUnique({
      where: { ownerUserId: regRes.body.user.id },
      include: { contextEntries: true },
    });
    expect(dbBusiness).not.toBeNull();
    expect(dbBusiness!.name).toBe('Test Botanical Studio Updated');
    expect(dbBusiness!.onboardingCompleted).toBe(true);
    expect(dbBusiness!.onboardingStep).toBe(7);
    expect(dbBusiness!.contextEntries.some((c) => c.fieldKey === 'name')).toBe(true);

    // Cross-account isolation: register a second Business owner directly and confirm separate record
    const otherAgent = request.agent(app.getHttpServer());
    const otherReg = await otherAgent
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Second Business Owner',
        email: otherBusinessEmail,
        password: 'OtherPassword123!',
        role: 'business',
      })
      .expect(201);
    createdUserIds.push(otherReg.body.user.id);

    const otherBizRes = await otherAgent.get('/api/v1/businesses/me').expect(200);
    expect(otherBizRes.body.business.id).not.toBe(dbBusiness!.id);
    expect(otherBizRes.body.business.name).toBe('');

    // 8. Logout & verify revoked session is rejected
    const activeSessionsBeforeLogout = await prisma.session.findMany({
      where: { userId: regRes.body.user.id, revokedAt: null },
    });
    expect(activeSessionsBeforeLogout.length).toBeGreaterThanOrEqual(1);

    await agent
      .post('/api/v1/auth/logout')
      .set('X-CSRF-Token', csrfToken)
      .expect(200);

    await agent.get('/api/v1/auth/me').expect(401);

    // Login again to create an active session that must be revoked by password reset
    const loginAgain = await agent
      .post('/api/v1/auth/login')
      .send({ email: businessEmail, password: 'InitialPassword123!' })
      .expect(200);
    expect(loginAgain.body.user.email).toBe(businessEmail);

    // 9. Password reset + single-use token + session revocation
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: businessEmail })
      .expect(200);

    const resetMail = capturedMails.find(
      (m) => m.kind === 'reset' && m.to === businessEmail
    );
    expect(resetMail).toBeDefined();
    const rawResetToken = decodeURIComponent(resetMail!.url.split('token=')[1]);

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        token: rawResetToken,
        newPassword: 'ResetPassword456!',
      })
      .expect(200);

    // Prior session must now be rejected (revoked in MySQL)
    await agent.get('/api/v1/auth/me').expect(401);

    // Token cannot be reused
    const resetTokenRow = await prisma.authToken.findUnique({
      where: { tokenHash: sha256Hex(rawResetToken) },
    });
    expect(resetTokenRow?.type).toBe(TokenType.PASSWORD_RESET);
    expect(resetTokenRow?.usedAt).not.toBeNull();

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        token: rawResetToken,
        newPassword: 'AnotherPassword789!',
      })
      .expect(400);

    // Login succeeds with new password
    const postResetLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: businessEmail,
        password: 'ResetPassword456!',
      })
      .expect(200);
    expect(postResetLogin.body.user.email).toBe(businessEmail);

    // Confirm audit trail exists in MySQL
    const auditActions = await prisma.auditLog.findMany({
      where: { actorUserId: regRes.body.user.id },
      select: { action: true },
    });
    const actionNames = auditActions.map((a) => a.action);
    expect(actionNames).toContain('AUTH_REGISTERED');
    expect(actionNames).toContain('BUSINESS_ONBOARDING_COMPLETED');
    expect(actionNames).toContain('AUTH_PASSWORD_RESET_COMPLETED');
  });
});
