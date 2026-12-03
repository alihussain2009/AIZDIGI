import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Compass,
  FolderKanban,
  ArrowUpRight,
  Crown,
  Check,
} from 'lucide-react';
import type { ServiceCategory } from '../types';
import { CinematicHero } from '../components/landing/CinematicHero';
import { PublicLayout } from '../components/PublicLayout';

interface Props {
  categories: ServiceCategory[];
  onStartOnboarding: () => void;
  onSelectCategory: (catId: string) => void;
  onNavigate: (view: string, extra?: any) => void;
}

export const PublicLandingView: React.FC<Props> = ({
  categories,
  onStartOnboarding,
  onSelectCategory,
  onNavigate,
}) => {
  const [selectedHomePlan, setSelectedHomePlan] = useState<'free' | 'growth'>('free');

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const primaryDriverIds = ['cat_3', 'cat_1', 'cat_7'];

  const secondaryDirectoryGroups = [
    {
      groupTitle: 'Design & Media',
      categoryIds: ['cat_2', 'cat_4', 'cat_5'],
    },
    {
      groupTitle: 'Content & Social',
      categoryIds: ['cat_8', 'cat_9', 'cat_6'],
    },
    {
      groupTitle: 'Insights & Strategy',
      categoryIds: ['cat_11', 'cat_10', 'cat_12'],
    },
  ];

  return (
    <PublicLayout
      activeView="landing"
      onNavigate={onNavigate}
      onStartOnboarding={onStartOnboarding}
    >
      {/* 1. Hero */}
      <CinematicHero
        onStartOnboarding={onStartOnboarding}
        onNavigate={onNavigate}
        onScrollToSection={scrollToSection}
      />

      {/* 2. How AIZDIGI Works */}
      <section
        id="how-it-works"
        className="relative scroll-mt-16 py-16 sm:py-20 bg-page border-b border-line"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#0C1733]/[0.04] to-transparent pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand block">
                How it works
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-bodytext tracking-tight leading-snug">
                Everything you need to grow your business online.
              </h2>
              <p className="text-base text-sectext leading-relaxed">
                Many business owners know they need to improve sales or reach new customers, but aren’t sure where to start.
              </p>
              <p className="text-sm text-sectext leading-relaxed">
                AIZDIGI guides you through three straightforward steps: understand what matters, choose the right specialist, and keep projects moving.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-line">
              <div className="space-y-2.5 md:px-6 md:first:pl-0">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-status-infotint text-xs font-mono font-semibold text-brand">
                  01
                </span>
                <h3 className="text-base font-semibold text-bodytext">
                  Understand your business
                </h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Answer a few simple questions about your goals, stage, and main challenges.
                </p>
              </div>

              <div className="space-y-2.5 md:px-6">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-status-infotint text-xs font-mono font-semibold text-brand">
                  02
                </span>
                <h3 className="text-base font-semibold text-bodytext">
                  Get a clear plan
                </h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Review focused suggestions from the AI Advisor and add them to your Growth Plan.
                </p>
              </div>

              <div className="space-y-2.5 md:px-6 md:last:pr-0">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-status-infotint text-xs font-mono font-semibold text-brand">
                  03
                </span>
                <h3 className="text-base font-semibold text-bodytext">
                  Hire and track work
                </h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Find verified freelancers, agree on terms together, and review work at each step.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Platform Capabilities: AI Advisor, Marketplace & Projects */}
      <section id="platform" className="scroll-mt-16 py-16 sm:py-20 bg-surface border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand block">
              Inside AIZDIGI
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-bodytext tracking-tight">
              Built for business owners, not tech teams.
            </h2>
            <p className="text-base text-sectext">
              Clear advice, verified specialists, and simple project tracking in one place.
            </p>
          </div>

          {/* Capability 1: AI Advisor & Growth Plan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-ai bg-ai-tint px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Advisor & Growth Plan</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-bodytext">
                Get clear advice on what your business should do next.
              </h3>
              <p className="text-base text-sectext leading-relaxed max-w-xl">
                Ask questions in plain English. The AI Advisor looks at your business stage and goals to suggest practical steps you can follow right away.
              </p>
              <button
                type="button"
                onClick={onStartOnboarding}
                className="text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1.5 group transition-colors duration-150"
              >
                <span>Try the guided setup</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-page p-5 sm:p-6 rounded-xl border border-line hover:border-brand/35 hover:shadow-card transition-all duration-200 space-y-4 shadow-subtle">
                <div className="flex items-center justify-between text-xs border-b border-line pb-3">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ai">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI suggestion
                  </span>
                  <span className="text-status-error bg-status-errortint px-2.5 py-0.5 rounded-full font-medium">
                    High priority
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-semibold text-bodytext">
                    Make your product pages clearer so more visitors buy
                  </h4>
                  <p className="text-xs text-sectext leading-relaxed">
                    Shoppers browse from Instagram but leave before checkout. Clearer photos and simpler mobile buy buttons make ordering easy.
                  </p>
                </div>
                <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                  <span className="text-sectext">Recommended service</span>
                  <span className="font-semibold text-brand">Website Design & Development</span>
                </div>
              </div>
            </div>
          </div>

          {/* Capability 2: Verified Marketplace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 order-2 lg:order-1">
              <div className="bg-page p-5 sm:p-6 rounded-xl border border-line hover:border-verify/40 hover:shadow-card transition-all duration-200 space-y-4 shadow-subtle">
                <div className="flex items-center justify-between text-xs border-b border-line pb-3">
                  <span className="font-medium text-sectext">Verified specialist</span>
                  <span className="inline-flex items-center gap-1 text-verify bg-verify-tint px-2.5 py-0.5 rounded-full font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    ID & work checked
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-semibold text-bodytext">Priya Sharma</h4>
                    <p className="text-xs text-sectext">Website Designer & Developer</p>
                  </div>
                  <span className="text-sm font-semibold text-bodytext tabular-nums">
                    From ₹35,000
                  </span>
                </div>
                <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                  <span className="text-sectext">Bengaluru • Available now</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('services')}
                    className="text-brand font-semibold hover:underline transition-colors"
                  >
                    Browse services
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4 order-1 lg:order-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-verify bg-verify-tint px-3 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Marketplace</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-bodytext">
                Find skilled professionals for your business.
              </h3>
              <p className="text-base text-sectext leading-relaxed max-w-xl">
                Every freelancer listed in the marketplace goes through an identity and portfolio review before appearing in search results.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1.5 group transition-colors duration-150"
              >
                <span>Explore all 12 service categories</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          {/* Capability 3: Clear Milestones */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand bg-status-infotint px-3 py-1 rounded-full">
                <FolderKanban className="w-3.5 h-3.5" />
                <span>Projects & Milestones</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-bodytext">
                Keep work organized from first agreement to final delivery.
              </h3>
              <p className="text-base text-sectext leading-relaxed max-w-xl">
                Both you and your freelancer confirm the scope, price, and timeline before work begins. Review each milestone file in one clean workspace.
              </p>
              <button
                type="button"
                onClick={onStartOnboarding}
                className="text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1.5 group transition-colors duration-150"
              >
                <span>Start your project setup</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-page p-5 sm:p-6 rounded-xl border border-line hover:border-brand/35 hover:shadow-card transition-all duration-200 space-y-3 shadow-subtle">
                <div className="flex items-center justify-between text-xs border-b border-line pb-3">
                  <span className="font-semibold text-bodytext">AuraCraft Online Store</span>
                  <span className="text-brand bg-status-infotint px-2.5 py-0.5 rounded-full font-medium">
                    In progress
                  </span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1">
                    <span className="text-bodytext">Step 1: Store layout preview</span>
                    <span className="text-brand font-medium">Ready for review</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-t border-line">
                    <span className="text-sectext">Step 2: Online store build</span>
                    <span className="text-sectext">Upcoming</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 12 Service Categories */}
      <section id="services" className="scroll-mt-16 py-16 sm:py-20 bg-page border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand block">
                Services
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-bodytext tracking-tight">
                Twelve areas of help for growing businesses.
              </h2>
              <p className="text-sm text-sectext max-w-xl">
                Browse the areas where your business needs support right now.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1 shrink-0 transition-colors"
            >
              <span>View all services</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {primaryDriverIds.map((catId) => {
              const cat = categoryMap.get(catId);
              if (!cat) return null;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    onNavigate('service-detail', { params: { slug: cat.slug } });
                  }}
                  className="text-left bg-surface rounded-xl border border-line hover:border-brand hover:-translate-y-0.5 hover:shadow-card active:translate-y-0 active:scale-[0.99] p-6 transition-all duration-200 flex flex-col justify-between space-y-4 shadow-subtle group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-brand bg-status-infotint px-2.5 py-0.5 rounded-md transition-colors duration-200 group-hover:bg-brand group-hover:text-white">
                        Popular
                      </span>
                      <span className="text-xs text-sectext tabular-nums">
                        {cat.count} specialists
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-bodytext group-hover:text-brand transition-colors duration-200">
                      {cat.name}
                    </h3>
                    <p className="text-sm text-sectext leading-relaxed">{cat.description}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-semibold text-brand">
                    <span>Learn more</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-6 border-t border-line grid grid-cols-1 md:grid-cols-3 gap-8">
            {secondaryDirectoryGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-sectext pb-2 border-b border-line">
                  {group.groupTitle}
                </h4>
                <div className="space-y-2">
                  {group.categoryIds.map((catId) => {
                    const cat = categoryMap.get(catId);
                    if (!cat) return null;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          onSelectCategory(cat.id);
                          onNavigate('service-detail', { params: { slug: cat.slug } });
                        }}
                        className="w-full p-3.5 rounded-xl bg-surface/60 hover:bg-surface border border-line/70 hover:border-brand/50 hover:-translate-y-0.5 hover:shadow-subtle active:translate-y-0 active:scale-[0.99] text-left group flex items-center justify-between gap-3 transition-all duration-200"
                      >
                        <div className="min-w-0">
                          <span className="text-sm font-medium text-bodytext group-hover:text-brand block truncate transition-colors duration-200">
                            {cat.name}
                          </span>
                          <span className="text-xs text-sectext block truncate">
                            {cat.description}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-sectext group-hover:text-brand tabular-nums shrink-0 transition-colors duration-200">
                          <span>{cat.count}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. For Businesses & For Freelancers Split */}
      <section id="for-businesses" className="scroll-mt-16 py-16 sm:py-20 bg-surface border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand">
              Who AIZDIGI serves
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-bodytext tracking-tight">
              Built for clear collaboration.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-7 sm:p-8 rounded-xl bg-page border border-line hover:border-brand/40 hover:shadow-card transition-all duration-200 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <span className="text-xs font-semibold text-brand uppercase tracking-wider">
                  For business owners
                </span>
                <h3 className="text-xl font-bold text-bodytext">
                  Know what to work on and find trusted people to do it.
                </h3>
                <p className="text-sm text-sectext leading-relaxed">
                  Answer a short guided setup, build your Growth Plan, and hire verified specialists with clear milestone deliverables.
                </p>
                <ul className="space-y-2.5 text-sm text-bodytext">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                    <span>Step-by-step advice tailored to your business stage</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                    <span>Verified specialists across 12 business services</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                    <span>Shared terms agreement before work starts</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={onStartOnboarding}
                className="w-fit px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-2"
              >
                <span>Get started free</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="p-7 sm:p-8 rounded-xl bg-brand-dark text-white hover:shadow-elevated transition-shadow duration-200 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <span className="text-xs font-semibold text-blue-300 uppercase tracking-wider">
                  For freelancers
                </span>
                <h3 className="text-xl font-bold text-white">
                  Work with clients who know what they need.
                </h3>
                <p className="text-sm text-white/75 leading-relaxed">
                  Create a verified profile, showcase your best work samples, and receive clear project requests with agreed milestones.
                </p>
                <ul className="space-y-2.5 text-sm text-white/90">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-300 shrink-0" />
                    <span>Clear project briefs and defined expectations</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-300 shrink-0" />
                    <span>Versioned proposal and mutual sign-off workflow</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-300 shrink-0" />
                    <span>Verification badge after staff profile review</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('for-professionals')}
                className="w-fit px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-semibold border border-white/20 transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-2"
              >
                <span>Learn about joining</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Master Plan & Pricing Overview */}
      <section className="py-16 sm:py-20 bg-page border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                <span>Master Plan</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-bodytext tracking-tight">
                Prefer a dedicated team to coordinate the work?
              </h2>
              <p className="text-sm text-sectext leading-relaxed">
                The AIZDIGI Master Plan pairs your business with a dedicated Growth Expert who helps organize your priorities, select specialists, and review work on your behalf.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('master-plan-public')}
                className="text-sm font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1.5 transition-colors"
              >
                <span>See how Master Plan works</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div
                role="button"
                tabIndex={0}
                aria-pressed={selectedHomePlan === 'free'}
                onClick={() => setSelectedHomePlan('free')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedHomePlan('free');
                  }
                }}
                className={`bg-surface rounded-xl border-2 p-6 space-y-4 cursor-pointer transition-all duration-200 text-left outline-none ${
                  selectedHomePlan === 'free'
                    ? 'border-brand ring-2 ring-brand/15 shadow-card'
                    : 'border-line hover:border-brand/40 shadow-subtle'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-sectext">Start free</span>
                    <h3 className="text-lg font-bold text-bodytext mt-0.5">Free Plan</h3>
                    <p className="text-2xl font-bold text-bodytext mt-2 tabular-nums">₹0</p>
                  </div>
                  {selectedHomePlan === 'free' && (
                    <span className="text-[11px] font-semibold text-brand bg-status-infotint px-2.5 py-0.5 rounded-full">
                      Selected
                    </span>
                  )}
                </div>
                <ul className="space-y-2 text-xs text-sectext border-t border-line pt-4">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-status-success shrink-0" />
                    <span>10 AI Advisor questions per month</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-status-success shrink-0" />
                    <span>Browse all 12 service categories</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-status-success shrink-0" />
                    <span>Project & milestone workspace</span>
                  </li>
                </ul>
              </div>

              <div
                role="button"
                tabIndex={0}
                aria-pressed={selectedHomePlan === 'growth'}
                onClick={() => setSelectedHomePlan('growth')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedHomePlan('growth');
                  }
                }}
                className={`bg-surface rounded-xl border-2 p-6 space-y-4 cursor-pointer transition-all duration-200 text-left outline-none ${
                  selectedHomePlan === 'growth'
                    ? 'border-brand ring-2 ring-brand/15 shadow-card'
                    : 'border-line hover:border-brand/40 shadow-subtle'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-brand">Paid plan</span>
                    <h3 className="text-lg font-bold text-bodytext mt-0.5">Growth Pro</h3>
                    <p className="text-sm font-semibold text-sectext mt-2">
                      Provisional pricing — finalized before launch
                    </p>
                  </div>
                  {selectedHomePlan === 'growth' && (
                    <span className="text-[11px] font-semibold text-brand bg-status-infotint px-2.5 py-0.5 rounded-full shrink-0">
                      Selected
                    </span>
                  )}
                </div>
                <ul className="space-y-2 text-xs text-bodytext border-t border-line pt-4">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-brand shrink-0" />
                    <span>Expanded AI Advisor allowance</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-brand shrink-0" />
                    <span>Full analytics & roadmap tools</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-brand shrink-0" />
                    <span>Priority support access</span>
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate('pricing');
                  }}
                  className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                >
                  <span>Compare plans</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Final Call to Action */}
      <section className="py-16 sm:py-20 bg-brand-dark text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-300">
            <Compass className="w-4 h-4" />
            <span>Ready to begin</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Take the guesswork out of your next step.
          </h2>
          <p className="text-sm sm:text-base text-white/75 max-w-lg mx-auto leading-relaxed">
            Set up your business profile in a few minutes and get clear advice you can act on today.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartOnboarding}
              className="px-6 py-3 text-sm font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-2"
            >
              <span>Get started free</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="px-5 py-3 text-sm font-medium text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-lg transition-all duration-150 active:scale-[0.98]"
            >
              Browse services
            </button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
