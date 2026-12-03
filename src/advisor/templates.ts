import type { BusinessProfile } from '../types';
import { calculateStartupBudgetAllocation, formatINR, parseBudgetFromProfileString } from './calculations';
import type { AdvisorResponseSection } from './types';

export interface ProfileSummaryContext {
  businessName: string;
  industry: string;
  businessType: string;
  stage: string;
  location: string;
  targetAudience: string;
  primaryGoal: string;
  primaryChallenge: string;
  budgetAmount: number | null;
  budgetLabel: string;
  hasProfileData: boolean;
}

export function extractProfileContext(profile: BusinessProfile): ProfileSummaryContext {
  const businessName = profile.name?.trim() || '';
  const industry = profile.industry?.trim() || '';
  const businessType = profile.type?.trim() || '';
  const stage = profile.stage || 'Early Stage';
  const location = profile.location?.trim() || '';
  const targetAudience = profile.targetAudience?.trim() || '';
  const primaryGoal = profile.goals?.[0]?.trim() || '';
  const primaryChallenge = profile.primaryChallenges?.[0]?.trim() || '';
  const budgetAmount = parseBudgetFromProfileString(profile.monthlyBudget);
  const budgetLabel = budgetAmount
    ? formatINR(budgetAmount)
    : profile.monthlyBudget?.trim() || '';

  const hasProfileData = Boolean(
    businessName || industry || targetAudience || primaryGoal || primaryChallenge || budgetLabel
  );

  return {
    businessName,
    industry,
    businessType,
    stage,
    location,
    targetAudience,
    primaryGoal,
    primaryChallenge,
    budgetAmount,
    budgetLabel,
    hasProfileData,
  };
}

export function buildProfileBasisSection(ctx: ProfileSummaryContext): AdvisorResponseSection | null {
  if (!ctx.hasProfileData) return null;
  const facts: string[] = [];
  if (ctx.businessName) facts.push(`Business: ${ctx.businessName}`);
  if (ctx.industry || ctx.businessType) {
    facts.push(`Category: ${[ctx.businessType, ctx.industry].filter(Boolean).join(' • ')}`);
  }
  facts.push(`Stage: ${ctx.stage}${ctx.location ? ` (${ctx.location})` : ''}`);
  if (ctx.targetAudience) facts.push(`Saved audience: ${ctx.targetAudience}`);
  if (ctx.budgetLabel) facts.push(`Saved budget: ${ctx.budgetLabel}`);
  if (ctx.primaryChallenge) facts.push(`Main challenge: ${ctx.primaryChallenge}`);

  return {
    title: 'From Your Saved Business Profile',
    kind: 'profile',
    items: facts,
  };
}

export interface BusinessPlanInput {
  offerSummary?: string;
  budgetAmount?: number | null;
  customerSummary?: string;
}

