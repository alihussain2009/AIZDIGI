import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { UserRole, UserStatus } from '@prisma/client';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { sha256Hex } from '../src/common/crypto.util';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import { MailService } from '../src/mail/mail.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { STORAGE_PROVIDER, type StorageProvider } from '../src/storage/storage.provider';

describe('Prompt 2 Live MySQL Integration: Freelancer -> Verification -> Marketplace -> Hiring -> Project -> Messaging -> Security', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let storage: StorageProvider;

  const ts = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const bizEmail = `p2_biz_${ts}@aizdigi.local.test`;
  const biz2Email = `p2_biz2_${ts}@aizdigi.local.test`;
  const proEmail = `p2_pro_${ts}@aizdigi.local.test`;
  const pro2Email = `p2_pro2_${ts}@aizdigi.local.test`;
  const tempAdminEmail = `p2_admin_${ts}@aizdigi.local.test`;

  const createdUserIds: string[] = [];
  const uploadedRelativePaths: string[] = [];

  beforeAll(async () => {
    const mailSpy: Partial<MailService> = {
      ensureConfigured: () => undefined,
      sendPasswordResetEmail: async () => undefined,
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
    storage = app.get(STORAGE_PROVIDER);
  });

  afterAll(async () => {
    if (prisma && createdUserIds.length > 0) {
      const files = await prisma.storedFile.findMany({
        where: { ownerUserId: { in: createdUserIds } },
        select: { relativePath: true },
      });
      for (const f of files) {
        uploadedRelativePaths.push(f.relativePath);
      }
      await prisma.user
        .deleteMany({ where: { id: { in: createdUserIds } } })
        .catch(() => undefined);
    }
    if (storage) {
      for (const rel of uploadedRelativePaths) {
        await storage.deleteObject(rel);
      }
    }
    if (app) {
      await app.close();
    }
  });

  async function registerAndAuthenticate(
    email: string,
    fullName: string,
    role: 'business' | 'freelancer'
  ) {
    const agent = request.agent(app.getHttpServer());
    const reg = await agent
      .post('/api/v1/auth/register')
      .send({ fullName, email, password: 'StrongTestPassword123!', role })
      .expect(201);
    createdUserIds.push(reg.body.user.id);
    expect(reg.body.user.status).toBe(UserStatus.ACTIVE);
    expect(reg.body.user.emailVerifiedAt).toBeNull();

    return {
      agent,
      userId: reg.body.user.id as string,
      csrf: reg.body.csrfToken as string,
    };
  }

  it('executes full end-to-end Freelancer, Verification, Marketplace, Hiring, Project, Messaging, Security & Isolation journey against MySQL', async () => {
    const server = app.getHttpServer();

    // 1. Immediate registration for Business 1, Business 2, Freelancer 1, Freelancer 2 (no SMTP/OTP needed)
    const biz1 = await registerAndAuthenticate(bizEmail, 'Prompt2 Business One', 'business');
    const biz2 = await registerAndAuthenticate(biz2Email, 'Prompt2 Business Two', 'business');
    const pro1 = await registerAndAuthenticate(proEmail, 'Prompt2 Freelancer One', 'freelancer');
    const pro2 = await registerAndAuthenticate(pro2Email, 'Prompt2 Freelancer Two', 'freelancer');

    // Provision synthetic temporary Admin session cleanly (removed in afterAll; real Admin untouched)
    const adminSessionRaw = `p2-admin-ses-${ts}`;
    const adminCsrf = `p2-admin-csrf-${ts}`;
    const tempAdmin = await prisma.user.create({
      data: {
        email: tempAdminEmail,
        fullName: 'Prompt2 Test Reviewer',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });
    createdUserIds.push(tempAdmin.id);
    await prisma.session.create({
      data: {
        userId: tempAdmin.id,
        tokenHash: sha256Hex(adminSessionRaw),
        csrfSecret: adminCsrf,
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });
    const adminCookieHeader = [`aizdigi_sid=${adminSessionRaw}`, `aizdigi_csrf=${adminCsrf}`];

    // Cross-role guard check: Freelancer cannot hit Business-only /businesses/me or Admin routes
    await pro1.agent.get('/api/v1/businesses/me').expect(403);
    await pro1.agent.get('/api/v1/admin/verifications').expect(403);
    await biz1.agent.get('/api/v1/freelancers/me').expect(403);
    await biz1.agent.get('/api/v1/admin/verifications').expect(403);

    // 2. Freelancer 1 builds complete profile, services, pricing models, portfolio & certifications
    await pro1.agent
      .patch('/api/v1/freelancers/me')
      .set('X-CSRF-Token', pro1.csrf)
      .send({
        headline: 'Full-Stack Shopify & Brand Specialist',
        bio: 'Helping direct-to-consumer stores launch clean, fast storefronts.',
        location: 'Bengaluru, India',
        serviceArea: 'Pan-India',
        languages: ['English', 'Hindi'],
        skills: ['Shopify', 'Conversion UX', 'Branding'],
        experienceYears: 6,
        pricingModel: 'Campaign',
        startingPrice: 35000,
        availability: 'Available in 1 week',
      })
      .expect(200);

    // Select categories from seeded 12 service_categories
    const servicesRes = await pro1.agent
      .put('/api/v1/freelancers/me/services')
      .set('X-CSRF-Token', pro1.csrf)
      .send({
        services: [
          {
            categoryIdOrSlug: 'website-development',
            pricingModel: 'Campaign',
            rateAmount: 35000,
            isPrimary: true,
          },
          {
            categoryIdOrSlug: 'branding',
            pricingModel: 'Daily',
            rateAmount: 6000,
            isPrimary: false,
          },
        ],
      })
      .expect(200);
    const pro1Id: string = servicesRes.body.freelancer.id;
    expect(servicesRes.body.freelancer.pricingModel).toBe('Campaign');

    // Upload real PNG portfolio file + PDF certification file
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x01]);
    const portFileRes = await pro1.agent
      .post('/api/v1/files/upload')
      .set('X-CSRF-Token', pro1.csrf)
      .field('purpose', 'PORTFOLIO_WORK')
      .attach('file', validPng, { filename: 'showcase.png', contentType: 'image/png' })
      .expect(201);

    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
    const certFileRes = await pro1.agent
      .post('/api/v1/files/upload')
      .set('X-CSRF-Token', pro1.csrf)
      .field('purpose', 'CERTIFICATION_DOC')
      .attach('file', validPdf, { filename: 'cert.pdf', contentType: 'application/pdf' })
      .expect(201);

    await pro1.agent
      .post('/api/v1/freelancers/me/portfolio')
      .set('X-CSRF-Token', pro1.csrf)
      .send({
        title: 'Natural Skincare Storefront',
        categoryIdOrSlug: 'website-development',
        fileId: portFileRes.body.file.id,
      })
      .expect(201);

    await pro1.agent
      .post('/api/v1/freelancers/me/certifications')
      .set('X-CSRF-Token', pro1.csrf)
      .send({
        name: 'Shopify Partners Foundations',
        issuer: 'Shopify Academy',
        issueYear: 2024,
        fileId: certFileRes.body.file.id,
      })
      .expect(201);

    // Confirm UNAPPROVED freelancer is hidden from Marketplace & cannot be accessed directly or hired
    const mktBefore = await biz1.agent.get('/api/v1/marketplace/freelancers').expect(200);
    expect(mktBefore.body.freelancers.some((f: any) => f.id === pro1Id)).toBe(false);
    await biz1.agent.get(`/api/v1/marketplace/freelancers/${pro1Id}`).expect(403);
    await biz1.agent
      .post('/api/v1/hiring-requests')
      .set('X-CSRF-Token', biz1.csrf)
      .send({
        freelancerId: pro1Id,
        projectTitle: 'Blocked Unapproved Hire',
        scopeRequirements: 'Should not allow hiring unapproved profile',
        budget: 25000,
        pricingModel: 'Project',
        timeline: '2 Weeks',
      })
      .expect(400);

    // 3. Reject approving a DRAFT profile BEFORE submission
    await request(server)
      .post(`/api/v1/admin/verifications/${pro1Id}/approve`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({
        reason: 'Attempting approval on unsubmitted draft should fail.',
        identityVerified: true,
        workSamplesVerified: true,
        certificationsVerified: true,
      })
      .expect(400);

    // Verification Lifecycle: Submit -> Under Review -> Changes Requested -> Resubmit -> Rejected -> Resubmit -> Approved
    await pro1.agent
      .post('/api/v1/freelancers/me/verification/submit')
      .set('X-CSRF-Token', pro1.csrf)
      .send({ identityDocType: 'Passport', portfolioLink: 'https://example.com/work' })
      .expect(201);

    await request(server)
      .post(`/api/v1/admin/verifications/${pro1Id}/under-review`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .expect(201);

    await request(server)
      .post(`/api/v1/admin/verifications/${pro1Id}/request-changes`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({ reason: 'Please clarify conversion metrics on sample project.' })
      .expect(201);

    // Resubmit after edits -> Reject with reason -> Resubmit -> Approve
    const afterResubmit1 = await pro1.agent
      .post('/api/v1/freelancers/me/verification/submit')
      .set('X-CSRF-Token', pro1.csrf)
      .send({ identityDocType: 'Passport', notes: 'Added clear project notes.' })
      .expect(201);
    expect(afterResubmit1.body.freelancer.rawVerificationStatus).toBe('SUBMITTED');

    await request(server)
      .post(`/api/v1/admin/verifications/${pro1Id}/reject`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({ reason: 'Initial PDF scan unclear; please reconfirm link.' })
      .expect(201);

    await pro1.agent
      .post('/api/v1/freelancers/me/verification/submit')
      .set('X-CSRF-Token', pro1.csrf)
      .send({ identityDocType: 'Passport', portfolioLink: 'https://example.com/verified' })
      .expect(201);

    const approved = await request(server)
      .post(`/api/v1/admin/verifications/${pro1Id}/approve`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({
        reason: 'Verified identity, portfolio, and certifications.',
        identityVerified: true,
        workSamplesVerified: true,
        certificationsVerified: true,
      })
      .expect(201);

    expect(approved.body.verification.rawVerificationStatus).toBe('APPROVED');
    expect(approved.body.verification.verificationHistory.length).toBeGreaterThanOrEqual(5);

    // 4. Marketplace filtering, sorting, pagination & direct access after approval
    const mktRes = await biz1.agent
      .get(
        '/api/v1/marketplace/freelancers?category=website-development&q=Shopify&pricingModel=Campaign&minPrice=20000&maxPrice=40000&minExperience=5&hasCertifications=true&sort=price_asc&page=1&limit=10'
      )
      .expect(200);
    expect(mktRes.body.freelancers.some((f: any) => f.id === pro1Id)).toBe(true);

    // Filter mismatch returns empty cleanly
    const mktEmpty = await biz1.agent
      .get('/api/v1/marketplace/freelancers?q=NonExistentSkillXYZ999')
      .expect(200);
    expect(mktEmpty.body.freelancers).toHaveLength(0);

    // Invalid filter rejected
    await biz1.agent
      .get('/api/v1/marketplace/freelancers?minPrice=50000&maxPrice=10000')
      .expect(400);

    await biz1.agent.get(`/api/v1/marketplace/freelancers/${pro1Id}`).expect(200);

    // 5. Hiring & Versioned Negotiation + Decline + Concurrency-safe Mutual Acceptance
    // Decline test
    const declinable = await biz1.agent
      .post('/api/v1/hiring-requests')
      .set('X-CSRF-Token', biz1.csrf)
      .send({
        freelancerId: pro1Id,
        projectTitle: 'Decline Flow Request',
        scopeRequirements: 'Quick landing page audit',
        budget: 12000,
        pricingModel: 'Project',
        timeline: '1 Week',
      })
      .expect(201);
    const declined = await pro1.agent
      .post(`/api/v1/hiring-requests/${declinable.body.request.id}/decline`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({ reason: 'Booked this week on existing milestones.' })
      .expect(201);
    expect(declined.body.request.rawStatus).toBe('DECLINED');

    // Negotiation v1 -> v2 (Freelancer) -> v3 (Business)
    const hr1 = await biz1.agent
      .post('/api/v1/hiring-requests')
      .set('X-CSRF-Token', biz1.csrf)
      .send({
        freelancerId: pro1Id,
        serviceCategoryIdOrSlug: 'website-development',
        projectTitle: 'Shopify Checkout Refresh',
        scopeRequirements: 'v1 scope: Redesign cart drawer and product pages.',
        budget: 40000,
        pricingModel: 'Campaign',
        timeline: '3 Weeks',
      })
      .expect(201);
    const hrId: string = hr1.body.request.id;

    // Freelancer counter-proposes v2
    await pro1.agent
      .post(`/api/v1/hiring-requests/${hrId}/counter-proposals`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({
        budget: 48000,
        pricingModel: 'Milestone',
        timeline: '4 Weeks',
        scopeRequirements: 'v2 scope: Redesign cart, PDPs, and speed optimization.',
        notes: 'Includes mobile checkout speed pass.',
      })
      .expect(201);

    // Business counter-proposes v3
    await biz1.agent
      .post(`/api/v1/hiring-requests/${hrId}/counter-proposals`)
      .set('X-CSRF-Token', biz1.csrf)
      .send({
        budget: 45000,
        pricingModel: 'Milestone',
        timeline: '3 Weeks',
        scopeRequirements: 'v3 agreed scope: Mobile PDPs, cart drawer & speed check.',
        notes: 'Final agreed terms.',
      })
      .expect(201);

    // Verify stale version v2 cannot be accepted & earlier versions remain immutable in MySQL
    await pro1.agent
      .post(`/api/v1/hiring-requests/${hrId}/accept`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({ version: 2 })
      .expect(409);

    const dbVersions = await prisma.hiringProposalVersion.findMany({
      where: { hiringRequestId: hrId },
      orderBy: { version: 'asc' },
    });
    expect(dbVersions.map((v) => v.budget)).toEqual([40000, 48000, 45000]);

    // One-sided acceptance by Business does NOT create an engagement
    const oneSide = await biz1.agent
      .post(`/api/v1/hiring-requests/${hrId}/accept`)
      .set('X-CSRF-Token', biz1.csrf)
      .send({ version: 3 })
      .expect(201);
    expect(oneSide.body.request.rawStatus).toBe('NEGOTIATING');
    expect(oneSide.body.request.engagementId).toBeUndefined();

    // Cross-account IDOR attempt on hiring request rejected
    await biz2.agent.get(`/api/v1/hiring-requests/${hrId}`).expect(403);
    await pro2.agent.get(`/api/v1/hiring-requests/${hrId}`).expect(403);

    // Freelancer accepts v3 -> creates Engagement + Project + Conversation transactionally
    const mutual = await pro1.agent
      .post(`/api/v1/hiring-requests/${hrId}/accept`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({ version: 3 })
      .expect(201);
    expect(mutual.body.request.rawStatus).toBe('ACCEPTED');
    const projectId: string = mutual.body.request.projectId;
    expect(projectId).toBeTruthy();

    // Duplicate/concurrent accept rejected & only ONE Engagement/Project exists
    await pro1.agent
      .post(`/api/v1/hiring-requests/${hrId}/accept`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({ version: 3 })
      .expect(409);
    const engCount = await prisma.engagement.count({ where: { hiringRequestId: hrId } });
    expect(engCount).toBe(1);

    // 6. Project, Milestones, Deliverables & Completion Gate
    const projRes = await biz1.agent.get(`/api/v1/projects/${projectId}`).expect(200);
    const m1Id: string = projRes.body.project.milestones[0].id;
    const m2Id: string = projRes.body.project.milestones[1].id;
    const conversationId: string = projRes.body.project.conversationId;
    expect(conversationId).toBeTruthy();

    // Cross-project IDOR rejected
    await biz2.agent.get(`/api/v1/projects/${projectId}`).expect(403);
    await pro2.agent.get(`/api/v1/projects/${projectId}`).expect(403);

    // Freelancer uploads deliverable for Milestone 1
    const delivFileRes = await pro1.agent
      .post('/api/v1/files/upload')
      .set('X-CSRF-Token', pro1.csrf)
      .field('purpose', 'PROJECT_DELIVERABLE')
      .attach('file', validPdf, { filename: 'stage1_wireframes.pdf', contentType: 'application/pdf' })
      .expect(201);

    await pro1.agent
      .post(`/api/v1/projects/${projectId}/milestones/${m1Id}/deliverables`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({
        fileName: 'stage1_wireframes.pdf',
        fileId: delivFileRes.body.file.id,
        notes: 'Initial wireframes ready for review.',
      })
      .expect(201);

    // Freelancer cannot approve their own milestone
    await pro1.agent
      .post(`/api/v1/projects/${projectId}/milestones/${m1Id}/approve`)
      .set('X-CSRF-Token', pro1.csrf)
      .expect(403);

    // Business requests changes -> Freelancer uploads v2 -> Business approves Milestone 1
    await biz1.agent
      .post(`/api/v1/projects/${projectId}/milestones/${m1Id}/request-changes`)
      .set('X-CSRF-Token', biz1.csrf)
      .send({ feedback: 'Increase mobile CTA font size.' })
      .expect(201);

    await pro1.agent
      .post(`/api/v1/projects/${projectId}/milestones/${m1Id}/deliverables`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({ fileName: 'stage1_wireframes_v2.pdf', notes: 'Increased mobile CTA size.' })
      .expect(201);

    await biz1.agent
      .post(`/api/v1/projects/${projectId}/milestones/${m1Id}/approve`)
      .set('X-CSRF-Token', biz1.csrf)
      .expect(201);

    // Completion gate: cannot complete before Milestone 2 is also delivered & approved!
    await biz1.agent
      .post(`/api/v1/projects/${projectId}/complete`)
      .set('X-CSRF-Token', biz1.csrf)
      .expect(400);

    await pro1.agent
      .post(`/api/v1/projects/${projectId}/milestones/${m2Id}/deliverables`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({ fileName: 'stage2_handoff.zip' })
      .expect(201);

    await biz1.agent
      .post(`/api/v1/projects/${projectId}/milestones/${m2Id}/approve`)
      .set('X-CSRF-Token', biz1.csrf)
      .expect(201);

    const completedProj = await biz1.agent
      .post(`/api/v1/projects/${projectId}/complete`)
      .set('X-CSRF-Token', biz1.csrf)
      .expect(201);
    expect(completedProj.body.project.rawStatus).toBe('COMPLETED');
    expect(completedProj.body.project.progressPercentage).toBe(100);

    // 7. Persistent Messaging & Attachment Authorization (IDOR prevention)
    const msgAttRes = await biz1.agent
      .post('/api/v1/files/upload')
      .set('X-CSRF-Token', biz1.csrf)
      .field('purpose', 'MESSAGE_ATTACHMENT')
      .attach('file', validPng, { filename: 'brand_notes.png', contentType: 'image/png' })
      .expect(201);
    const msgFileId: string = msgAttRes.body.file.id;

    await biz1.agent
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('X-CSRF-Token', biz1.csrf)
      .send({ body: 'Attached final launch checklist.', attachmentFileId: msgFileId })
      .expect(201);

    // Freelancer participant reads messages & downloads attachment cleanly
    const proMsgs = await pro1.agent
      .get(`/api/v1/conversations/${conversationId}/messages`)
      .expect(200);
    expect(
      proMsgs.body.messages.some((m: any) => m.text === 'Attached final launch checklist.')
    ).toBe(true);
    await pro1.agent.get(`/api/v1/files/${msgFileId}/download`).expect(200);

    // Non-participants (Business 2, Freelancer 2) & unauthorized file access are strictly denied!
    await biz2.agent.get(`/api/v1/conversations/${conversationId}/messages`).expect(403);
    await pro2.agent
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('X-CSRF-Token', pro2.csrf)
      .send({ body: 'Unauthorized intruder message' })
      .expect(403);
    await biz2.agent.get(`/api/v1/files/${msgFileId}/download`).expect(403);
    await pro2.agent.get(`/api/v1/files/${delivFileRes.body.file.id}/download`).expect(403);

    // Admin cannot arbitrarily read private project conversation unless participant
    await request(server)
      .get(`/api/v1/conversations/${conversationId}/messages`)
      .set('Cookie', adminCookieHeader)
      .expect(403);

    // Admin suspend workflow removes freelancer from Marketplace
    await request(server)
      .post(`/api/v1/admin/verifications/${pro1Id}/suspend`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({ reason: 'Temporary verification check.' })
      .expect(201);
    const mktAfterSuspend = await biz1.agent.get('/api/v1/marketplace/freelancers').expect(200);
    expect(mktAfterSuspend.body.freelancers.some((f: any) => f.id === pro1Id)).toBe(false);

    // 8. Admin Stats, Users, Suspend/Reactivate, Categories & Staff Invite Controls
    await biz1.agent.get('/api/v1/admin/users').expect(403);
    await pro1.agent.post('/api/v1/admin/staff/invite').set('X-CSRF-Token', pro1.csrf).send({
      email: `unauthorized_invite_${ts}@aizdigi.local.test`,
      role: 'ADMIN',
    }).expect(403);

    const statsRes = await request(server)
      .get('/api/v1/admin/stats')
      .set('Cookie', adminCookieHeader)
      .expect(200);
    expect(statsRes.body.stats.totalUsers).toBeGreaterThanOrEqual(5);

    const usersRes = await request(server)
      .get(`/api/v1/admin/users?q=${encodeURIComponent(biz2Email)}`)
      .set('Cookie', adminCookieHeader)
      .expect(200);
    expect(usersRes.body.users).toHaveLength(1);
    expect(usersRes.body.users[0].passwordHash).toBeUndefined();

    // Admin cannot suspend own account
    await request(server)
      .post(`/api/v1/admin/users/${tempAdmin.id}/suspend`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({ reason: 'Self suspension test should fail.' })
      .expect(403);

    // Admin suspends & reactivates Business 2 cleanly
    await request(server)
      .post(`/api/v1/admin/users/${biz2.userId}/suspend`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({ reason: 'Moderation check on user.' })
      .expect(201);
    // Active session is revoked immediately on suspension (401), and re-login is blocked (403 ACCOUNT_SUSPENDED)
    await biz2.agent.get('/api/v1/auth/me').expect(401);
    await request(server)
      .post('/api/v1/auth/login')
      .send({ email: biz2Email, password: 'StrongTestPassword123!' })
      .expect(403);

    await request(server)
      .post(`/api/v1/admin/users/${biz2.userId}/reactivate`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .expect(201);
    await biz2.agent
      .post('/api/v1/auth/login')
      .send({ email: biz2Email, password: 'StrongTestPassword123!' })
      .expect(200);

    // Admin creates & toggles a test service category (cleaned up immediately)
    const createdCatRes = await request(server)
      .post('/api/v1/admin/categories')
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({
        name: `Test Audit Category ${ts}`,
        description: 'Temporary audit test service category.',
      })
      .expect(201);
    const createdCatId = createdCatRes.body.category.id;

    const toggledCatRes = await request(server)
      .post(`/api/v1/admin/categories/${createdCatId}/toggle`)
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .expect(201);
    expect(toggledCatRes.body.category.isActive).toBe(false);
    await prisma.serviceCategory.delete({ where: { id: createdCatId } }).catch(() => undefined);

    // Admin invites a staff Expert and invited user accepts cleanly
    const inviteEmail = `p2_invited_expert_${ts}@aizdigi.local.test`;
    const inviteRes = await request(server)
      .post('/api/v1/admin/staff/invite')
      .set('Cookie', adminCookieHeader)
      .set('X-CSRF-Token', adminCsrf)
      .send({ email: inviteEmail, fullName: 'Invited Growth Expert', role: 'EXPERT' })
      .expect(201);
    const inviteToken = decodeURIComponent(inviteRes.body.invite.inviteUrl.split('/invite/')[1]);

    const acceptRes = await request(server)
      .post('/api/v1/auth/accept-invite')
      .send({
        token: inviteToken,
        fullName: 'Invited Growth Expert',
        password: 'ExpertStrongPassword123!',
      })
      .expect(200);
    expect(acceptRes.body.user.role).toBe('expert');
    createdUserIds.push(acceptRes.body.user.id);
  });
});
