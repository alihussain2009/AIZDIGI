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

jest.setTimeout(45000);

describe('Prompt 3 Live MySQL Integration: Settings, Advisor, Growth Plan, Analytics, Billing, Support, Disputes, Moderation & Master Plan', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const ts = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const bizEmail = `p3_biz_${ts}@aizdigi.local.test`;
  const biz2Email = `p3_biz2_${ts}@aizdigi.local.test`;
  const proEmail = `p3_pro_${ts}@aizdigi.local.test`;
  const closeUserEmail = `p3_close_${ts}@aizdigi.local.test`;
  const adminEmail = `p3_admin_${ts}@aizdigi.local.test`;
  const expert1Email = `p3_exp1_${ts}@aizdigi.local.test`;
  const expert2Email = `p3_exp2_${ts}@aizdigi.local.test`;

  const createdUserIds: string[] = [];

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
  });

  afterAll(async () => {
    if (prisma && createdUserIds.length > 0) {
      await prisma.user
        .deleteMany({ where: { id: { in: createdUserIds } } })
        .catch(() => undefined);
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
    return {
      agent,
      userId: reg.body.user.id as string,
      csrf: reg.body.csrfToken as string,
    };
  }

  async function createSyntheticSessionUser(
    email: string,
    fullName: string,
    role: UserRole
  ) {
    const sid = `p3-sid-${role.toLowerCase()}-${ts}-${Math.floor(Math.random() * 1000)}`;
    const csrf = `p3-csrf-${role.toLowerCase()}-${ts}-${Math.floor(Math.random() * 1000)}`;
    const user = await prisma.user.create({
      data: {
        email,
        fullName,
        role,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });
    createdUserIds.push(user.id);
    await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: sha256Hex(sid),
        csrfSecret: csrf,
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });
    return {
      userId: user.id,
      cookies: [`aizdigi_sid=${sid}`, `aizdigi_csrf=${csrf}`],
      csrf,
    };
  }

  it('completes Prompt 3 end-to-end workflows with real persistence and strict role/ownership checks', async () => {
    const server = app.getHttpServer();

    const biz1 = await registerAndAuthenticate(bizEmail, 'Prompt3 Business One', 'business');
    const biz2 = await registerAndAuthenticate(biz2Email, 'Prompt3 Business Two', 'business');
    const pro1 = await registerAndAuthenticate(proEmail, 'Prompt3 Freelancer One', 'freelancer');
    const closeCandidate = await registerAndAuthenticate(
      closeUserEmail,
      'Closure Test Business',
      'business'
    );

    const admin = await createSyntheticSessionUser(adminEmail, 'Prompt3 Admin', UserRole.ADMIN);
    const expert1 = await createSyntheticSessionUser(
      expert1Email,
      'Prompt3 Expert One',
      UserRole.EXPERT
    );
    const expert2 = await createSyntheticSessionUser(
      expert2Email,
      'Prompt3 Expert Two',
      UserRole.EXPERT
    );

    // 1. Settings: account name & password change, notification preferences, data export
    await biz1.agent
      .patch('/api/v1/auth/me')
      .set('X-CSRF-Token', biz1.csrf)
      .send({
        fullName: 'Prompt3 Business Updated',
        currentPassword: 'StrongTestPassword123!',
        newPassword: 'UpdatedTestPassword123!',
      })
      .expect(200);

    // Verify new password works on login
    const reloginAgent = request.agent(server);
    await reloginAgent
      .post('/api/v1/auth/login')
      .send({ email: bizEmail, password: 'StrongTestPassword123!' })
      .expect(401);
    const relogin = await reloginAgent
      .post('/api/v1/auth/login')
      .send({ email: bizEmail, password: 'UpdatedTestPassword123!' })
      .expect(200);
    const biz1Agent = reloginAgent;
    const biz1Csrf: string = relogin.body.csrfToken;
    expect(relogin.body.user.name).toBe('Prompt3 Business Updated');

    const prefsRes = await biz1Agent
      .patch('/api/v1/auth/me/preferences')
      .set('X-CSRF-Token', biz1Csrf)
      .send({ emailMarketing: true, emailRecs: false })
      .expect(200);
    expect(prefsRes.body.preferences.emailMarketing).toBe(true);
    expect(prefsRes.body.preferences.emailRecs).toBe(false);

    const expRes = await biz1Agent.get('/api/v1/auth/me/export').expect(200);
    expect(expRes.body.account.email).toBe(bizEmail);
    expect(expRes.body.account.notificationPrefs.emailMarketing).toBe(true);

    // Admin cannot close own account; wrong confirmation rejected; eligible user can close cleanly
    await request(server)
      .post('/api/v1/auth/me/close')
      .set('Cookie', admin.cookies)
      .set('X-CSRF-Token', admin.csrf)
      .send({ confirmation: 'DELETE' })
      .expect(403);

    await closeCandidate.agent
      .post('/api/v1/auth/me/close')
      .set('X-CSRF-Token', closeCandidate.csrf)
      .send({ confirmation: 'NOPE' })
      .expect(400);

    await closeCandidate.agent
      .post('/api/v1/auth/me/close')
      .set('X-CSRF-Token', closeCandidate.csrf)
      .send({ confirmation: 'DELETE' })
      .expect(200);

    // 2. Business Profile + Deterministic Advisor + Growth Plan + Business Analytics
    const bizSave = await biz1Agent
      .patch('/api/v1/businesses/me')
      .set('X-CSRF-Token', biz1Csrf)
      .send({
        name: 'Kaya Botanicals',
        industry: 'Skincare & Wellness',
        type: 'Online store (D2C)',
        stage: 'Early Stage',
        location: 'Bengaluru',
        monthlyBudget: '25000',
        currentPresence: 'Basic',
        websiteUrl: 'https://kayabotanicals.example.com',
        goals: ['Improve online sales'],
        primaryChallenges: ['Low checkout conversion on mobile'],
        onboardingStep: 7,
        onboardingCompleted: true,
        source: 'onboarding',
      })
      .expect(200);
    const bizId: string = bizSave.body.business.id;

    const guidanceRes = await biz1Agent.get('/api/v1/advisor/guidance').expect(200);
    expect(guidanceRes.body.providerConfigured).toBe(false);
    expect(guidanceRes.body.mode).toBe('DETERMINISTIC_CONTEXT_ENGINE');
    expect(Array.isArray(guidanceRes.body.recommendations)).toBe(true);
    expect(guidanceRes.body.recommendations.length).toBeGreaterThan(0);

    // Non-business role cannot consume Advisor usage; business usage persists & enforces monthly cap
    await pro1.agent
      .post('/api/v1/advisor/usage')
      .set('X-CSRF-Token', pro1.csrf)
      .expect(403);

    const usage1 = await biz1Agent
      .post('/api/v1/advisor/usage')
      .set('X-CSRF-Token', biz1Csrf)
      .expect(201);
    expect(usage1.body.aiUsageCount).toBe(1);
    expect(usage1.body.aiUsageLimit).toBe(10);

    const guidanceAfterUsage = await biz1Agent.get('/api/v1/advisor/guidance').expect(200);
    expect(guidanceAfterUsage.body.aiUsageCount).toBe(1);

    // Exhaust biz2 Free Plan allowance (10/10) and confirm 11th request fails with 429
    for (let i = 1; i <= 10; i += 1) {
      const u = await biz2.agent
        .post('/api/v1/advisor/usage')
        .set('X-CSRF-Token', biz2.csrf)
        .expect(201);
      expect(u.body.aiUsageCount).toBe(i);
    }
    const capped = await biz2.agent
      .post('/api/v1/advisor/usage')
      .set('X-CSRF-Token', biz2.csrf)
      .expect(429);
    expect(capped.body.error.code).toBe('AI_USAGE_LIMIT_REACHED');

    const firstRec = guidanceRes.body.recommendations[0];
    const growthCreate = await biz1Agent
      .post('/api/v1/businesses/me/growth-plan')
      .set('X-CSRF-Token', biz1Csrf)
      .send({
        title: firstRec.title,
        reason: firstRec.reason,
        priority: firstRec.priority,
        origin: 'AI Advisor Recommendation',
        recommendationKey: firstRec.id,
      })
      .expect(201);
    const actionId: string = growthCreate.body.action.id;

    await biz1Agent
      .patch(`/api/v1/businesses/me/growth-plan/${actionId}`)
      .set('X-CSRF-Token', biz1Csrf)
      .send({ status: 'Completed' })
      .expect(200);

    const metricRes = await biz1Agent
      .post('/api/v1/businesses/me/metrics')
      .set('X-CSRF-Token', biz1Csrf)
      .send({ label: 'Monthly Repeat Buyers', value: '22%', source: 'Manual store report' })
      .expect(201);
    expect(metricRes.body.kpis.some((k: any) => k.label === 'Monthly Repeat Buyers')).toBe(true);
    expect(metricRes.body.summary.integrationsConfigured).toBe(false);
    expect(metricRes.body.summary.growthDone).toBe(1);

    // 3. Billing tier persistence + Admin manual ledger entry + strict admin guard
    await biz1Agent.get('/api/v1/admin/billing').expect(403);

    const bilInit = await biz1Agent.get('/api/v1/billing/me').expect(200);
    expect(bilInit.body.subscription.planId).toBe('free');
    expect(bilInit.body.subscription.paymentGatewayConfigured).toBe(false);

    const bilUpd = await biz1Agent
      .post('/api/v1/billing/me/plan')
      .set('X-CSRF-Token', biz1Csrf)
      .send({ planId: 'growth' })
      .expect(201);
    expect(bilUpd.body.subscription.planId).toBe('growth');
    expect(bilUpd.body.subscription.aiUsageLimit).toBe(100);

    const adminBilRec = await request(server)
      .post('/api/v1/admin/billing/records')
      .set('Cookie', admin.cookies)
      .set('X-CSRF-Token', admin.csrf)
      .send({
        businessId: bizId,
        planId: 'growth',
        description: 'Manual Growth Pro offline invoice recorded',
        amountInr: 1499,
        referenceCode: `INV-${ts}`,
      })
      .expect(201);
    expect(adminBilRec.body.records.some((r: any) => r.referenceCode === `INV-${ts}`)).toBe(true);

    // 4. Master Plan inquiry -> Admin assigns Expert 1 -> Conversation provisioned -> Isolation checks
    const inqRes = await biz1Agent
      .post('/api/v1/master-plan/inquiries')
      .set('X-CSRF-Token', biz1Csrf)
      .send({
        focusOption: 'ongoing',
        businessGoal: 'Scale online conversion & packaging rollout',
        preferredStart: 'Within 7 days',
        message: 'Looking for weekly coordination with store design and creatives.',
      })
      .expect(201);
    const inquiryId: string = inqRes.body.inquiries[0].id;
    expect(inqRes.body.inquiries[0].status).toBe('NEW');

    const assignRes = await request(server)
      .post(`/api/v1/admin/master-plan/inquiries/${inquiryId}/assign`)
      .set('Cookie', admin.cookies)
      .set('X-CSRF-Token', admin.csrf)
      .send({
        expertUserId: expert1.userId,
        serviceFocus: 'Ongoing Conversion Coordination',
        nextDueItem: 'Kickoff roadmap call',
        nextDueDate: 'Friday 4:00 PM',
      })
      .expect(201);
    expect(assignRes.body.engagements.length).toBeGreaterThan(0);

    // Expert 1 sees client & conversation; Expert 2 (unassigned) sees nothing & gets 403 on write
    const exp1Clients = await request(server)
      .get('/api/v1/expert/clients')
      .set('Cookie', expert1.cookies)
      .expect(200);
    const assignedEngagement = exp1Clients.body.clients.find(
      (c: any) => c.businessName === 'Kaya Botanicals'
    );
    expect(assignedEngagement).toBeDefined();
    expect(assignedEngagement.conversationId).toBeTruthy();

    const exp2Clients = await request(server)
      .get('/api/v1/expert/clients')
      .set('Cookie', expert2.cookies)
      .expect(200);
    expect(exp2Clients.body.clients.some((c: any) => c.id === assignedEngagement.id)).toBe(false);

    await request(server)
      .post(`/api/v1/expert/clients/${assignedEngagement.id}/reports`)
      .set('Cookie', expert2.cookies)
      .set('X-CSRF-Token', expert2.csrf)
      .send({
        title: 'Unauthorized Report Attempt',
        mode: 'Online call',
        summary: 'Should be blocked by ownership check',
      })
      .expect(403);

    await request(server)
      .post(`/api/v1/expert/clients/${assignedEngagement.id}/reports`)
      .set('Cookie', expert1.cookies)
      .set('X-CSRF-Token', expert1.csrf)
      .send({
        title: 'Kickoff Alignment Session',
        mode: 'Online call',
        summary: 'Reviewed product page layout and packaging milestones.',
        nextStep: 'Share homepage wireframe',
      })
      .expect(201);

    const scopeRes = await request(server)
      .post(`/api/v1/expert/clients/${assignedEngagement.id}/scope-changes`)
      .set('Cookie', expert1.cookies)
      .set('X-CSRF-Token', expert1.csrf)
      .send({
        title: 'Add 2 email automation flows',
        reason: 'Requested post-purchase retention sequence',
        impact: '+3 days',
      })
      .expect(201);
    const expScopeChangeId: string = scopeRes.body.scopeChanges[0].id;

    // Business sees Expert report & scope change, approves scope change, and messages Expert
    const mpAfter = await biz1Agent.get('/api/v1/master-plan/me').expect(200);
    expect(mpAfter.body.engagement.reports.length).toBe(1);
    expect(mpAfter.body.engagement.scopeChanges[0].status).toBe('Pending review');

    const mpDecided = await biz1Agent
      .post(`/api/v1/master-plan/scope-changes/${expScopeChangeId}/decide`)
      .set('X-CSRF-Token', biz1Csrf)
      .send({ decision: 'APPROVED', decisionNote: 'Approved for this sprint' })
      .expect(201);
    expect(mpDecided.body.engagement.scopeChanges[0].status).toBe('Approved');

    await biz1Agent
      .post(`/api/v1/conversations/${assignedEngagement.conversationId}/messages`)
      .set('X-CSRF-Token', biz1Csrf)
      .send({ body: 'Thanks for the kickoff summary!' })
      .expect(201);

    const expMsgs = await request(server)
      .get(`/api/v1/conversations/${assignedEngagement.conversationId}/messages`)
      .set('Cookie', expert1.cookies)
      .expect(200);
    expect(expMsgs.body.messages.some((m: any) => m.text === 'Thanks for the kickoff summary!')).toBe(
      true
    );

    // 5. Support Ticket isolation & Admin reply/resolution
    const tktRes = await biz1Agent
      .post('/api/v1/support/tickets')
      .set('X-CSRF-Token', biz1Csrf)
      .send({
        subject: 'Question on billing reference',
        category: 'Plans & Billing',
        message: 'Can you confirm our invoice reference number?',
      })
      .expect(201);
    const ticketId: string = tktRes.body.ticket.id;

    await biz2.agent
      .post(`/api/v1/support/tickets/${ticketId}/messages`)
      .set('X-CSRF-Token', biz2.csrf)
      .send({ body: 'Cross-tenant snooping should fail' })
      .expect(403);

    const adminTktReply = await request(server)
      .post(`/api/v1/admin/support/tickets/${ticketId}/reply`)
      .set('Cookie', admin.cookies)
      .set('X-CSRF-Token', admin.csrf)
      .send({ body: 'Confirmed and updated on your ledger.', status: 'RESOLVED' })
      .expect(201);
    expect(adminTktReply.body.ticket.status).toBe('Resolved');

    // 6. Approve Freelancer -> Create Project -> Scope Change + Dispute + Moderation Action Unpublish
    await pro1.agent
      .patch('/api/v1/freelancers/me')
      .set('X-CSRF-Token', pro1.csrf)
      .send({
        headline: 'Conversion Designer',
        bio: 'Improves mobile storefronts for D2C brands.',
        location: 'Mumbai',
        skills: ['Figma', 'Shopify'],
        experienceYears: 4,
      })
      .expect(200);
    const proSvc = await pro1.agent
      .put('/api/v1/freelancers/me/services')
      .set('X-CSRF-Token', pro1.csrf)
      .send({
        services: [
          {
            categoryIdOrSlug: 'website-development',
            pricingModel: 'Project',
            rateAmount: 20000,
            isPrimary: true,
          },
        ],
      })
      .expect(200);
    const proProfileId: string = proSvc.body.freelancer.id;

    await pro1.agent
      .post('/api/v1/freelancers/me/verification/submit')
      .set('X-CSRF-Token', pro1.csrf)
      .send({ identityDocType: 'PAN Card', portfolioLink: 'https://example.com/kaya-design' })
      .expect(201);

    await request(server)
      .post(`/api/v1/admin/verifications/${proProfileId}/approve`)
      .set('Cookie', admin.cookies)
      .set('X-CSRF-Token', admin.csrf)
      .send({
        reason: 'Portfolio & identity verified for Prompt 3 integration test.',
        identityVerified: true,
        workSamplesVerified: true,
        certificationsVerified: false,
      })
      .expect(201);

    // Business creates hiring request -> Freelancer accepts -> Project active
    const hirRes = await biz1Agent
      .post('/api/v1/hiring-requests')
      .set('X-CSRF-Token', biz1Csrf)
      .send({
        freelancerId: proProfileId,
        projectTitle: 'Storefront Mobile Redesign',
        scopeRequirements: 'Redesign mobile product page & cart drawer',
        budget: 20000,
        pricingModel: 'Project',
        timeline: '2 Weeks',
      })
      .expect(201);
    const hiringRequestId: string = hirRes.body.request.id;

    await pro1.agent
      .post(`/api/v1/hiring-requests/${hiringRequestId}/accept`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({ version: 1 })
      .expect(201);

    const prjList = await biz1Agent.get('/api/v1/projects').expect(200);
    const projectId: string = prjList.body.projects[0].id;

    // Business with active open project MUST be blocked from closing account!
    await biz1Agent
      .post('/api/v1/auth/me/close')
      .set('X-CSRF-Token', biz1Csrf)
      .send({ confirmation: 'DELETE' })
      .expect(400);

    // Project scope change request -> Freelancer approves
    const prjCr = await biz1Agent
      .post(`/api/v1/projects/${projectId}/change-requests`)
      .set('X-CSRF-Token', biz1Csrf)
      .send({
        title: 'Include mobile sticky bar',
        reason: 'Improves add-to-cart visibility on small screens',
        impact: 'No extra cost',
      })
      .expect(201);
    const crId: string = prjCr.body.project.changeRequests[0].id;

    const prjCrDecide = await pro1.agent
      .post(`/api/v1/projects/${projectId}/change-requests/${crId}/decide`)
      .set('X-CSRF-Token', pro1.csrf)
      .send({ decision: 'APPROVED', decisionNote: 'Included in step 1' })
      .expect(201);
    expect(prjCrDecide.body.project.changeRequests[0].status).toBe('APPROVED');

    // Dispute filed & resolved by Admin
    const disRes = await biz1Agent
      .post('/api/v1/support/disputes')
      .set('X-CSRF-Token', biz1Csrf)
      .send({
        projectId,
        title: 'Delay on draft turnaround',
        reason: 'Milestone 1 preview missed agreed check-in window.',
        amountInr: 10000,
      })
      .expect(201);
    const disputeId: string = disRes.body.dispute.id;

    const disDecide = await request(server)
      .post(`/api/v1/admin/disputes/${disputeId}/decide`)
      .set('Cookie', admin.cookies)
      .set('X-CSRF-Token', admin.csrf)
      .send({ status: 'RESOLVED', resolutionNote: 'Schedule updated & agreed with both parties.' })
      .expect(201);
    expect(disDecide.body.dispute.status).toBe('Resolved');

    // Moderation flag on Freelancer listing -> Admin takes ACTION_TAKEN -> listing suspended & unpublished
    const flagRes = await biz1Agent
      .post('/api/v1/support/moderation-flags')
      .set('X-CSRF-Token', biz1Csrf)
      .send({
        targetType: 'FREELANCER_PROFILE',
        targetId: proProfileId,
        targetLabel: 'Prompt3 Freelancer One',
        reason: 'Portfolio sample verification discrepancy reported.',
      })
      .expect(201);
    const flagId: string = flagRes.body.flag.id;

    await request(server)
      .post(`/api/v1/admin/moderation/${flagId}/decide`)
      .set('Cookie', admin.cookies)
      .set('X-CSRF-Token', admin.csrf)
      .send({
        decision: 'ACTION_TAKEN',
        decisionNote: 'Listing unpublished pending updated proof of work.',
      })
      .expect(201);

    const mktAfterMod = await biz1Agent.get('/api/v1/marketplace/freelancers').expect(200);
    expect(mktAfterMod.body.freelancers.some((f: any) => f.id === proProfileId)).toBe(false);
  });
});
