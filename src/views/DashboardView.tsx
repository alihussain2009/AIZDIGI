import React from 'react';
import {
  Sparkles,
  ArrowRight,
  Compass,
  FolderKanban,
  ChevronRight,
  Crown,
  MessageSquare,
  ShoppingBag,
} from 'lucide-react';
import type {
  BusinessProfile,
  AIRecommendation,
  GrowthAction,
  Project,
  KPIMetric,
  NotificationItem,
} from '../types';
import { PageHeader, StatusBadge } from '../components/ui';

interface Props {
  profile: BusinessProfile;
  recommendations: AIRecommendation[];
  growthActions: GrowthAction[];
  projects: Project[];
  kpis: KPIMetric[];
  notifications: NotificationItem[];
  onNavigate: (view: string, extra?: any) => void;
  onAcceptRecommendation: (rec: AIRecommendation) => void;
  onFindProfessionals: (serviceCategoryId?: string) => void;
}

export const DashboardView: React.FC<Props> = ({
  profile,
  recommendations,
  growthActions,
  projects,
  kpis,
  onNavigate,
  onAcceptRecommendation,
  onFindProfessionals,
}) => {
  const activeProjects = projects.filter((p) => p.status === 'Active');
  const topRecommendations = recommendations.filter((r) => r.status === 'New').slice(0, 3);
  const nextBestAction = topRecommendations[0];
  const completedActionsCount = growthActions.filter((a) => a.status === 'Completed').length;
  const actionProgress =
    growthActions.length > 0 ? Math.round((completedActionsCount / growthActions.length) * 100) : 0;

  return (
    <div data-screen-id="BUS-03" className="max-w-7xl mx-auto py-7 sm:py-8 px-4 sm:px-6 lg:px-8 space-y-7">
      {/* 1. Workspace Header */}
      <PageHeader
        eyebrow={`${profile.type || profile.industry || 'Business workspace'}${
          profile.location ? ` • ${profile.location}` : ''
        }`}
        title={profile.name ? `Welcome back, ${profile.name}` : 'Welcome to your workspace'}
        subtitle={`Current focus: ${profile.primaryChallenges[0] || 'Grow your online sales'}`}
        screenId="BUS-03"
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="px-4 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line hover:border-lineinput/60 rounded-lg transition-all duration-150 active:scale-[0.98]"
            >
              Edit business profile
            </button>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="px-4 h-9 text-xs font-semibold text-ai bg-ai-tint hover:bg-ai/15 border border-ai/25 rounded-lg transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI Advisor</span>
            </button>
          </>
        }
      />

      {/* 2. Calm Business Readiness & Performance Strip */}
      <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle hover:shadow-card transition-shadow duration-200">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 divide-y lg:divide-y-0 lg:divide-x divide-line">
          <div className="flex items-center gap-4 lg:pr-7 shrink-0">
            <div className="w-13 h-13 rounded-full border-[3px] border-brand/20 border-t-brand flex items-center justify-center text-sm font-bold text-brand tabular-nums shrink-0 bg-status-infotint/40">
              {profile.completeness}%
            </div>
            <div className="space-y-0.5">
              <span className="text-xs font-medium text-sectext block">Business readiness</span>
              <p className="text-sm font-semibold text-bodytext tabular-nums">
                {completedActionsCount} of {growthActions.length} steps completed
              </p>
            </div>
          </div>

          <div className="pt-5 lg:pt-0 lg:px-7 flex-1 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {kpis.slice(0, 3).map((kpi) => (
              <div key={kpi.id} className="space-y-1 min-w-0">
                <span className="text-xs font-medium text-sectext block truncate">{kpi.label}</span>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-xl font-bold text-bodytext tracking-tight tabular-nums">
                    {kpi.value}
                  </span>
                  <span className="text-xs font-medium text-sectext truncate">{kpi.change}</span>
                </div>
                <span className="text-[11px] text-sectext/80 block truncate">{kpi.source}</span>
              </div>
            ))}
          </div>

          <div className="pt-5 lg:pt-0 lg:pl-7 shrink-0 flex items-center justify-start lg:justify-end">
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="px-3.5 py-2 text-xs font-semibold text-brand bg-page hover:bg-status-infotint border border-line hover:border-brand/30 rounded-lg transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-1 group"
            >
              <span>See analytics</span>
              <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Main 12-Column Split: Primary 8 + Secondary 4 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        {/* Left 8 Columns: Primary Actions & Work */}
        <div className="lg:col-span-8 space-y-6">
          {/* Primary Focus Suggestion */}
          {nextBestAction && (
            <section className="bg-surface rounded-xl border border-ai/30 border-l-4 border-l-ai p-6 sm:p-7 shadow-subtle hover:shadow-card transition-shadow duration-200 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ai">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Recommended next step</span>
                </span>
                <StatusBadge
                  label={`${nextBestAction.priority} priority`}
                  tone={nextBestAction.priority === 'High' ? 'error' : 'warning'}
                />
              </div>

              <div className="space-y-2">
                <h2 className="text-lg sm:text-xl font-semibold text-bodytext tracking-tight leading-snug">
                  {nextBestAction.title}
                </h2>
                <p className="text-sm text-sectext leading-relaxed max-w-2xl">
                  {nextBestAction.reason}
                </p>
              </div>

              <div className="pt-5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {nextBestAction.serviceCategoryName ? (
                  <p className="text-xs text-sectext">
                    Suggested service:{' '}
                    <span className="font-semibold text-bodytext">
                      {nextBestAction.serviceCategoryName}
                    </span>
                  </p>
                ) : (
                  <span />
                )}

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {nextBestAction.serviceCategoryId && (
                    <button
                      type="button"
                      onClick={() => onFindProfessionals(nextBestAction.serviceCategoryId)}
                      className="px-4 h-10 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line hover:border-lineinput/60 rounded-lg transition-all duration-150 active:scale-[0.98]"
                    >
                      Find a professional
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onAcceptRecommendation(nextBestAction)}
                    className="px-5 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover active:bg-brand-active rounded-lg transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-1.5 shadow-subtle group"
                  >
                    <span>Add to Growth Plan</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Growth Plan Summary */}
          <section className="bg-surface rounded-xl border border-line shadow-subtle hover:shadow-card transition-shadow duration-200 overflow-hidden">
            <div className="px-6 py-4.5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-status-infotint text-brand flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-bodytext">Your Growth Plan</h3>
                  <p className="text-xs text-sectext tabular-nums mt-0.5">
                    {actionProgress}% complete across {growthActions.length} steps
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('growth-plan')}
                className="text-xs font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1 shrink-0 group transition-colors self-start sm:self-center"
              >
                <span>Open Growth Plan</span>
                <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>

            <div className="divide-y divide-line">
              {growthActions.slice(0, 4).map((act, idx) => (
                <div
                  key={act.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-page/70 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-secbg text-xs font-semibold text-sectext flex items-center justify-center shrink-0 tabular-nums mt-0.5 sm:mt-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <h4 className="text-sm font-medium text-bodytext truncate">{act.title}</h4>
                      <span className="text-xs text-sectext block truncate">
                        {act.serviceCategoryName || 'General planning'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <StatusBadge
                      label={act.status}
                      tone={
                        act.status === 'Completed'
                          ? 'success'
                          : act.status === 'In progress'
                          ? 'info'
                          : 'neutral'
                      }
                    />
                    <button
                      type="button"
                      onClick={() => onNavigate('growth-plan')}
                      className="px-2.5 py-1 text-xs font-medium text-brand hover:bg-status-infotint rounded-md transition-colors"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Active Projects */}
          <section className="bg-surface rounded-xl border border-line shadow-subtle hover:shadow-card transition-shadow duration-200 overflow-hidden">
            <div className="px-6 py-4.5 border-b border-line flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-status-infotint text-brand flex items-center justify-center shrink-0">
                  <FolderKanban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-bodytext">
                    Active Projects ({activeProjects.length})
                  </h3>
                  <p className="text-xs text-sectext mt-0.5">Current work and deliverables</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('project')}
                className="text-xs font-semibold text-brand hover:text-brand-hover inline-flex items-center gap-1 shrink-0 group transition-colors"
              >
                <span>All projects</span>
                <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>

            {activeProjects.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-2.5">
                <p className="text-sm text-sectext">You don’t have any active projects right now.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Find a professional to start a project
                </button>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {activeProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-page/70 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-sm font-semibold text-bodytext">{proj.title}</span>
                        <span className="text-xs text-sectext bg-secbg px-2.5 py-0.5 rounded-md font-medium">
                          {proj.serviceCategory}
                        </span>
                      </div>
                      <p className="text-xs text-sectext">
                        With <strong className="text-bodytext font-medium">{proj.freelancerName}</strong> •{' '}
                        {proj.milestones.some((m) => m.status === 'Delivered')
                          ? 'Deliverable ready for review'
                          : 'Work in progress'}
                      </p>
                    </div>

                    <div className="flex items-center gap-5 shrink-0">
                      <div className="text-right">
                        <div className="text-xs font-semibold text-bodytext tabular-nums">
                          {proj.progressPercentage}% done
                        </div>
                        <div className="w-24 h-2 bg-secbg rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full bg-brand rounded-full transition-all duration-300"
                            style={{ width: `${proj.progressPercentage}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('project', { params: { id: proj.id } })}
                        className="px-4 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line hover:border-lineinput/60 rounded-lg transition-all duration-150 active:scale-[0.98]"
                      >
                        Open project
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 Columns: Supporting Suggestions, Shortcuts & Master Plan */}
        <div className="lg:col-span-4 space-y-6">
          {/* More AI Suggestions */}
          <section className="bg-surface rounded-xl border border-line p-6 shadow-subtle hover:shadow-card transition-shadow duration-200 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <h3 className="text-sm font-semibold text-bodytext flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-ai" />
                <span>More suggestions</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('advisor')}
                className="text-xs font-semibold text-brand hover:underline"
              >
                Open Advisor
              </button>
            </div>

            {topRecommendations.slice(1).length === 0 ? (
              <p className="text-xs text-sectext py-2 leading-relaxed">
                All current suggestions have been reviewed. Ask the AI Advisor for new ideas anytime.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {topRecommendations.slice(1).map((rec) => (
                  <div key={rec.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                    <h4 className="text-sm font-semibold text-bodytext leading-snug">
                      {rec.title}
                    </h4>
                    <p className="text-xs text-sectext leading-relaxed line-clamp-2">
                      {rec.reason}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      {rec.serviceCategoryId && (
                        <button
                          type="button"
                          onClick={() => onFindProfessionals(rec.serviceCategoryId)}
                          className="px-3 py-1.5 text-xs font-medium text-sectext hover:text-bodytext bg-page hover:bg-secbg border border-line rounded-lg transition-all duration-150 active:scale-[0.98]"
                        >
                          Find talent
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAcceptRecommendation(rec)}
                        className="px-3 py-1.5 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg transition-all duration-150 active:scale-[0.98]"
                      >
                        Add to plan
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quick Shortcuts */}
          <section className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-3.5">
            <h3 className="text-sm font-semibold text-bodytext">Quick actions</h3>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="w-full px-4 py-3 text-left text-xs font-medium text-bodytext bg-page hover:bg-secbg rounded-lg border border-line hover:border-brand/40 flex items-center justify-between transition-all duration-150 active:scale-[0.99] group"
              >
                <span className="flex items-center gap-2.5">
                  <ShoppingBag className="w-4 h-4 text-brand shrink-0" />
                  <span>Browse verified professionals</span>
                </span>
                <ChevronRight className="w-4 h-4 text-sectext transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('messaging')}
                className="w-full px-4 py-3 text-left text-xs font-medium text-bodytext bg-page hover:bg-secbg rounded-lg border border-line hover:border-brand/40 flex items-center justify-between transition-all duration-150 active:scale-[0.99] group"
              >
                <span className="flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4 text-brand shrink-0" />
                  <span>Open messages</span>
                </span>
                <ChevronRight className="w-4 h-4 text-sectext transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </section>

          {/* Master Plan Callout */}
          <section className="bg-brand-dark text-white rounded-xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Crown className="w-4 h-4" />
              <span>Master Plan</span>
            </div>
            <div className="space-y-1.5">
              <h4 className="text-base font-semibold leading-snug text-white">
                Want help managing everything?
              </h4>
              <p className="text-xs text-white/75 leading-relaxed">
                Pair with an AIZDIGI Growth Expert who coordinates specialists and tracks deliverables for your business.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('master-plan')}
              className="w-full py-2.5 text-xs font-semibold text-brand-dark bg-amber-300 hover:bg-amber-200 rounded-lg transition-all duration-150 active:scale-[0.98]"
            >
              Learn about Master Plan
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
