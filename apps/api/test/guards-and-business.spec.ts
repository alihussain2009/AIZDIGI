import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessStage, PresenceLevel, UserRole, UserStatus } from '@prisma/client';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { OFFICIAL_SERVICE_CATEGORIES } from '../prisma/seed';
import { AppModule } from '../src/app.module';
import { sha256Hex } from '../src/common/crypto.util';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('API Security Guards, RBAC, Business Onboarding & Services HTTP tests', () => {
  let app: INestApplication;

  const businessUser = {
    id: 'user-bus-1',
    email: 'owner@aizdigi.test',
    fullName: 'Test Business Owner',
    role: UserRole.BUSINESS,
    status: UserStatus.ACTIVE,
    emailVerifiedAt: new Date(),
    lastLoginAt: new Date(),
    createdAt: new Date(),
  };

  const freelancerUser = {
    id: 'user-free-1',
    email: 'free@aizdigi.test',
    fullName: 'Test Freelancer',
    role: UserRole.FREELANCER,
    status: UserStatus.ACTIVE,
    emailVerifiedAt: null,
    lastLoginAt: new Date(),
    createdAt: new Date(),
  };

  const suspendedUser = {
    id: 'user-sus-1',
    email: 'suspended@aizdigi.test',
    fullName: 'Suspended User',
    role: UserRole.FREELANCER,
    status: UserStatus.SUSPENDED,
    emailVerifiedAt: null,
    lastLoginAt: new Date(),
    createdAt: new Date(),
  };

  const businessCookie = 'valid-business-session-token';
  const freelancerCookie = 'valid-freelancer-session-token';
  const suspendedCookie = 'valid-suspended-session-token';
  const businessCsrf = 'csrf-secret-bus-12345';

  let businessRow: any;
  let contextHistory: any[];

  beforeAll(async () => {
    businessRow = {
      id: 'bus-1',
      ownerUserId: businessUser.id,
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
      onboardingCompletedAt: null,
      completeness: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    contextHistory = [];

    const sessionsByHash: Record<string, any> = {
      [sha256Hex(businessCookie)]: {
        id: 'ses-bus-1',
        userId: businessUser.id,
        tokenHash: sha256Hex(businessCookie),
        csrfSecret: businessCsrf,
        expiresAt: new Date(Date.now() + 3600_000),
        revokedAt: null,
        lastSeenAt: new Date(),
        user: businessUser,
      },
      [sha256Hex(freelancerCookie)]: {
        id: 'ses-free-1',
        userId: freelancerUser.id,
        tokenHash: sha256Hex(freelancerCookie),
        csrfSecret: 'csrf-secret-free-123',
        expiresAt: new Date(Date.now() + 3600_000),
        revokedAt: null,
        lastSeenAt: new Date(),
        user: freelancerUser,
      },
      [sha256Hex(suspendedCookie)]: {
        id: 'ses-sus-1',
        userId: suspendedUser.id,
        tokenHash: sha256Hex(suspendedCookie),
        csrfSecret: 'csrf-secret-sus-123',
        expiresAt: new Date(Date.now() + 3600_000),
        revokedAt: null,
        lastSeenAt: new Date(),
        user: suspendedUser,
      },
    };

    const prismaMock: any = {
      $connect: jest.fn(async () => undefined),
      $disconnect: jest.fn(async () => undefined),
      $queryRaw: jest.fn(async () => [{ '1': 1 }]),
      $transaction: jest.fn(async (cb: any) => cb(prismaMock)),
      session: {
        findUnique: jest.fn(async ({ where }: any) => sessionsByHash[where.tokenHash] || null),
        update: jest.fn(async () => undefined),
      },
      business: {
        findUnique: jest.fn(async ({ where }: any) =>
          where.ownerUserId === businessUser.id ? businessRow : null
        ),
        update: jest.fn(async ({ data }: any) => {
          businessRow = { ...businessRow, ...data, updatedAt: new Date() };
          return businessRow;
        }),
        create: jest.fn(async ({ data }: any) => {
          businessRow = { ...businessRow, ...data, updatedAt: new Date() };
          return businessRow;
        }),
      },
      businessContextEntry: {
        createMany: jest.fn(async ({ data }: any) => {
          contextHistory.push(...data);
          return { count: data.length };
        }),
      },
      serviceCategory: {
        findMany: jest.fn(async () =>
          OFFICIAL_SERVICE_CATEGORIES.map((c, idx) => ({
            id: `cat-uuid-${idx + 1}`,
            ...c,
          }))
        ),
      },
      auditLog: {
        create: jest.fn(async () => undefined),
      },
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns standard error envelope on unauthenticated /auth/me', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
    expect(res.body.error.requestId).toBeTruthy();
  });

  it('restores sessions when emailVerifiedAt is null and still rejects SUSPENDED accounts', async () => {
    const meOk = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', [`aizdigi_sid=${freelancerCookie}`])
      .expect(200);
    expect(meOk.body.user.email).toBe(freelancerUser.email);
    expect(meOk.body.user.emailVerifiedAt).toBeNull();

    const suspendedRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', [`aizdigi_sid=${suspendedCookie}`])
      .expect(403);
    expect(suspendedRes.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });

  it('blocks Freelancer access to Business-only /businesses/me route (403 FORBIDDEN_ROLE)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/businesses/me')
      .set('Cookie', [`aizdigi_sid=${freelancerCookie}`])
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ROLE');
  });

  it('enforces CSRF protection on cookie-authenticated business mutations', async () => {
    const res = await request(app.getHttpServer())
      .patch('/api/v1/businesses/me')
      .set('Cookie', [`aizdigi_sid=${businessCookie}`])
      .send({ name: 'Should Fail Without CSRF' })
      .expect(403);
    expect(res.body.error.code).toBe('CSRF_TOKEN_MISSING');
  });

  it('persists partial onboarding progress, records context history, and enforces completion gate', async () => {
    // Reject non-whitelisted ownerUserId tampering
    await request(app.getHttpServer())
      .patch('/api/v1/businesses/me')
      .set('Cookie', [`aizdigi_sid=${businessCookie}`, `aizdigi_csrf=${businessCsrf}`])
      .set('X-CSRF-Token', businessCsrf)
      .send({ ownerUserId: 'attacker-id', name: 'Tampered' })
      .expect(400);

    // Completing onboarding before required steps fails cleanly
    const incompleteRes = await request(app.getHttpServer())
      .patch('/api/v1/businesses/me')
      .set('Cookie', [`aizdigi_sid=${businessCookie}`, `aizdigi_csrf=${businessCsrf}`])
      .set('X-CSRF-Token', businessCsrf)
      .send({ onboardingCompleted: true })
      .expect(400);
    expect(incompleteRes.body.error.code).toBe('ONBOARDING_INCOMPLETE');

    // Valid multi-step save & completion succeeds
    const validRes = await request(app.getHttpServer())
      .patch('/api/v1/businesses/me')
      .set('Cookie', [`aizdigi_sid=${businessCookie}`, `aizdigi_csrf=${businessCsrf}`])
      .set('X-CSRF-Token', businessCsrf)
      .send({
        name: 'Verdant Roast Coffee',
        industry: 'Food & Beverage',
        type: 'Specialty Coffee Roaster',
        stage: 'Early Stage',
        location: 'Pune, India',
        goals: ['Increase repeat online orders'],
        monthlyBudget: '₹25,000 - ₹50,000',
        primaryChallenges: ['Need stronger website checkout'],
        onboardingStep: 7,
        onboardingCompleted: true,
      })
      .expect(200);

    expect(validRes.body.business.name).toBe('Verdant Roast Coffee');
    expect(validRes.body.business.onboardingCompleted).toBe(true);
    expect(validRes.body.business.completeness).toBeGreaterThanOrEqual(70);
    expect(contextHistory.some((entry) => entry.fieldKey === 'name')).toBe(true);
  });

  it('returns the 12 official active service categories on /api/v1/services', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/services').expect(200);
    expect(res.body.total).toBe(12);
    expect(res.body.categories).toHaveLength(12);
    expect(res.body.categories[0].slug).toBe('branding');
    expect(res.body.categories[11].slug).toBe('business-consultancy');
  });
});
