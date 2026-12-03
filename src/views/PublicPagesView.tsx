import React from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Crown,
  ShieldCheck,
  Sparkles,
  FileCheck,
  ArrowLeft,
  Info,
} from 'lucide-react';
import type { ServiceCategory } from '../types';
import { PublicLayout } from '../components/PublicLayout';

interface Props {
  activeView:
    | 'services'
    | 'service-detail'
    | 'pricing'
    | 'for-professionals'
    | 'master-plan-public'
    | 'legal';
  categories: ServiceCategory[];
  selectedCategorySlug?: string;
  onNavigate: (view: string, extra?: any) => void;
  onStartOnboarding: () => void;
}

export const PublicPagesView: React.FC<Props> = ({
  activeView,
  categories,
  selectedCategorySlug,
  onNavigate,
  onStartOnboarding,
}) => {
  const [selectedPublicPlan, setSelectedPublicPlan] = React.useState<'free' | 'growth'>('free');
  const selectedCategory =
    categories.find((c) => c.slug === selectedCategorySlug || c.id === selectedCategorySlug) ||
    categories[0];

  return (
    <PublicLayout
      activeView={activeView}
      onNavigate={onNavigate}
      onStartOnboarding={onStartOnboarding}
    >
      {/* PUB-02: Services Overview */}
      {activeView === 'services' && (
        <div data-screen-id="PUB-02" className="bg-page py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand">
                Services
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold text-bodytext tracking-tight">
                Find skilled professionals for your business.
              </h1>
              <p className="text-base text-sectext leading-relaxed">
                Explore the 12 service categories available on AIZDIGI. Sign in to view verified freelancer profiles and request quotes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate('service-detail', { params: { slug: cat.slug } })}
                  className="text-left bg-surface rounded-xl border border-line hover:border-brand hover:-translate-y-0.5 hover:shadow-card active:translate-y-0 active:scale-[0.99] p-6 transition-all duration-200 flex flex-col justify-between space-y-4 shadow-subtle group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-bodytext group-hover:text-brand transition-colors duration-200">
                        {cat.name}
                      </h2>
                      <span className="text-xs text-sectext group-hover:text-brand group-hover:border-brand/30 bg-page px-2.5 py-0.5 rounded-full border border-line tabular-nums transition-colors duration-200">
                        {cat.count}
                      </span>
                    </div>
                    <p className="text-sm text-sectext leading-relaxed">{cat.description}</p>
                  </div>
                  <span className="text-xs font-semibold text-brand inline-flex items-center gap-1">
                    <span>See details</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PUB-03: Individual Service Category */}
      {activeView === 'service-detail' && selectedCategory && (
        <div data-screen-id="PUB-03" className="bg-page py-14 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="text-sm font-medium text-sectext hover:text-bodytext inline-flex items-center gap-1.5 transition-colors duration-150 group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>All services</span>
            </button>

            <div className="bg-surface rounded-xl border border-line p-6 sm:p-10 space-y-6 shadow-subtle">
              <div className="space-y-2 border-b border-line pb-6">
                <span className="inline-block text-xs font-medium text-brand bg-status-infotint px-3 py-1 rounded-full">
                  Service category
                </span>
                <h1 className="text-3xl font-bold text-bodytext">{selectedCategory.name}</h1>
                <p className="text-base text-sectext leading-relaxed">
                  {selectedCategory.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                <div className="space-y-2">
                  <h3 className="font-semibold text-bodytext">How hiring works</h3>
                  <ul className="space-y-2 text-sectext">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                      <span>Describe what you need in plain language</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                      <span>Compare verified freelancers by portfolio and rates</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                      <span>Agree on clear milestone steps before work starts</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-page rounded-xl border border-line p-5 space-y-3">
                  <h3 className="font-semibold text-bodytext">Ready to browse specialists?</h3>
                  <p className="text-xs text-sectext leading-relaxed">
                    Create a free business account or sign in to view full freelancer profiles and portfolios in {selectedCategory.name}.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate('register')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg shadow-subtle transition-all duration-150 active:scale-[0.98]"
                    >
                      Create free account
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="px-4 py-2 text-xs font-semibold text-bodytext bg-surface border border-line hover:border-brand/40 hover:bg-secbg rounded-lg transition-all duration-150 active:scale-[0.98]"
                    >
                      Log in
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PUB-04: Public Pricing */}
      {activeView === 'pricing' && (
        <div data-screen-id="PUB-04" className="bg-page py-14 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand">
                Plans
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold text-bodytext tracking-tight">
                Simple plans that grow with your business.
              </h1>
              <p className="text-base text-sectext">
                Start free with the AI Advisor and marketplace access. Upgrade when you need more guidance and analytics.
              </p>
              <div className="p-3 bg-surface rounded-xl border border-line text-xs text-sectext inline-flex items-center gap-2 text-left">
                <Info className="w-4 h-4 text-brand shrink-0" />
                <span>
                  Paid plan pricing and usage quotas are provisional for V1 demonstration and may be adjusted before billing launches.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div
                role="button"
                tabIndex={0}
                aria-pressed={selectedPublicPlan === 'free'}
                onClick={() => setSelectedPublicPlan('free')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedPublicPlan('free');
                  }
                }}
                className={`bg-surface rounded-xl border-2 p-7 flex flex-col justify-between space-y-6 cursor-pointer transition-all duration-200 outline-none ${
                  selectedPublicPlan === 'free'
                    ? 'border-brand ring-2 ring-brand/15 shadow-card'
                    : 'border-line hover:border-brand/40 shadow-subtle'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-bold text-bodytext">Free Plan</h2>
                    {selectedPublicPlan === 'free' && (
                      <span className="text-xs font-semibold text-brand bg-status-infotint px-2.5 py-0.5 rounded-full">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-sectext mt-1">
                    Good for exploring priorities and hiring verified freelancers.
                  </p>
                  <div className="pt-3 border-t border-line">
                    <span className="text-3xl font-bold text-bodytext tabular-nums">₹0</span>
                    <span className="text-xs text-sectext ml-2">Free to start</span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-bodytext pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-status-success shrink-0" />
                      <span>10 AI Advisor questions per month</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-status-success shrink-0" />
                      <span>Browse all 12 service categories</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-status-success shrink-0" />
                      <span>Send hiring requests and review terms</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-status-success shrink-0" />
                      <span>Project and milestone workspace</span>
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate('register');
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg transition-all duration-150 active:scale-[0.98]"
                >
                  Start with Free Plan
                </button>
              </div>

              <div
                role="button"
                tabIndex={0}
                aria-pressed={selectedPublicPlan === 'growth'}
                onClick={() => setSelectedPublicPlan('growth')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedPublicPlan('growth');
                  }
                }}
                className={`bg-surface rounded-xl border-2 p-7 flex flex-col justify-between space-y-6 cursor-pointer transition-all duration-200 outline-none ${
                  selectedPublicPlan === 'growth'
                    ? 'border-brand ring-2 ring-brand/15 shadow-card'
                    : 'border-line hover:border-brand/40 shadow-subtle'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-bold text-bodytext">Growth Pro</h2>
                    <span className="text-xs font-semibold text-brand bg-status-infotint px-2.5 py-0.5 rounded-full">
                      {selectedPublicPlan === 'growth' ? 'Selected' : 'Paid plan'}
                    </span>
                  </div>
                  <p className="text-sm text-sectext">
                    Built for active businesses needing ongoing guidance and deeper insights.
                  </p>
                  <div className="pt-3 border-t border-line">
                    <span className="text-lg font-bold text-bodytext">
                      Pricing configurable (provisional)
                    </span>
                    <p className="text-xs text-sectext mt-0.5">
                      Sample demo rate shown inside workspace: ₹1,499/mo
                    </p>
                  </div>
                  <ul className="space-y-2.5 text-sm text-bodytext pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-brand shrink-0" />
                      <span>Higher monthly AI Advisor allowance</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-brand shrink-0" />
                      <span>Full Growth Plan organization and tracking</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-brand shrink-0" />
                      <span>Expanded business analytics views</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-brand shrink-0" />
                      <span>Priority support for active projects</span>
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate('register');
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg transition-all duration-150 active:scale-[0.98]"
                >
                  Create account to explore
                </button>
              </div>
            </div>

            <div className="bg-brand-dark text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <Crown className="w-4 h-4" />
                  <span>Need hands-on coordination?</span>
                </div>
                <h3 className="text-lg font-bold">Explore AIZDIGI Master Plan</h3>
                <p className="text-sm text-white/75 max-w-xl">
                  Work with an assigned AIZDIGI Growth Expert who coordinates your specialists and reviews progress with you.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('master-plan-public')}
                className="px-5 py-2.5 text-sm font-semibold text-brand-dark bg-amber-300 hover:bg-amber-200 rounded-lg shrink-0 transition-colors"
              >
                Learn more
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PUB-05: For Professionals */}
      {activeView === 'for-professionals' && (
        <div data-screen-id="PUB-05" className="bg-page py-14 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="bg-brand-dark text-white rounded-xl p-8 sm:p-12 space-y-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-300 bg-white/10 px-3 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>For freelancers & specialists</span>
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-2xl">
                Connect with serious business owners ready to hire.
              </h1>
              <p className="text-base text-white/80 max-w-2xl leading-relaxed">
                Spend less time chasing unclear leads. Business clients on AIZDIGI define what they want, agree on terms before starting, and review work at each milestone.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg shadow-subtle transition-all duration-150 active:scale-[0.98]"
                >
                  Apply as a freelancer
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-lg transition-all duration-150 active:scale-[0.98]"
                >
                  Sign in to workspace
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-surface rounded-xl border border-line hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-card transition-all duration-200 p-6 space-y-2 shadow-subtle">
                <Sparkles className="w-5 h-5 text-brand" />
                <h3 className="text-base font-semibold text-bodytext">Clear project briefs</h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Clients arrive after organizing their goals, so requests include scope, budget, and timeline expectations.
                </p>
              </div>
              <div className="bg-surface rounded-xl border border-line hover:border-verify/40 hover:-translate-y-0.5 hover:shadow-card transition-all duration-200 p-6 space-y-2 shadow-subtle">
                <ShieldCheck className="w-5 h-5 text-verify" />
                <h3 className="text-base font-semibold text-bodytext">Trusted verification</h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Once your identity and portfolio pass staff review, your profile displays a verified badge to clients.
                </p>
              </div>
              <div className="bg-surface rounded-xl border border-line hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-card transition-all duration-200 p-6 space-y-2 shadow-subtle">
                <FileCheck className="w-5 h-5 text-brand" />
                <h3 className="text-base font-semibold text-bodytext">Shared agreements</h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Review requests, propose changes, and start work only after both sides accept the same terms.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MASTER-01: Public Master Plan Overview */}
      {activeView === 'master-plan-public' && (
        <div data-screen-id="MASTER-01" className="bg-page py-14 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="bg-brand-dark text-white rounded-xl p-8 sm:p-12 space-y-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 bg-white/10 px-3 py-1 rounded-full">
                <Crown className="w-3.5 h-3.5" />
                <span>AIZDIGI Master Plan</span>
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-2xl">
                Managed growth support with a dedicated AIZDIGI expert.
              </h1>
              <p className="text-base text-white/80 max-w-2xl leading-relaxed">
                Short on time to manage multiple freelancers yourself? Through the Master Plan, an AIZDIGI Growth Expert coordinates priorities, helps select specialists, and tracks deliverables with you.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-6 py-3 text-sm font-semibold text-brand-dark bg-amber-300 hover:bg-amber-200 rounded-lg shadow-subtle transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-2 group"
              >
                <span>Request a Master Plan consultation</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-surface rounded-xl border border-line hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-card transition-all duration-200 p-6 space-y-2 shadow-subtle">
                <span className="text-xs font-mono font-semibold text-brand">Step 01</span>
                <h3 className="text-base font-semibold text-bodytext">Share your goals</h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Submit a short consultation request describing what your business wants to achieve.
                </p>
              </div>
              <div className="bg-surface rounded-xl border border-line hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-card transition-all duration-200 p-6 space-y-2 shadow-subtle">
                <span className="text-xs font-mono font-semibold text-brand">Step 02</span>
                <h3 className="text-base font-semibold text-bodytext">Align on scope</h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Our team prepares a tailored plan and pairs you with a Growth Expert.
                </p>
              </div>
              <div className="bg-surface rounded-xl border border-line hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-card transition-all duration-200 p-6 space-y-2 shadow-subtle">
                <span className="text-xs font-mono font-semibold text-brand">Step 03</span>
                <h3 className="text-base font-semibold text-bodytext">Regular progress reviews</h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Your expert coordinates specialist work and shares clear meeting notes and progress updates.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PUB-06: Terms & Privacy */}
      {activeView === 'legal' && (
        <div data-screen-id="PUB-06" className="bg-page py-14 sm:py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <div className="bg-surface rounded-xl border border-line p-6 sm:p-10 space-y-6 shadow-subtle">
              <div className="space-y-2 border-b border-line pb-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-sectext">
                  Legal & privacy
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-bodytext">
                  Terms of Use & Privacy Summary
                </h1>
                <p className="text-sm text-sectext">
                  How accounts, projects, and data work across the AIZDIGI platform.
                </p>
              </div>

              <div className="space-y-4 text-sm text-sectext leading-relaxed">
                <div>
                  <h2 className="font-semibold text-bodytext mb-1">1. Separate account roles</h2>
                  <p>
                    Business owners and freelancers choose their account role when signing up. Staff and Expert accounts are created by invitation only.
                  </p>
                </div>
                <div>
                  <h2 className="font-semibold text-bodytext mb-1">2. Shared project agreements</h2>
                  <p>
                    A project begins only after both the business client and the freelancer accept the exact same proposal terms. Any changes create a new proposal version for mutual review.
                  </p>
                </div>
                <div>
                  <h2 className="font-semibold text-bodytext mb-1">3. AI Advisor guidance</h2>
                  <p>
                    AI suggestions are meant for business planning and decision support only. They do not replace professional legal, tax, or financial advice.
                  </p>
                </div>
                <div>
                  <h2 className="font-semibold text-bodytext mb-1">4. Freelancer verification</h2>
                  <p>
                    Only freelancers approved through identity and work sample checks appear in the public business marketplace.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
