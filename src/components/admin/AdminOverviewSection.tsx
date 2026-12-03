import React from 'react';
import {
  ShieldCheck,
  Users,
  Tag,
  ClipboardList,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  UserPlus,
  HelpCircle,
  Scale,
  ShieldAlert,
  Crown,
  Sparkles,
} from 'lucide-react';
import type {
  AdminAuditLog,
  AdminStats,
  AdminUserSummary,
  FreelancerProfile,
  ServiceCategory,
} from '../../types';
import { StatusBadge } from '../ui';

interface Props {
  freelancers: FreelancerProfile[];
  categories: ServiceCategory[];
  usersData: AdminUserSummary[];
  auditLogs: AdminAuditLog[];
  statsData: AdminStats | null;
  openSupportCount?: number;
  openDisputesCount?: number;
  openModerationCount?: number;
  pendingMasterPlanCount?: number;
  onNavigate: (view: string, extra?: Record<string, unknown>) => void;
  onInspectApplicant: (freelancerId: string) => void;
}

const isQueueAttention = (f: FreelancerProfile) => {
  const raw = f.rawVerificationStatus;
  if (raw) return raw === 'SUBMITTED' || raw === 'UNDER_REVIEW' || raw === 'CHANGES_REQUESTED';
  return f.verificationStatus === 'Under review' || f.verificationStatus === 'Changes requested';
};

const formatAuditLabel = (action: string) => {
  const known: Record<string, { label: string; dot: string }> = {
    AUTH_LOGIN_SUCCEEDED: { label: 'Account sign-in succeeded', dot: 'bg-brand' },
    AUTH_REGISTER_SUCCEEDED: { label: 'New account registered', dot: 'bg-status-success' },
    AUTH_LOGOUT: { label: 'Account signed out', dot: 'bg-slate-400' },
    FREELANCER_APPROVED: { label: 'Freelancer approved & published', dot: 'bg-status-success' },
    FREELANCER_VERIFICATION_UNDER_REVIEW: {
      label: 'Verification moved under review',
      dot: 'bg-brand',
    },
    FREELANCER_CHANGES_REQUESTED: { label: 'Verification changes requested', dot: 'bg-status-warning' },
    FREELANCER_VERIFICATION_REJECTED: { label: 'Verification rejected', dot: 'bg-status-error' },
    FREELANCER_VERIFICATION_SUSPENDED: {
      label: 'Freelancer listing suspended',
      dot: 'bg-status-error',
    },
    USER_SUSPENDED: { label: 'User account suspended', dot: 'bg-status-error' },
    USER_REACTIVATED: { label: 'User account reactivated', dot: 'bg-status-success' },
    STAFF_INVITED: { label: 'Staff invitation issued', dot: 'bg-brand' },
    CATEGORY_CREATED: { label: 'Service category added', dot: 'bg-brand' },
    CATEGORY_TOGGLED: { label: 'Service category status updated', dot: 'bg-status-warning' },
  };

  if (known[action]) return known[action];
  const readable = action
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
  return { label: readable || 'Platform event', dot: 'bg-brand' };
};