export function generateBusinessPlanSections(
  profile: BusinessProfile,
  input: BusinessPlanInput = {}
): { summaryText: string; sections: AdvisorResponseSection[]; assumptionsNote: string } {
  const ctx = extractProfileContext(profile);
  const name = ctx.businessName || 'Your Business';
  const sector = ctx.industry || ctx.businessType || input.offerSummary || 'Digital & Service Commerce';
  const offer = input.offerSummary || ctx.primaryGoal || `Core products and services in ${sector}`;
  const customers =
    input.customerSummary ||
    ctx.targetAudience ||
    'Value-conscious local and online buyers seeking clear solutions (assumption — refine with real interviews)';
  const monthlyBudget = input.budgetAmount ?? ctx.budgetAmount ?? 25000;
  const budgetSplit = calculateStartupBudgetAllocation(monthlyBudget);

  const sections: AdvisorResponseSection[] = [];
  const profileSection = buildProfileBasisSection(ctx);
  if (profileSection) sections.push(profileSection);

  sections.push(
    {
      title: '1. Business Overview & Core Objectives',
      kind: 'guidance',
      body: `${name} operates in ${sector} (${ctx.stage}${ctx.location ? `, ${ctx.location}` : ''}) focused on ${offer}.`,
      items: [
        `Primary objective: ${ctx.primaryGoal || 'Acquire first repeatable customer cohort while keeping unit economics positive'}`,
        `Operational priority: Address "${ctx.primaryChallenge || 'predictable lead generation and smooth buyer onboarding'}"`,
        'Focus on measurable milestones rather than broad expansion in Month 1',
      ],
    },
    {
      title: '2. Core Services / Product Offer & Target Customers',
      kind: 'guidance',
      items: [
        `Core offer: Package 1 clear entry service/product plus 1 higher-value recurring or bundled tier`,
        `Target customers: ${customers}`,
        'Value proposition: Solve a clear buyer pain point with transparent pricing and fast turnaround',
      ],
    },
    {
      title: '3. Estimated Revenue Model & Startup Cost Split',
      kind: 'estimate',
      items: [
        'Primary revenue stream: Direct service packages or product orders priced above delivery cost + overhead',
        'Secondary stream (estimate): Repeat retainer, maintenance plan, or bundle upsell for existing customers',
        ...budgetSplit.items.map(
          (i) => `${i.label}: ${formatINR(i.amount)} (${i.percentage}%) — ${i.purpose}`
        ),
      ],
    },
    {
      title: '4. Marketing Strategy & 30-Day Action Plan',
      kind: 'guidance',
      items: [
        'Week 1: Finalize 1 core offer, pricing sheet, and clean storefront / landing page',
        'Week 2: Publish proof assets (3 work samples or product demos) and reach out to 20 warm leads',
        'Week 3: Launch focused marketing on 1–2 channels where target buyers already search',
        'Week 4: Review conversion feedback, refine pricing/copy, and lock repeatable follow-up habits',
      ],
    }
  );

  return {
    summaryText: `Here is a structured business plan tailored for ${name}. Profile details are reused where saved, and financial/operational splits are labelled as estimates.`,
    sections,
    assumptionsNote:
      'Financial splits (based on ' +
      formatINR(monthlyBudget) +
      ') and timelines are planning estimates, not guaranteed revenue or customer outcomes.',
  };
}

export interface MarketingPlanInput {
  offerOrFocus?: string;
  monthlyBudget?: number | null;
}

export function generateMarketingPlanSections(
  profile: BusinessProfile,
  input: MarketingPlanInput = {}
): { summaryText: string; sections: AdvisorResponseSection[]; assumptionsNote: string } {
  const ctx = extractProfileContext(profile);
  const name = ctx.businessName || 'your business';
  const focus = input.offerOrFocus || ctx.primaryGoal || ctx.industry || 'core services and products';
  const audience =
    ctx.targetAudience || 'High-intent local and online buyers looking for reliable solutions';
  const budget = input.monthlyBudget ?? ctx.budgetAmount ?? 15000;

  const contentBudget = Math.round(budget * 0.35);
  const paidOrBoostBudget = Math.round(budget * 0.4);
  const toolingAndTesting = budget - contentBudget - paidOrBoostBudget;

  const sections: AdvisorResponseSection[] = [];
  const profileSection = buildProfileBasisSection(ctx);
  if (profileSection) sections.push(profileSection);

  sections.push(
    {
      title: '1. Objectives & Target Audience',
      kind: 'guidance',
      items: [
        `Objective: Generate qualified inquiries and conversions for ${focus}`,
        `Target audience: ${audience}`,
        `Key trust blocker to solve: "${ctx.primaryChallenge || 'Communicating clear value quickly'}"`,
      ],
    },
    {
      title: '2. Recommended Channels & Content Ideas',
      kind: 'guidance',
      items: [
        'Search & Storefront (High intent): Optimize landing headline, pricing clarity, and contact CTA',
        'Instagram / LinkedIn (Discovery): Share 2 before-and-after proof posts, 1 short explainer video, and 1 buyer FAQ post weekly',
        'Direct Referral & Follow-up: Ask satisfied customers for short testimonials and repeat offers',
      ],
    },
    {
      title: '3. Estimated Monthly Budget Allocation',
      kind: 'estimate',
      metrics: [
        { label: 'Total Working Budget', value: formatINR(budget), note: 'Monthly planning base' },
        { label: 'Creative & Content', value: formatINR(contentBudget), note: '35% estimated split' },
        { label: 'Targeted Promotion', value: formatINR(paidOrBoostBudget), note: '40% estimated split' },
        { label: 'Testing & Tools', value: formatINR(toolingAndTesting), note: '25% reserve' },
      ],
    },
    {
      title: '4. Weekly Execution Schedule',
      kind: 'guidance',
      items: [
        'Week 1: Audit landing/offer page + prepare 4 core visuals and clear inquiry form',
        'Week 2: Publish 3 educational/proof posts + message 15 past contacts or leads',
        'Week 3: Run small test promotion on your top-performing message and track clicks/inquiries',
        'Week 4: Pause low-performing creatives and double down on the best inquiry channel',
      ],
    }
  );

  return {
    summaryText: `Here is a focused marketing plan for ${name} built around your saved context and a ${formatINR(budget)}/month planning budget.`,
    sections,
    assumptionsNote:
      'Channel splits assume an illustrative ' +
      formatINR(budget) +
      ' monthly budget; ad results depend on offer quality, targeting, and landing-page conversion.',
  };
}

