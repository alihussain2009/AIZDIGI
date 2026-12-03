import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Crown,
  HelpCircle,
  MessageSquare,
  Plus,
  Repeat,
  Scale,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Store,
  Tag,
  UserCheck,
  Wallet,
} from 'lucide-react';
import type {
  AdminBillingOverview,
  AdminMasterPlanOverview,
  AdminStats,
  DisputeCase,
  FreelancerProfile,
  ModerationFlagItem,
  ServiceCategory,
  SupportTicket,
} from '../../types';
import { PLAN_ENTITLEMENTS } from '../../data/mockData';
import { EmptyState, ModalShell, StatusBadge } from '../ui';

const InfoBanner: React.FC<{ title: string; badge?: string }> = ({
  title,
  badge = 'Live MySQL Sync',
}) => (
  <div className="p-3.5 bg-page rounded-xl border border-line flex flex-wrap items-center justify-between gap-2 text-xs">
    <span className="text-sectext">{title}</span>
    <span className="px-2.5 py-0.5 rounded-full font-medium bg-secbg text-sectext border border-line">
      {badge}
    </span>
  </div>
);

export const AdminModerationSection: React.FC<{
  flags: ModerationFlagItem[];
  busyId: string | null;
  onDecideFlag: (
    flagId: string,
    decision: 'DISMISSED' | 'ACTION_TAKEN',
    decisionNote: string
  ) => Promise<void>;
}> = ({ flags, busyId, onDecideFlag }) => {
  const [decisionTarget, setDecisionTarget] = useState<{
    flag: ModerationFlagItem;
    decision: 'DISMISSED' | 'ACTION_TAKEN';
  } | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'ACTION_TAKEN' | 'DISMISSED'>('ALL');
  const [search, setSearch] = useState('');
  const [note, setNote] = useState('');
  const [modalError, setModalError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTarget) return;
    if (note.trim().length < 5) {
      setModalError('Please enter a moderation decision note (at least 5 characters).');
      return;
    }
    setModalError('');
    try {
      await onDecideFlag(decisionTarget.flag.id, decisionTarget.decision, note.trim());
      setDecisionTarget(null);
      setNote('');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to save moderation decision.');
    }
  };

  const openCount = flags.filter((f) => f.status === 'OPEN').length;
  const actionTakenCount = flags.filter((f) => f.status === 'ACTION_TAKEN').length;
  const dismissedCount = flags.filter((f) => f.status === 'DISMISSED').length;

  const filteredFlags = useMemo(() => {
    const q = search.trim().toLowerCase();
    return flags.filter((f) => {
      if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.targetLabel.toLowerCase().includes(q) ||
        f.reason.toLowerCase().includes(q) ||
        f.reporterName.toLowerCase().includes(q) ||
        f.reporterEmail.toLowerCase().includes(q)
      );
    });
  }, [flags, statusFilter, search]);

  return (
    <div data-screen-id="ADMIN-07" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Marketplace Governance</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">Content Moderation</h1>
          <p className="text-sm text-sectext max-w-2xl">
            Review flagged profiles, portfolio items, and listings against AIZDIGI trust standards.
          </p>
        </div>
        <div className="text-xs text-sectext tabular-nums">
          Total flags: <strong className="text-bodytext">{flags.length}</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
          <span className="text-xs text-sectext block">Open Queue</span>
          <strong className="text-2xl font-bold text-status-warning tabular-nums mt-1 block">
            {openCount}
          </strong>
        </div>
        <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
          <span className="text-xs text-sectext block">Actions Enforced</span>
          <strong className="text-2xl font-bold text-status-error tabular-nums mt-1 block">
            {actionTakenCount}
          </strong>
        </div>
        <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
          <span className="text-xs text-sectext block">Dismissed Flags</span>
          <strong className="text-2xl font-bold text-bodytext tabular-nums mt-1 block">
            {dismissedCount}
          </strong>
        </div>
      </div>

      <InfoBanner
        title="Flags submitted by users persist in MySQL. Choosing Suspend Listing immediately hides the freelancer profile from Marketplace discovery."
        badge={`${openCount} open flag(s)`}
      />

      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search flagged listing, reason, or reporter..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs overflow-x-auto scrollbar-none">
          {(
            [
              { id: 'ALL', label: `All (${flags.length})` },
              { id: 'OPEN', label: `Open (${openCount})` },
              { id: 'ACTION_TAKEN', label: `Action Taken (${actionTakenCount})` },
              { id: 'DISMISSED', label: `Dismissed (${dismissedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-medium shrink-0 transition-colors ${
                statusFilter === tab.id
                  ? 'bg-status-infotint text-brand font-semibold'
                  : 'text-sectext hover:text-bodytext hover:bg-secbg'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-surface rounded-xl border border-line overflow-hidden shadow-subtle">
        <div className="px-5 py-4 border-b border-line flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-status-warning" />
          <h2 className="text-sm font-semibold text-bodytext">
            Moderation Flags ({filteredFlags.length})
          </h2>
        </div>

        {filteredFlags.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-7 h-7 text-status-success mx-auto" />
            <h3 className="text-sm font-semibold text-bodytext">Moderation Queue Clear</h3>
            <p className="text-xs text-sectext max-w-md mx-auto">
              {flags.length === 0
                ? 'No reported profiles or items are currently awaiting moderation review.'
                : 'No flags match your current filter selection.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {filteredFlags.map((flag) => {
              const isOpen = flag.status === 'OPEN';
              const busy = busyId === flag.id;
              return (
                <div
                  key={flag.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm text-bodytext">{flag.targetLabel}</strong>
                      <StatusBadge
                        label={flag.status.replace('_', ' ')}
                        tone={
                          flag.status === 'ACTION_TAKEN'
                            ? 'error'
                            : flag.status === 'DISMISSED'
                              ? 'neutral'
                              : 'warning'
                        }
                      />
                    </div>
                    <p className="text-sectext">{flag.reason}</p>
                    <span className="text-sectext block">
                      Reported by {flag.reporterName} ({flag.reporterEmail}) •{' '}
                      {new Date(flag.createdAt).toLocaleString()}
                    </span>
                    {flag.decisionNote && (
                      <p className="text-bodytext font-medium pt-1">
                        Decision note: {flag.decisionNote}
                      </p>
                    )}
                  </div>

                  {isOpen && (
                    <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setModalError('');
                          setNote('');
                          setDecisionTarget({ flag, decision: 'DISMISSED' });
                        }}
                        className="px-3.5 h-9 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg disabled:opacity-50"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setModalError('');
                          setNote('');
                          setDecisionTarget({ flag, decision: 'ACTION_TAKEN' });
                        }}
                        className="px-3.5 h-9 text-xs font-semibold text-white bg-status-error hover:bg-red-800 rounded-lg disabled:opacity-50"
                      >
                        {flag.targetType === 'FREELANCER_PROFILE'
                          ? 'Suspend Listing'
                          : 'Take Action'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {decisionTarget && (
        <ModalShell
          title={
            decisionTarget.decision === 'ACTION_TAKEN'
              ? `Take Moderation Action: ${decisionTarget.flag.targetLabel}`
              : `Dismiss Flag: ${decisionTarget.flag.targetLabel}`
          }
          subtitle="Decision notes are recorded immutably in the Admin Audit Log."
          onClose={() => {
            setModalError('');
            setDecisionTarget(null);
          }}
          maxWidth="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-status-errortint text-status-error border border-status-error/25 rounded-lg font-medium"
              >
                {modalError}
              </div>
            )}
            <textarea
              required
              minLength={5}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Write decision rationale (min 5 characters)..."
              className="w-full p-3 bg-page border border-lineinput/60 rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setDecisionTarget(null)}
                className="px-4 py-2 font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === decisionTarget.flag.id}
                className={`px-4 py-2 font-semibold text-white rounded-lg disabled:opacity-50 ${
                  decisionTarget.decision === 'ACTION_TAKEN'
                    ? 'bg-status-error hover:bg-red-800'
                    : 'bg-brand hover:bg-brand-hover'
                }`}
              >
                Confirm
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

export const AdminMarketplaceActivitySection: React.FC<{
  freelancers: FreelancerProfile[];
  statsData: AdminStats | null;
  onInspectApplicant: (id: string) => void;
}> = ({ freelancers, statsData, onInspectApplicant }) => {
  const [search, setSearch] = useState('');
  const listed = useMemo(
    () => freelancers.filter((f) => f.verificationStatus === 'Approved'),
    [freelancers]
  );

  const filteredListed = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return listed;
    return listed.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.headline.toLowerCase().includes(q) ||
        f.categories.some((c) => c.toLowerCase().includes(q)) ||
        f.location.toLowerCase().includes(q)
    );
  }, [listed, search]);

  return (
    <div data-screen-id="ADMIN-11" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Marketplace</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">
            Marketplace Activity
          </h1>
          <p className="text-sm text-sectext max-w-2xl">
            Live visibility of approved freelancers eligible for Business discovery and current engagement counts.
          </p>
        </div>
        <span className="text-xs text-sectext tabular-nums">
          Live listings: <strong className="text-bodytext">{listed.length}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface rounded-xl border border-line p-5 shadow-subtle">
          <span className="text-xs text-sectext block">Published Professionals</span>
          <strong className="text-2xl font-bold text-verify tabular-nums mt-1 block">
            {listed.length}
          </strong>
        </div>
        <div className="bg-surface rounded-xl border border-line p-5 shadow-subtle">
          <span className="text-xs text-sectext block">Hiring Requests Recorded</span>
          <strong className="text-2xl font-bold text-brand tabular-nums mt-1 block">
            {statsData?.activeHiringRequests ?? 0}
          </strong>
        </div>
        <div className="bg-surface rounded-xl border border-line p-5 shadow-subtle">
          <span className="text-xs text-sectext block">Active Projects Recorded</span>
          <strong className="text-2xl font-bold text-bodytext tabular-nums mt-1 block">
            {statsData?.activeProjects ?? 0}
          </strong>
        </div>
      </div>

      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search approved professionals by name, specialty, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>
      </div>

      <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center gap-2">
          <Store className="w-4 h-4 text-verify" />
          <h2 className="text-sm font-semibold text-bodytext">
            Approved &amp; Listed Marketplace Professionals ({filteredListed.length})
          </h2>
        </div>

        {filteredListed.length === 0 ? (
          <p className="px-5 py-10 text-xs text-sectext text-center">
            {listed.length === 0
              ? 'No freelancers are currently approved and listed in the marketplace.'
              : 'No listed professionals match your search.'}
          </p>
        ) : (
          <div className="divide-y divide-line">
            {filteredListed.map((f) => (
              <div
                key={f.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-page/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={f.avatar}
                    alt={f.name}
                    className="w-10 h-10 rounded-full object-cover border border-line shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm font-semibold text-bodytext truncate">
                        {f.name}
                      </strong>
                      <StatusBadge label="Approved & Listed" tone="verify" />
                    </div>
                    <span className="text-sectext truncate block">
                      {f.headline} • From ₹{f.startingPrice.toLocaleString('en-IN')} ({f.pricingModel})
                      {f.location ? ` • ${f.location}` : ''}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectApplicant(f.id)}
                  className="px-3.5 h-8 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg shrink-0 self-start sm:self-center transition-colors"
                >
                  Inspect Listing
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export const AdminDisputesSection: React.FC<{
  disputes: DisputeCase[];
  busyId: string | null;
  onDecideDispute: (
    disputeId: string,
    status: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED',
    resolutionNote: string
  ) => Promise<void>;
}> = ({ disputes, busyId, onDecideDispute }) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  const [search, setSearch] = useState('');
  const [modalDispute, setModalDispute] = useState<{
    dispute: DisputeCase;
    status: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  } | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [modalError, setModalError] = useState('');

  const openCount = disputes.filter((d) => d.status === 'Open' || d.status === 'Under review').length;
  const closedCount = disputes.length - openCount;

  const filteredDisputes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return disputes.filter((d) => {
      const isOpen = d.status === 'Open' || d.status === 'Under review';
      if (statusFilter === 'OPEN' && !isOpen) return false;
      if (statusFilter === 'CLOSED' && isOpen) return false;
      if (!q) return true;
      return (
        d.projectTitle.toLowerCase().includes(q) ||
        d.businessName.toLowerCase().includes(q) ||
        d.freelancerName.toLowerCase().includes(q) ||
        d.reason.toLowerCase().includes(q)
      );
    });
  }, [disputes, statusFilter, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalDispute) return;
    if (resolutionNote.trim().length < 5) {
      setModalError('Please enter clear resolution notes (at least 5 characters).');
      return;
    }
    setModalError('');
    try {
      await onDecideDispute(modalDispute.dispute.id, modalDispute.status, resolutionNote.trim());
      setModalDispute(null);
      setResolutionNote('');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to update dispute status.');
    }
  };

  return (
    <div data-screen-id="ADMIN-13" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Trust &amp; Operations</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">Reports &amp; Disputes</h1>
          <p className="text-sm text-sectext max-w-2xl">
            Review project disagreements submitted by platform participants and record resolutions in MySQL.
          </p>
        </div>
        <div className="text-xs text-sectext tabular-nums">
          Open cases: <strong className="text-bodytext">{openCount}</strong>
        </div>
      </div>

      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search dispute project, client, freelancer, or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          {(
            [
              { id: 'ALL', label: `All (${disputes.length})` },
              { id: 'OPEN', label: `Open (${openCount})` },
              { id: 'CLOSED', label: `Resolved / Dismissed (${closedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-status-infotint text-brand font-semibold'
                  : 'text-sectext hover:text-bodytext hover:bg-secbg'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-surface rounded-xl border border-line overflow-hidden shadow-subtle">
        <div className="px-5 py-4 border-b border-line flex items-center gap-2">
          <Scale className="w-4 h-4 text-status-warning" />
          <h2 className="text-sm font-semibold text-bodytext">
            Disputes Queue ({filteredDisputes.length})
          </h2>
        </div>

        {filteredDisputes.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" />}
            title={
              disputes.length === 0
                ? 'No project disputes reported'
                : 'No disputes match these filters'
            }
            description={
              disputes.length === 0
                ? 'Project disputes submitted by Businesses or Freelancers appear here for staff review.'
                : 'Try clearing your search input or switching the status filter.'
            }
          />
        ) : (
          <div className="divide-y divide-line">
            {filteredDisputes.map((d) => {
              const isOpen = d.status === 'Open' || d.status === 'Under review';
              const busy = busyId === d.id;
              return (
                <div
                  key={d.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm text-bodytext">{d.projectTitle}</strong>
                      <StatusBadge
                        label={d.status}
                        tone={
                          d.status === 'Resolved'
                            ? 'success'
                            : d.status === 'Dismissed'
                              ? 'neutral'
                              : 'warning'
                        }
                      />
                    </div>
                    <p className="text-sectext">{d.reason}</p>
                    <span className="text-sectext block">
                      {d.businessName} &amp; {d.freelancerName}
                      {d.amount > 0 ? ` • ₹${d.amount.toLocaleString('en-IN')}` : ''} •{' '}
                      {new Date(d.createdAt).toLocaleString()}
                    </span>
                    {d.resolution && (
                      <p className="text-bodytext font-medium pt-1">
                        Resolution note: {d.resolution}
                      </p>
                    )}
                  </div>
                  {isOpen && (
                    <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setModalError('');
                          setResolutionNote('');
                          setModalDispute({ dispute: d, status: 'DISMISSED' });
                        }}
                        className="px-3.5 h-9 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg disabled:opacity-50"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setModalError('');
                          setResolutionNote('');
                          setModalDispute({ dispute: d, status: 'RESOLVED' });
                        }}
                        className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
                      >
                        Mark Resolved
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {modalDispute && (
        <ModalShell
          title={`${modalDispute.status === 'RESOLVED' ? 'Resolve' : 'Dismiss'} Dispute: ${modalDispute.dispute.projectTitle}`}
          subtitle="Resolution notes are sent to the reporting party and logged in Audit Logs."
          onClose={() => {
            setModalError('');
            setModalDispute(null);
          }}
          maxWidth="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-status-errortint text-status-error border border-status-error/25 rounded-lg font-medium"
              >
                {modalError}
              </div>
            )}
            <textarea
              required
              minLength={5}
              rows={3}
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Write resolution details (min 5 characters)..."
              className="w-full p-3 bg-page border border-lineinput/60 rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setModalDispute(null)}
                className="px-4 py-2 font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === modalDispute.dispute.id}
                className="px-4 py-2 font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
              >
                Save Resolution
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

export const AdminSupportSection: React.FC<{
  tickets: SupportTicket[];
  busyId: string | null;
  onReplyTicket: (
    ticketId: string,
    body: string,
    status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  ) => Promise<void>;
  onUpdateTicketStatus: (
    ticketId: string,
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  ) => Promise<void>;
}> = ({ tickets, busyId, onReplyTicket, onUpdateTicketStatus }) => {
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [search, setSearch] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [replyStatus, setReplyStatus] = useState<'IN_PROGRESS' | 'RESOLVED'>('IN_PROGRESS');
  const [modalError, setModalError] = useState('');

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || null;
  const openCount = tickets.filter((t) => t.status !== 'Resolved').length;
  const resolvedCount = tickets.length - openCount;

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter === 'OPEN' && t.status === 'Resolved') return false;
      if (statusFilter === 'RESOLVED' && t.status !== 'Resolved') return false;
      if (!q) return true;
      return (
        t.subject.toLowerCase().includes(q) ||
        t.userName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, search]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyBody.trim()) return;
    setModalError('');
    try {
      await onReplyTicket(selectedTicket.id, replyBody.trim(), replyStatus);
      setReplyBody('');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to send support reply.');
    }
  };

  return (
    <div data-screen-id="ADMIN-14" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Operations</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">Support</h1>
          <p className="text-sm text-sectext max-w-2xl">
            Inbound account, project, and billing assistance requests persisted from platform users.
          </p>
        </div>
        <div className="text-xs text-sectext tabular-nums">
          Open tickets: <strong className="text-bodytext">{openCount}</strong>
        </div>
      </div>

      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search subject, user, email, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          {(
            [
              { id: 'ALL', label: `All (${tickets.length})` },
              { id: 'OPEN', label: `Open (${openCount})` },
              { id: 'RESOLVED', label: `Resolved (${resolvedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-status-infotint text-brand font-semibold'
                  : 'text-sectext hover:text-bodytext hover:bg-secbg'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-surface rounded-xl border border-line overflow-hidden shadow-subtle">
        <div className="px-5 py-4 border-b border-line flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-semibold text-bodytext">
            Support Tickets ({filteredTickets.length})
          </h2>
        </div>

        {filteredTickets.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="w-5 h-5" />}
            title={
              tickets.length === 0
                ? 'No support tickets right now'
                : 'No tickets match your filter'
            }
            description={
              tickets.length === 0
                ? 'Tickets created by Businesses, Freelancers, or Experts will appear here for staff response.'
                : 'Adjust your search query or status tab to see other requests.'
            }
          />
        ) : (
          <div className="divide-y divide-line">
            {filteredTickets.map((t) => (
              <div
                key={t.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <strong className="text-sm text-bodytext block truncate">{t.subject}</strong>
                  <span className="text-sectext block">
                    {t.userName} ({t.role}) • {t.category} • {new Date(t.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <StatusBadge
                    label={t.status}
                    tone={t.status === 'Resolved' ? 'success' : 'info'}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setSelectedTicketId(t.id);
                    }}
                    className="px-3.5 h-8 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg"
                  >
                    Open &amp; Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {selectedTicket && (
        <ModalShell
          title={selectedTicket.subject}
          subtitle={`${selectedTicket.userName} (${selectedTicket.userEmail}) • ${selectedTicket.category}`}
          onClose={() => {
            setModalError('');
            setSelectedTicketId(null);
          }}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-status-errortint text-status-error border border-status-error/25 rounded-lg font-medium"
              >
                {modalError}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
              <StatusBadge
                label={selectedTicket.status}
                tone={selectedTicket.status === 'Resolved' ? 'success' : 'info'}
              />
              {selectedTicket.status !== 'Resolved' && (
                <button
                  type="button"
                  disabled={busyId === selectedTicket.id}
                  onClick={() => void onUpdateTicketStatus(selectedTicket.id, 'RESOLVED')}
                  className="px-3 h-8 text-xs font-semibold text-status-success bg-status-successtint hover:bg-emerald-100 rounded-lg disabled:opacity-50"
                >
                  Mark Resolved
                </button>
              )}
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {selectedTicket.messages.map((m, idx) => (
                <div key={m.id || idx} className="p-3 bg-page rounded-lg border border-line space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-bodytext">
                    <span>{m.sender}</span>
                    <span className="text-sectext font-normal">
                      {new Date(m.time).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sectext leading-relaxed">{m.text}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendReply} className="space-y-2.5 pt-2 border-t border-line">
              <div className="flex items-center gap-2">
                <label className="text-sectext font-medium">Set status with reply:</label>
                <select
                  value={replyStatus}
                  onChange={(e) => setReplyStatus(e.target.value as 'IN_PROGRESS' | 'RESOLVED')}
                  className="h-8 px-2.5 bg-page border border-lineinput/60 rounded-lg"
                >
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  placeholder="Write official support reply..."
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  className="flex-1 h-9 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={busyId === selectedTicket.id || !replyBody.trim()}
                  className="px-4 h-9 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Reply</span>
                </button>
              </div>
            </form>
          </div>
        </ModalShell>
      )}
    </div>
  );
};

export const AdminMasterPlanSection: React.FC<{
  masterPlanData: AdminMasterPlanOverview | null;
  busyId: string | null;
  onAssignExpert: (
    inquiryId: string,
    payload: {
      expertUserId: string;
      serviceFocus?: string;
      nextDueItem?: string;
      nextDueDate?: string;
    }
  ) => Promise<void>;
}> = ({ masterPlanData, busyId, onAssignExpert }) => {
  const [assigningInquiryId, setAssigningInquiryId] = useState<string | null>(null);
  const [selectedExpertId, setSelectedExpertId] = useState('');
  const [serviceFocus, setServiceFocus] = useState('');
  const [nextDueItem, setNextDueItem] = useState('Kickoff consultation & priority roadmap');
  const [nextDueDate, setNextDueDate] = useState('Within 7 days');
  const [modalError, setModalError] = useState('');

  const experts = masterPlanData?.experts || [];
  const inquiries = useMemo(() => masterPlanData?.inquiries || [], [masterPlanData]);
  const engagements = masterPlanData?.engagements || [];
  const unassignedCount = inquiries.filter((i) => !i.assignedExpertId).length;
  const [inquiryFilter, setInquiryFilter] = useState<'ALL' | 'NEW' | 'ASSIGNED'>('ALL');
  const [search, setSearch] = useState('');

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (inquiryFilter === 'NEW' && Boolean(inq.assignedExpertId)) return false;
      if (inquiryFilter === 'ASSIGNED' && !inq.assignedExpertId) return false;
      if (!q) return true;
      return (
        (inq.businessName || '').toLowerCase().includes(q) ||
        inq.businessGoal.toLowerCase().includes(q) ||
        (inq.ownerName || '').toLowerCase().includes(q) ||
        (inq.assignedExpertName || '').toLowerCase().includes(q)
      );
    });
  }, [inquiries, inquiryFilter, search]);

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningInquiryId || !selectedExpertId) {
      setModalError('Please choose an active Growth Expert staff account.');
      return;
    }
    setModalError('');
    try {
      await onAssignExpert(assigningInquiryId, {
        expertUserId: selectedExpertId,
        serviceFocus: serviceFocus.trim() || undefined,
        nextDueItem: nextDueItem.trim() || undefined,
        nextDueDate: nextDueDate.trim() || undefined,
      });
      setAssigningInquiryId(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to assign Growth Expert.');
    }
  };

  return (
    <div data-screen-id="ADMIN-19" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Operations</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">Master Plan</h1>
          <p className="text-sm text-sectext max-w-2xl">
            Review Business consultation leads and assign AIZDIGI Growth Experts to managed engagements.
          </p>
        </div>
        <span className="text-xs text-sectext tabular-nums">
          Experts on roster: <strong className="text-bodytext">{experts.length}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
          <span className="text-xs text-sectext block">Total Inquiries</span>
          <strong className="text-2xl font-bold text-bodytext tabular-nums mt-1 block">
            {inquiries.length}
          </strong>
        </div>
        <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
          <span className="text-xs text-sectext block">Awaiting Expert Assignment</span>
          <strong className="text-2xl font-bold text-status-warning tabular-nums mt-1 block">
            {unassignedCount}
          </strong>
        </div>
        <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
          <span className="text-xs text-sectext block">Active Managed Engagements</span>
          <strong className="text-2xl font-bold text-brand tabular-nums mt-1 block">
            {engagements.length}
          </strong>
        </div>
      </div>

      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search business, goal, owner, or assigned Expert..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          {(
            [
              { id: 'ALL', label: `All (${inquiries.length})` },
              { id: 'NEW', label: `Unassigned (${unassignedCount})` },
              { id: 'ASSIGNED', label: `Assigned (${inquiries.length - unassignedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInquiryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                inquiryFilter === tab.id
                  ? 'bg-status-infotint text-brand font-semibold'
                  : 'text-sectext hover:text-bodytext hover:bg-secbg'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Master Plan Inquiries Queue */}
      <section className="bg-surface rounded-xl border border-line overflow-hidden shadow-subtle">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-bodytext">
              Master Plan Consultation Leads ({filteredInquiries.length})
            </h2>
          </div>
          <span className="text-xs text-sectext">
            {experts.length} active Growth Expert(s) available
          </span>
        </div>

        {filteredInquiries.length === 0 ? (
          <p className="px-5 py-8 text-xs text-sectext text-center">
            {inquiries.length === 0
              ? 'No Master Plan consultation inquiries submitted yet.'
              : 'No Master Plan inquiries match these filters.'}
          </p>
        ) : (
          <div className="divide-y divide-line">
            {filteredInquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-sm text-bodytext">{inq.businessName}</strong>
                    <StatusBadge
                      label={inq.status}
                      tone={inq.status === 'ASSIGNED' ? 'success' : 'warning'}
                    />
                  </div>
                  <p className="text-bodytext font-medium">{inq.businessGoal}</p>
                  <p className="text-sectext">{inq.message}</p>
                  <span className="text-sectext block">
                    Owner: {inq.ownerName} • Preference: {inq.focusOption} • Start:{' '}
                    {inq.preferredStart}
                    {inq.assignedExpertName ? ` • Assigned: ${inq.assignedExpertName}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={experts.length === 0 || busyId === inq.id}
                  onClick={() => {
                    setModalError('');
                    setAssigningInquiryId(inq.id);
                    setSelectedExpertId(inq.assignedExpertId || experts[0]?.id || '');
                    setServiceFocus(inq.businessGoal);
                  }}
                  className="px-3.5 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{inq.assignedExpertId ? 'Reassign Expert' : 'Assign Expert'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Managed Engagements */}
      <section className="bg-surface rounded-xl border border-line overflow-hidden shadow-subtle">
        <div className="px-5 py-4 border-b border-line flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-semibold text-bodytext">
            Managed Client Accounts ({engagements.length})
          </h2>
        </div>
        {engagements.length === 0 ? (
          <p className="px-5 py-8 text-xs text-sectext text-center">
            Assign an Expert to a Master Plan inquiry above to activate a managed client workspace.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {engagements.map((eng) => (
              <div
                key={eng.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <strong className="text-sm text-bodytext block">{eng.businessName}</strong>
                  <span className="text-sectext">
                    Owner: {eng.ownerName} • Focus: {eng.serviceFocus} • {eng.reportsCount}{' '}
                    report(s) • {eng.scopeChangesCount} scope change(s)
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sectext">Assigned: {eng.expertName}</span>
                  <StatusBadge
                    label={eng.status}
                    tone={eng.status === 'Active' ? 'success' : 'warning'}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {assigningInquiryId && (
        <ModalShell
          title="Assign Growth Expert"
          subtitle="Activates the managed workspace and provisions a persistent conversation between the client and assigned Expert."
          onClose={() => setAssigningInquiryId(null)}
          maxWidth="md"
        >
          <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs">
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-status-errortint text-status-error border border-status-error/25 rounded-lg font-medium"
              >
                {modalError}
              </div>
            )}
            <div>
              <label className="block font-semibold text-bodytext mb-1.5">
                Growth Expert Staff Member
              </label>
              <select
                required
                value={selectedExpertId}
                onChange={(e) => setSelectedExpertId(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              >
                <option value="">Select Expert...</option>
                {experts.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.fullName} ({exp.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-bodytext mb-1.5">Service Focus</label>
              <input
                type="text"
                value={serviceFocus}
                onChange={(e) => setServiceFocus(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-bodytext mb-1.5">Next Milestone</label>
                <input
                  type="text"
                  value={nextDueItem}
                  onChange={(e) => setNextDueItem(e.target.value)}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-bodytext mb-1.5">Target Date</label>
                <input
                  type="text"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setAssigningInquiryId(null)}
                className="px-4 py-2 font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === assigningInquiryId}
                className="px-4 py-2 font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
              >
                Assign &amp; Activate
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

export const AdminBillingSections: React.FC<{
  mode: 'plans' | 'subscriptions' | 'payments';
  billingOverview: AdminBillingOverview | null;
  busyId: string | null;
  onNavigate?: (view: string) => void;
  onCreateBillingRecord: (payload: {
    businessId: string;
    planId: 'free' | 'growth' | 'enterprise';
    description: string;
    amountInr: number;
    referenceCode?: string;
    notes?: string;
  }) => Promise<void>;
}> = ({ mode, billingOverview, busyId, onNavigate, onCreateBillingRecord }) => {
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [businessId, setBusinessId] = useState('');
  const [planId, setPlanId] = useState<'free' | 'growth' | 'enterprise'>('growth');
  const [description, setDescription] = useState('Growth Pro offline settlement recorded');
  const [amountInr, setAmountInr] = useState(1499);
  const [referenceCode, setReferenceCode] = useState('');
  const [notes, setNotes] = useState('');
  const [modalError, setModalError] = useState('');
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'free' | 'growth' | 'enterprise'>('ALL');
  const [paymentModeFilter, setPaymentModeFilter] = useState<
    'ALL' | 'MANUAL_RECORD' | 'PROVISIONAL_UNBILLED' | 'FREE_TIER'
  >('ALL');

  const screenId =
    mode === 'subscriptions' ? 'ADMIN-09' : mode === 'payments' ? 'ADMIN-10' : 'ADMIN-08';
  const title =
    mode === 'subscriptions' ? 'Subscriptions' : mode === 'payments' ? 'Payments' : 'Plans';
  const icon =
    mode === 'subscriptions' ? (
      <Repeat className="w-4 h-4 text-brand" />
    ) : mode === 'payments' ? (
      <Wallet className="w-4 h-4 text-brand" />
    ) : (
      <CreditCard className="w-4 h-4 text-brand" />
    );

  const plans = billingOverview?.plans || Object.values(PLAN_ENTITLEMENTS);
  const subscriptions = useMemo(() => billingOverview?.subscriptions || [], [billingOverview]);
  const records = useMemo(() => billingOverview?.records || [], [billingOverview]);
  const businesses = billingOverview?.businesses || [];

  const filteredSubscriptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions.filter((sub) => {
      if (tierFilter !== 'ALL' && sub.planId !== tierFilter) return false;
      if (!q) return true;
      return (
        sub.businessName.toLowerCase().includes(q) ||
        sub.ownerEmail.toLowerCase().includes(q)
      );
    });
  }, [subscriptions, tierFilter, search]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (paymentModeFilter !== 'ALL' && rec.paymentMode !== paymentModeFilter) return false;
      if (!q) return true;
      return (
        (rec.businessName || '').toLowerCase().includes(q) ||
        rec.description.toLowerCase().includes(q) ||
        (rec.referenceCode || '').toLowerCase().includes(q)
      );
    });
  }, [records, paymentModeFilter, search]);

  const totalManualRecordedInr = useMemo(
    () =>
      records
        .filter((r) => r.paymentMode === 'MANUAL_RECORD')
        .reduce((acc, r) => acc + r.amountInr, 0),
    [records]
  );

  const handleRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId) {
      setModalError('Please select a target Business workspace.');
      return;
    }
    setModalError('');
    try {
      await onCreateBillingRecord({
        businessId,
        planId,
        description: description.trim(),
        amountInr: Number(amountInr) || 0,
        referenceCode: referenceCode.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setShowRecordModal(false);
      setReferenceCode('');
      setNotes('');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to record billing entry.');
    }
  };

  return (
    <div data-screen-id={screenId} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Business &amp; Billing</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">{title}</h1>
          <p className="text-sm text-sectext max-w-2xl">
            Database-backed subscription plans and manually recorded payment ledger entries. Automated payment gateway processing is not configured.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-end">
          {mode === 'plans' && onNavigate && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('admin-subscriptions')}
                className="px-3.5 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line rounded-lg inline-flex items-center gap-1.5"
              >
                <Repeat className="w-3.5 h-3.5 text-brand" />
                <span>Subscriptions ({subscriptions.length})</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin-payments')}
                className="px-3.5 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line rounded-lg inline-flex items-center gap-1.5"
              >
                <Wallet className="w-3.5 h-3.5 text-brand" />
                <span>Ledger ({records.length})</span>
              </button>
            </>
          )}
          {mode === 'payments' && businesses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setModalError('');
                setBusinessId(businesses[0]?.id || '');
                setShowRecordModal(true);
              }}
              className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Record Manual Payment</span>
            </button>
          )}
        </div>
      </div>

      <InfoBanner
        title="Recorded payment ledger entries are persisted in MySQL, clearly distinct from automated Razorpay/Stripe gateway charging (disabled in MVP)."
        badge={
          billingOverview?.gatewayConfigured
            ? 'Live Payment Gateway Active'
            : 'Gateway Disabled • Ledger Active'
        }
      />

      {mode === 'plans' && (
        <>
          <section className="bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <div className="flex items-center gap-2">
                {icon}
                <h2 className="text-sm font-semibold text-bodytext">
                  Subscription Tier Catalog
                </h2>
              </div>
              <span className="text-xs text-sectext tabular-nums">
                {plans.length} configured tiers
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {plans.map((entitlement) => {
                const subCount = subscriptions.filter((s) => s.planId === entitlement.planId).length;
                return (
                  <div
                    key={entitlement.planId}
                    className="p-4 bg-page rounded-lg border border-line flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm text-bodytext">{entitlement.name}</strong>
                        <span className="font-mono font-semibold text-brand tabular-nums">
                          {entitlement.priceINR === 0
                            ? 'Free / Custom'
                            : `₹${entitlement.priceINR}/mo`}
                        </span>
                      </div>
                      <p className="text-sectext">
                        Monthly allowance:{' '}
                        <strong className="text-bodytext tabular-nums">
                          {entitlement.aiUsageLimit}/mo
                        </strong>
                      </p>
                      <ul className="space-y-1 text-sectext pt-1">
                        {entitlement.features.map((feat) => (
                          <li key={feat}>• {feat}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="pt-2.5 border-t border-line flex items-center justify-between text-[11px] text-sectext">
                      <span>Assigned workspaces</span>
                      <strong className="text-bodytext tabular-nums">{subCount}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
              <span className="text-xs text-sectext block">Tracked Subscriptions</span>
              <strong className="text-2xl font-bold text-bodytext tabular-nums mt-1 block">
                {subscriptions.length}
              </strong>
            </div>
            <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
              <span className="text-xs text-sectext block">Growth Pro Workspaces</span>
              <strong className="text-2xl font-bold text-brand tabular-nums mt-1 block">
                {subscriptions.filter((s) => s.planId === 'growth').length}
              </strong>
            </div>
            <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
              <span className="text-xs text-sectext block">Manual Settlements Logged</span>
              <strong className="text-2xl font-bold text-status-success tabular-nums mt-1 block">
                ₹{totalManualRecordedInr.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>
        </>
      )}

      {mode === 'subscriptions' && (
        <>
          <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
              <input
                type="search"
                placeholder="Search business name or owner email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>
            <div className="flex items-center gap-1.5 text-xs overflow-x-auto scrollbar-none">
              {(['ALL', 'free', 'growth', 'enterprise'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`px-3 py-1.5 rounded-lg font-medium shrink-0 transition-colors ${
                    tierFilter === tier
                      ? 'bg-status-infotint text-brand font-semibold'
                      : 'text-sectext hover:text-bodytext hover:bg-secbg'
                  }`}
                >
                  {tier === 'ALL'
                    ? `All (${subscriptions.length})`
                    : tier === 'growth'
                      ? 'Growth Pro'
                      : tier === 'enterprise'
                        ? 'Enterprise'
                        : 'Free'}
                </button>
              ))}
            </div>
          </div>

          <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex items-center gap-2">
              {icon}
              <h2 className="text-sm font-semibold text-bodytext">
                Business Subscriptions ({filteredSubscriptions.length})
              </h2>
            </div>
            {filteredSubscriptions.length === 0 ? (
              <p className="px-5 py-8 text-xs text-sectext text-center">
                {subscriptions.length === 0
                  ? 'No Business subscriptions recorded yet. Businesses appear here when they view or select a plan.'
                  : 'No subscriptions match these filters.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-secbg border-b border-line text-sectext font-semibold">
                    <tr>
                      <th className="py-3.5 px-5">Business</th>
                      <th className="py-3.5 px-4">Plan Tier</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Allowance ({subscriptions[0]?.aiUsageMonth})</th>
                      <th className="py-3.5 px-5">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredSubscriptions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-page/70 transition-colors">
                        <td className="py-3.5 px-5">
                          <strong className="text-sm text-bodytext block">{sub.businessName}</strong>
                          <span className="text-sectext">{sub.ownerEmail}</span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold uppercase text-brand">
                          {sub.planId}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge
                            label={sub.status}
                            tone={sub.status === 'ACTIVE' ? 'success' : 'info'}
                          />
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          {sub.aiUsageCount} / {sub.aiUsageLimit}
                        </td>
                        <td className="py-3.5 px-5 text-sectext">
                          {new Date(sub.updatedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {mode === 'payments' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
              <span className="text-xs text-sectext block">Ledger Entries</span>
              <strong className="text-2xl font-bold text-bodytext tabular-nums mt-1 block">
                {records.length}
              </strong>
            </div>
            <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
              <span className="text-xs text-sectext block">Manual Offline Payments</span>
              <strong className="text-2xl font-bold text-status-success tabular-nums mt-1 block">
                ₹{totalManualRecordedInr.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle">
              <span className="text-xs text-sectext block">Provisional Plan Switches</span>
              <strong className="text-2xl font-bold text-brand tabular-nums mt-1 block">
                {records.filter((r) => r.paymentMode === 'PROVISIONAL_UNBILLED').length}
              </strong>
            </div>
          </div>

          <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
              <input
                type="search"
                placeholder="Search business, description, or invoice ref..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>
            <select
              value={paymentModeFilter}
              onChange={(e) => setPaymentModeFilter(e.target.value as any)}
              aria-label="Filter ledger by payment mode"
              className="h-10 px-3 text-xs bg-page border border-lineinput/60 rounded-lg"
            >
              <option value="ALL">All payment modes</option>
              <option value="MANUAL_RECORD">Manual Record</option>
              <option value="PROVISIONAL_UNBILLED">Provisional Unbilled</option>
              <option value="FREE_TIER">Free Tier</option>
            </select>
          </div>

          <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex items-center gap-2">
              {icon}
              <h2 className="text-sm font-semibold text-bodytext">
                Recorded Payment Ledger ({filteredRecords.length})
              </h2>
            </div>
            {filteredRecords.length === 0 ? (
              <p className="px-5 py-8 text-xs text-sectext text-center">
                {records.length === 0
                  ? 'No payment ledger records logged yet.'
                  : 'No ledger records match your filter.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="bg-secbg border-b border-line text-sectext font-semibold">
                    <tr>
                      <th className="py-3.5 px-5">Date</th>
                      <th className="py-3.5 px-4">Business</th>
                      <th className="py-3.5 px-4">Description</th>
                      <th className="py-3.5 px-4">Amount</th>
                      <th className="py-3.5 px-4">Mode</th>
                      <th className="py-3.5 px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-page/70 transition-colors">
                        <td className="py-3.5 px-5 text-sectext whitespace-nowrap">
                          {new Date(rec.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-bodytext">
                          {rec.businessName}
                        </td>
                        <td className="py-3.5 px-4 text-sectext">
                          {rec.description}
                          {rec.referenceCode ? ` (Ref: ${rec.referenceCode})` : ''}
                        </td>
                        <td className="py-3.5 px-4 font-semibold tabular-nums">
                          ₹{rec.amountInr.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px]">{rec.paymentMode}</td>
                        <td className="py-3.5 px-5">
                          <StatusBadge
                            label={rec.statusLabel}
                            tone={rec.paymentMode === 'MANUAL_RECORD' ? 'success' : 'info'}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {showRecordModal && (
        <ModalShell
          title="Record Manual Payment Ledger Entry"
          subtitle="Records an offline/manual payment confirmation cleanly without claiming live gateway settlement."
          onClose={() => setShowRecordModal(false)}
          maxWidth="md"
        >
          <form onSubmit={handleRecordSubmit} className="space-y-4 text-xs">
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-status-errortint text-status-error border border-status-error/25 rounded-lg font-medium"
              >
                {modalError}
              </div>
            )}
            <div>
              <label className="block font-semibold text-bodytext mb-1.5">Business Workspace</label>
              <select
                required
                value={businessId}
                onChange={(e) => setBusinessId(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.ownerEmail})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-bodytext mb-1.5">Plan Tier</label>
                <select
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value as 'free' | 'growth' | 'enterprise')}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                >
                  <option value="free">Free</option>
                  <option value="growth">Growth Pro</option>
                  <option value="enterprise">Enterprise / Master Plan</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-bodytext mb-1.5">Amount (INR)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={amountInr}
                  onChange={(e) => setAmountInr(Number(e.target.value))}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-bodytext mb-1.5">Description</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-bodytext mb-1.5">
                Offline Reference / Invoice Code (optional)
              </label>
              <input
                type="text"
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="e.g. INV-2026-004"
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowRecordModal(false)}
                className="px-4 py-2 font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === 'create-billing-record'}
                className="px-4 py-2 font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
              >
                Save Ledger Record
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

export const AdminPlatformInsightsSection: React.FC<{
  mode: 'analytics' | 'ai';
  statsData: AdminStats | null;
  freelancers?: FreelancerProfile[];
  categories?: ServiceCategory[];
  onNavigate?: (view: string) => void;
}> = ({ mode, statsData, freelancers = [], categories = [], onNavigate }) => {
  const totalUsers = Math.max(1, statsData?.totalUsers ?? 0);
  const approvedPros = statsData?.approvedProfiles ?? 0;
  const reviewPros = statsData?.pendingReviewQueue ?? 0;
  const draftPros = statsData?.draftProfiles ?? 0;
  const rejectedPros =
    (statsData?.rejectedProfiles ?? 0) + (statsData?.suspendedProfiles ?? 0);
  const totalProfiles = Math.max(1, approvedPros + reviewPros + draftPros + rejectedPros);
  const activeCats =
    statsData?.activeCategories ?? categories.filter((c) => !c.retired).length;

  return (
    <div data-screen-id={mode === 'analytics' ? 'ADMIN-15' : 'ADMIN-16'} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Platform</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">
            {mode === 'analytics' ? 'Platform Analytics' : 'AI Usage & Safety'}
          </h1>
          <p className="text-sm text-sectext max-w-2xl">
            {mode === 'analytics'
              ? 'Live operational record totals and distribution breakdowns computed directly from MySQL tables.'
              : 'Live AI provider configuration state, subscription allowance quotas, and enforced safety guardrails.'}
          </p>
        </div>
      </div>

      {mode === 'analytics' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface rounded-xl border border-line p-5 shadow-subtle">
              <span className="text-xs text-sectext flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-brand" /> Registered Users
              </span>
              <strong className="text-2xl font-bold text-bodytext tabular-nums mt-2 block">
                {statsData?.totalUsers ?? 0}
              </strong>
              <span className="text-[11px] text-sectext mt-1 block">
                {statsData?.businessUsers ?? 0} business • {statsData?.freelancerUsers ?? 0} freelancer
              </span>
            </div>
            <div className="bg-surface rounded-xl border border-line p-5 shadow-subtle">
              <span className="text-xs text-sectext">Approved Marketplace Pros</span>
              <strong className="text-2xl font-bold text-verify tabular-nums mt-2 block">
                {approvedPros}
              </strong>
              <span className="text-[11px] text-sectext mt-1 block">
                Out of {freelancers.length} freelancer profile(s)
              </span>
            </div>
            <div className="bg-surface rounded-xl border border-line p-5 shadow-subtle">
              <span className="text-xs text-sectext">Hiring &amp; Projects</span>
              <strong className="text-2xl font-bold text-brand tabular-nums mt-2 block">
                {(statsData?.activeHiringRequests ?? 0) + (statsData?.activeProjects ?? 0)}
              </strong>
              <span className="text-[11px] text-sectext mt-1 block">
                {statsData?.activeHiringRequests ?? 0} request(s) • {statsData?.activeProjects ?? 0} project(s)
              </span>
            </div>
            <div className="bg-surface rounded-xl border border-line p-5 shadow-subtle">
              <span className="text-xs text-sectext">Active Service Categories</span>
              <strong className="text-2xl font-bold text-bodytext tabular-nums mt-2 block">
                {activeCats}
              </strong>
              <span className="text-[11px] text-sectext mt-1 block">
                {statsData?.billingRecordsCount ?? 0} billing ledger record(s)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <h2 className="text-sm font-semibold text-bodytext">
                  Freelancer Pipeline &amp; Account Mix
                </h2>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-verification')}
                    className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                  >
                    <span>Open Verification</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-3.5 text-xs">
                {[
                  {
                    label: 'Approved & Published Pros',
                    count: approvedPros,
                    total: totalProfiles,
                    bar: 'bg-status-success',
                  },
                  {
                    label: 'Pending Verification Review',
                    count: reviewPros,
                    total: totalProfiles,
                    bar: 'bg-brand',
                  },
                  {
                    label: 'Unsubmitted Draft Profiles',
                    count: draftPros,
                    total: totalProfiles,
                    bar: 'bg-slate-400',
                  },
                  {
                    label: 'Rejected / Suspended Profiles',
                    count: rejectedPros,
                    total: totalProfiles,
                    bar: 'bg-status-error',
                  },
                ].map((row) => {
                  const pct = Math.round((row.count / row.total) * 100);
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-bodytext">{row.label}</span>
                        <span className="text-sectext tabular-nums">
                          <strong className="text-bodytext">{row.count}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-secbg rounded-full overflow-hidden">
                        <div
                          className={`h-full ${row.bar} rounded-full transition-all duration-300`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-line grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-page rounded-lg border border-line">
                  <span className="text-sectext block">Business Share</span>
                  <strong className="text-bodytext font-bold tabular-nums mt-0.5 block">
                    {Math.round(((statsData?.businessUsers ?? 0) / totalUsers) * 100)}%
                  </strong>
                </div>
                <div className="p-3 bg-page rounded-lg border border-line">
                  <span className="text-sectext block">Freelancer Share</span>
                  <strong className="text-bodytext font-bold tabular-nums mt-0.5 block">
                    {Math.round(((statsData?.freelancerUsers ?? 0) / totalUsers) * 100)}%
                  </strong>
                </div>
                <div className="p-3 bg-page rounded-lg border border-line">
                  <span className="text-sectext block">Staff (Admin/Expert)</span>
                  <strong className="text-bodytext font-bold tabular-nums mt-0.5 block">
                    {statsData?.staffUsers ?? 0}
                  </strong>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <h2 className="text-sm font-semibold text-bodytext">
                  Governance &amp; Managed Operations
                </h2>
                <Tag className="w-4 h-4 text-brand" />
              </div>
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    label: 'Open Support Tickets',
                    val: statsData?.openSupportTickets ?? 0,
                    view: 'admin-support',
                    tone: (statsData?.openSupportTickets ?? 0) > 0 ? 'info' : 'neutral',
                  },
                  {
                    label: 'Open Project Disputes',
                    val: statsData?.openDisputes ?? 0,
                    view: 'admin-disputes',
                    tone: (statsData?.openDisputes ?? 0) > 0 ? 'warning' : 'neutral',
                  },
                  {
                    label: 'Open Moderation Flags',
                    val: statsData?.openModerationFlags ?? 0,
                    view: 'admin-moderation',
                    tone: (statsData?.openModerationFlags ?? 0) > 0 ? 'error' : 'neutral',
                  },
                  {
                    label: 'Master Plan Inquiries',
                    val: statsData?.masterPlanInquiries ?? 0,
                    view: 'admin-master-plan',
                    tone: (statsData?.masterPlanInquiries ?? 0) > 0 ? 'warning' : 'neutral',
                  },
                  {
                    label: 'Active Managed Engagements',
                    val: statsData?.activeMasterPlanEngagements ?? 0,
                    view: 'admin-master-plan',
                    tone: (statsData?.activeMasterPlanEngagements ?? 0) > 0 ? 'success' : 'neutral',
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onNavigate && onNavigate(item.view)}
                    className="w-full p-3 bg-page hover:bg-secbg/70 rounded-lg border border-line flex items-center justify-between gap-2 text-left transition-colors"
                  >
                    <span className="font-medium text-bodytext">{item.label}</span>
                    <StatusBadge label={String(item.val)} tone={item.tone as any} />
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <>
          <InfoBanner
            title={
              statsData?.aiProviderConfigured
                ? 'External AI provider credentials detected in backend configuration.'
                : 'External AI provider keys (GEMINI_API_KEY / OPENAI_API_KEY) are not configured; AI Advisor operates strictly in deterministic Business-context rule mode without simulated LLM responses.'
            }
            badge={statsData?.aiProviderConfigured ? 'Live AI Active' : 'Provider Not Configured'}
          />
          <section className="bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-sm font-semibold text-bodytext flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-ai" />
                <span>AI Advisor Guardrails &amp; Governance Policy</span>
              </h2>
              <StatusBadge
                label={
                  statsData?.aiProviderConfigured
                    ? 'Live Provider Configured'
                    : 'Deterministic Context Only'
                }
                tone="ai"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-page rounded-lg border border-line space-y-1.5">
                <strong className="text-bodytext block">Context-Grounded Recommendations</strong>
                <p className="text-sectext leading-relaxed">
                  Advice stays strictly scoped to verified Business profile context in MySQL and maps recommended actions directly to official AIZDIGI service categories.
                </p>
              </div>
              <div className="p-4 bg-page rounded-lg border border-line space-y-1.5">
                <strong className="text-bodytext block">No Simulated LLM Impersonation</strong>
                <p className="text-sectext leading-relaxed">
                  When external model API credentials are omitted, freeform generative chat is explicitly disabled rather than displaying simulated AI outputs.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-line space-y-2.5 text-xs">
              <h3 className="font-semibold text-bodytext">Monthly Plan Quota Allowances</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-page rounded-lg border border-line flex items-center justify-between">
                  <span className="text-sectext">Free Plan</span>
                  <strong className="text-bodytext tabular-nums">10 / month</strong>
                </div>
                <div className="p-3 bg-page rounded-lg border border-line flex items-center justify-between">
                  <span className="text-sectext">Growth Pro</span>
                  <strong className="text-brand tabular-nums">100 / month</strong>
                </div>
                <div className="p-3 bg-page rounded-lg border border-line flex items-center justify-between">
                  <span className="text-sectext">Master Plan</span>
                  <strong className="text-ai tabular-nums">500 / month</strong>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