const formatAuditTimestamp = (timestamp: string) => {
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return timestamp;
  const now = new Date();
  const isToday =
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getDate() === now.getDate();
  const timeStr = parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (isToday) return `Today, ${timeStr}`;
  const dateStr = parsed.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${dateStr}, ${timeStr}`;
};

export const AdminOverviewSection: React.FC<Props> = ({
  freelancers,
  categories,
  usersData,
  auditLogs,
  statsData,
  openSupportCount,
  openDisputesCount,
  openModerationCount,
  pendingMasterPlanCount,
  onNavigate,
  onInspectApplicant,
}) => {
  const attentionProfiles = freelancers.filter(isQueueAttention);
  const draftCount = statsData
    ? statsData.draftProfiles
    : freelancers.filter((f) => f.rawVerificationStatus === 'DRAFT' || f.verificationStatus === 'Pending').length;
  const approvedCount = statsData
    ? statsData.approvedProfiles
    : freelancers.filter((f) => f.verificationStatus === 'Approved').length;
  const rejectedOrSuspendedCount = statsData
    ? statsData.rejectedProfiles + statsData.suspendedProfiles
    : freelancers.filter(
        (f) => f.verificationStatus === 'Rejected' || f.verificationStatus === 'Suspended'
      ).length;
  const pendingCount = statsData ? statsData.pendingReviewQueue : attentionProfiles.length;
  const totalUsersCount = statsData ? statsData.totalUsers : usersData.length;
  const activeCategoriesCount = statsData
    ? statsData.activeCategories
    : categories.filter((c) => !c.retired).length;

  const supportOpen = openSupportCount ?? statsData?.openSupportTickets ?? 0;
  const disputesOpen = openDisputesCount ?? statsData?.openDisputes ?? 0;
  const moderationOpen = openModerationCount ?? statsData?.openModerationFlags ?? 0;
  const masterPlanLeads = pendingMasterPlanCount ?? statsData?.masterPlanInquiries ?? 0;
  const activeEngagements = statsData?.activeMasterPlanEngagements ?? 0;

  const totalPipelineProfiles = Math.max(
    1,
    pendingCount + approvedCount + draftCount + rejectedOrSuspendedCount
  );

  const statCards = [
    {
      label: 'Ready for Review',
      value: pendingCount,
      detail: `${draftCount} unsubmitted draft(s) in onboarding`,
      icon: <ShieldCheck className="w-4 h-4 text-verify" />,
      tint: 'bg-verify-tint',
      onClick: () => onNavigate('admin-verification'),
    },
    {
      label: 'Approved & Listed',
      value: approvedCount,
      detail: `${activeCategoriesCount} active marketplace categories`,
      icon: <CheckCircle2 className="w-4 h-4 text-status-success" />,
      tint: 'bg-status-successtint',
      onClick: () => onNavigate('admin-marketplace'),
    },
    {
      label: 'Registered Accounts',
      value: totalUsersCount,
      detail: statsData
        ? `${statsData.businessUsers} business • ${statsData.freelancerUsers} freelancer • ${statsData.staffUsers} staff`
        : 'Platform accounts',
      icon: <Users className="w-4 h-4 text-brand" />,
      tint: 'bg-status-infotint',
      onClick: () => onNavigate('admin-users'),
    },
    {
      label: 'Projects & Managed Work',
      value: (statsData?.activeProjects ?? 0) + activeEngagements,
      detail: `${statsData?.activeHiringRequests ?? 0} hiring request(s) • ${activeEngagements} Master Plan`,
      icon: <FolderKanban className="w-4 h-4 text-ai" />,
      tint: 'bg-ai-tint',
      onClick: () => onNavigate('admin-master-plan'),
    },
  ];

  const queueItems = [
    {
      label: 'Support Tickets',
      sublabel: 'Open & in-progress user requests',
      count: supportOpen,
      icon: <HelpCircle className="w-4 h-4 text-brand" />,
      tone: supportOpen > 0 ? 'info' : 'neutral',
      view: 'admin-support',
    },
    {
      label: 'Project Disputes',
      sublabel: 'Active client/freelancer escalations',
      count: disputesOpen,
      icon: <Scale className="w-4 h-4 text-status-warning" />,
      tone: disputesOpen > 0 ? 'warning' : 'neutral',
      view: 'admin-disputes',
    },
    {
      label: 'Moderation Flags',
      sublabel: 'Reported profiles or listings',
      count: moderationOpen,
      icon: <ShieldAlert className="w-4 h-4 text-status-error" />,
      tone: moderationOpen > 0 ? 'error' : 'neutral',
      view: 'admin-moderation',
    },
    {
      label: 'Master Plan Leads',
      sublabel: 'Consultations awaiting Expert assignment',
      count: masterPlanLeads,
      icon: <Crown className="w-4 h-4 text-amber-600" />,
      tone: masterPlanLeads > 0 ? 'warning' : 'neutral',
      view: 'admin-master-plan',
    },
  ] as const;

  const pipelineSegments = [
    {
      label: 'Approved',
      count: approvedCount,
      color: 'bg-status-success',
      dot: 'bg-status-success',
    },
    {
      label: 'In Review Queue',
      count: pendingCount,
      color: 'bg-brand',
      dot: 'bg-brand',
    },
    {
      label: 'Unsubmitted Drafts',
      count: draftCount,
      color: 'bg-slate-300',
      dot: 'bg-slate-400',
    },
    {
      label: 'Rejected / Suspended',
      count: rejectedOrSuspendedCount,
      color: 'bg-status-error/80',
      dot: 'bg-status-error',
    },
  ];

  return (
    <div data-screen-id="ADMIN-01" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Platform Overview</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">
            Operations Dashboard
          </h1>
          <p className="text-sm text-sectext max-w-2xl">
            Real-time view of verification submissions, user accounts, governance queues, and recorded audit events.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('admin-verification')}
            className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover active:scale-[0.98] rounded-lg inline-flex items-center gap-1.5 shadow-subtle transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verification Queue ({pendingCount})</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin-staff')}
            className="px-4 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg active:scale-[0.98] border border-line rounded-lg inline-flex items-center gap-1.5 transition-all"
          >
            <UserPlus className="w-4 h-4 text-brand" />
            <span>Staff Management</span>
          </button>
        </div>
      </div>

      {/* Key Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={card.onClick}
            className="bg-surface rounded-xl border border-line p-5 text-left shadow-subtle hover:border-brand/35 hover:shadow-card active:scale-[0.99] transition-all group"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-sectext">{card.label}</span>
              <span className={`w-8 h-8 rounded-lg ${card.tint} flex items-center justify-center shrink-0`}>
                {card.icon}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl font-bold text-bodytext tabular-nums tracking-tight">
                {card.value}
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-sectext/50 group-hover:text-brand group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-sectext mt-1.5 truncate">{card.detail}</p>
          </button>
        ))}
      </div>

      {/* Row 1: Priority Verification Queue + Governance Queues (balanced height) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-surface rounded-xl border border-line shadow-subtle overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-verify" />
              <h2 className="text-sm font-semibold text-bodytext">
                Submitted Verification Applications ({attentionProfiles.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin-verification')}
              className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {attentionProfiles.length === 0 ? (
            <div className="flex-1 px-6 py-10 flex flex-col items-center justify-center text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-status-success mx-auto" />
              <p className="text-sm font-semibold text-bodytext">All submitted reviews are clear</p>
              <p className="text-xs text-sectext max-w-md mx-auto">
                {draftCount > 0
                  ? `${draftCount} freelancer profile(s) are currently in Draft status and will appear here once submitted.`
                  : 'New freelancer verification submissions appear here automatically for inspection and approval.'}
              </p>
              {draftCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin-verification')}
                  className="mt-2 px-3.5 py-1.5 text-xs font-semibold text-brand bg-status-infotint rounded-lg hover:bg-brand/15 transition-colors"
                >
                  Inspect verification statuses
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-line flex-1">
              {attentionProfiles.slice(0, 5).map((f) => (
                <div
                  key={f.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-page/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={f.avatar}
                      alt={f.name}
                      className="w-10 h-10 rounded-full object-cover border border-line shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm font-semibold text-bodytext truncate">
                          {f.name}
                        </strong>
                        <StatusBadge
                          label={f.verificationStatus}
                          tone={f.verificationStatus === 'Changes requested' ? 'warning' : 'info'}
                        />
                      </div>
                      <p className="text-xs text-sectext truncate mt-0.5">
                        {f.headline} • {f.portfolio.length} portfolio •{' '}
                        {f.submittedAt
                          ? `Submitted ${new Date(f.submittedAt).toLocaleDateString()}`
                          : 'Submitted'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectApplicant(f.id)}
                    className="px-3.5 h-8 text-xs font-semibold text-white bg-brand hover:bg-brand-hover active:scale-[0.98] rounded-lg shrink-0 self-start sm:self-center transition-all"
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-surface rounded-xl border border-line shadow-subtle overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-2 shrink-0">
            <h2 className="text-sm font-semibold text-bodytext">Operations &amp; Trust Queues</h2>
            <span className="text-[11px] font-medium text-sectext tabular-nums">
              {supportOpen + disputesOpen + moderationOpen + masterPlanLeads} open total
            </span>
          </div>
          <div className="divide-y divide-line flex-1 flex flex-col justify-between">
            {queueItems.map((q) => (
              <button
                key={q.view}
                type="button"
                onClick={() => onNavigate(q.view)}
                className="w-full px-5 py-3.5 flex-1 flex items-center justify-between gap-3 text-left hover:bg-page/70 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-page border border-line flex items-center justify-center shrink-0">
                    {q.icon}
                  </span>
                  <div className="min-w-0">
                    <strong className="text-xs font-semibold text-bodytext block">
                      {q.label}
                    </strong>
                    <span className="text-[11px] text-sectext truncate block">{q.sublabel}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge label={String(q.count)} tone={q.tone} />
                  <ArrowRight className="w-3.5 h-3.5 text-sectext/50 group-hover:text-brand group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Row 2: Pipeline & System Status + Wide Recent Activities (eliminates L-shape) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 bg-surface rounded-xl border border-line p-5 shadow-subtle flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-bodytext">
                  Verification Pipeline &amp; Status
                </h2>
                <p className="text-xs text-sectext mt-0.5">
                  Profile progression and runtime configuration
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('admin-analytics')}
                className="text-xs font-semibold text-brand hover:underline shrink-0"
              >
                Insights
              </button>
            </div>

            <div className="h-2.5 w-full rounded-full bg-secbg overflow-hidden flex">
              {pipelineSegments.map((seg) => {
                const pct = (seg.count / totalPipelineProfiles) * 100;
                if (pct <= 0) return null;
                return (
                  <div
                    key={seg.label}
                    className={`${seg.color} h-full transition-all duration-300`}
                    style={{ width: `${pct}%` }}
                    title={`${seg.label}: ${seg.count}`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {pipelineSegments.map((seg) => (
                <div key={seg.label} className="px-3 py-2 bg-page rounded-lg border border-line flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sectext min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${seg.dot}`} />
                    <span className="truncate">{seg.label}</span>
                  </span>
                  <strong className="text-sm font-bold text-bodytext tabular-nums shrink-0">
                    {seg.count}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-line space-y-2.5 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('admin-ai')}
              className="w-full p-3 bg-page hover:bg-secbg/70 rounded-lg border border-line flex items-center justify-between gap-2 text-left transition-colors"
            >
              <div className="min-w-0 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-ai shrink-0" />
                <div className="min-w-0">
                  <strong className="text-bodytext block">AI Advisor Mode</strong>
                  <span className="text-sectext truncate block">
                    {statsData?.aiProviderConfigured
                      ? 'External LLM provider key active'
                      : 'Deterministic profile engine'}
                  </span>
                </div>
              </div>
              <StatusBadge
                label={statsData?.aiProviderConfigured ? 'Live AI' : 'Deterministic'}
                tone="ai"
              />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('admin-categories')}
              className="w-full p-3 bg-page hover:bg-secbg/70 rounded-lg border border-line flex items-center justify-between gap-2 text-left transition-colors"
            >
              <div className="min-w-0 flex items-center gap-2.5">
                <Tag className="w-4 h-4 text-brand shrink-0" />
                <div className="min-w-0">
                  <strong className="text-bodytext block">Service Catalog &amp; Ledger</strong>
                  <span className="text-sectext truncate block">
                    {activeCategoriesCount} active categories • {statsData?.billingRecordsCount ?? 0} ledger entries
                  </span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-sectext shrink-0" />
            </button>
          </div>
        </section>

        <section className="lg:col-span-7 bg-surface rounded-xl border border-line shadow-subtle overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <ClipboardList className="w-4 h-4 text-brand shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-bodytext">Recent Activities</h2>
                <p className="text-[11px] text-sectext truncate">
                  Latest recorded authentication, moderation, and administrative actions
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin-audit')}
              className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>Full audit log</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {auditLogs.length === 0 ? (
            <div className="flex-1 px-6 py-10 flex items-center justify-center">
              <p className="text-xs text-sectext text-center">No audit events recorded yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-line flex-1">
              {auditLogs.slice(0, 6).map((log) => {
                const formatted = formatAuditLabel(log.action);
                return (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => onNavigate('admin-audit')}
                    className="w-full px-5 py-3 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 hover:bg-page/70 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 sm:mt-0 ${formatted.dot}`} />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-bodytext">
                            {formatted.label}
                          </span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-page border border-line text-sectext">
                            {log.action}
                          </span>
                        </div>
                        <p className="text-[11px] text-sectext truncate">
                          By <strong className="text-bodytext font-medium">{log.actor}</strong> •{' '}
                          <span className="capitalize">{log.targetType}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-sectext shrink-0 tabular-nums pl-5 sm:pl-0">
                      {formatAuditTimestamp(log.timestamp)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {auditLogs.length > 0 && (
            <div className="mt-auto px-5 py-2.5 border-t border-line bg-page/50 flex items-center justify-between gap-2 text-[11px] text-sectext">
              <span>
                Showing latest {Math.min(auditLogs.length, 6)} of {auditLogs.length} audit events
              </span>
              <button
                type="button"
                onClick={() => onNavigate('admin-audit')}
                className="font-semibold text-brand hover:underline"
              >
                Inspect details
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