export interface FreelancerProposalInput {
  projectTopic?: string;
  budgetAmount?: number | null;
  timelineText?: string;
}

export function generateFreelancerProposalSections(
  profile: BusinessProfile,
  input: FreelancerProposalInput = {}
): { summaryText: string; sections: AdvisorResponseSection[]; assumptionsNote: string } {
  const ctx = extractProfileContext(profile);
  const projectTopic =
    input.projectTopic ||
    (ctx.industry ? `${ctx.industry} Website & Growth Deliverable` : 'Client Project Delivery Package');
  const budget = input.budgetAmount ?? 25000;
  const timeline = input.timelineText || '2–3 weeks (3 structured milestones)';

  const milestone1 = Math.round(budget * 0.3);
  const milestone2 = Math.round(budget * 0.4);
  const milestone3 = budget - milestone1 - milestone2;

  const sections: AdvisorResponseSection[] = [
    {
      title: '1. Project Description & Client Requirements',
      kind: 'guidance',
      body: `Proposed engagement for "${projectTopic}" focused on delivering measurable, review-ready outcomes without scope ambiguity.`,
      items: [
        'Client requirements: Discovery brief, brand/content inputs, primary point of contact, and feedback turnaround within 48 hours',
        'Communication rhythm: Kickoff call, mid-milestone preview links, and final handoff documentation',
      ],
    },
    {
      title: '2. Deliverables & Acceptance Criteria',
      kind: 'guidance',
      items: [
        'Milestone 1 — Scope, Wireframe / Concept Draft (1 revision round included)',
        'Milestone 2 — Core Build / Execution Deliverables ready for staging review',
        'Milestone 3 — Final QA Polish, Handoff Guide, and source/asset delivery',
      ],
    },
    {
      title: '3. Suggested Budget & Milestone Schedule (Illustrative)',
      kind: 'estimate',
      metrics: [
        { label: 'Proposed Total Fee', value: formatINR(budget), note: 'User/sample project total' },
        { label: 'Timeline', value: timeline, note: 'Estimated window' },
        { label: 'Milestone 1 (30%)', value: formatINR(milestone1), note: 'Kickoff & draft' },
        { label: 'Milestone 2 (40%)', value: formatINR(milestone2), note: 'Core delivery' },
        { label: 'Milestone 3 (30%)', value: formatINR(milestone3), note: 'Final sign-off' },
      ],
    },
  ];

  return {
    summaryText: `Here is a structured Freelancer Proposal template for "${projectTopic}". Adjust deliverable line items and fee before sending.`,
    sections,
    assumptionsNote:
      'Budget (' +
      formatINR(budget) +
      ') and 30/40/30 milestone split are template estimates; confirm actual scope and revision limits in writing before starting.',
  };
}
