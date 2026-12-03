import React, { useState } from 'react';
import {
  Crown,
  CheckCircle2,
  Send,
  Calendar,
  MessageSquare,
  Check,
  Users,
  FileText,
  Clock,
} from 'lucide-react';
import type { BusinessMasterPlanData } from '../types';
import { PageHeader, StatusBadge } from '../components/ui';

interface Props {
  onNavigate: (view: string, extra?: any) => void;
  masterPlanData?: BusinessMasterPlanData | null;
  defaultGoal?: string;
  onSubmitInquiry?: (payload: {
    focusOption: 'sprint' | 'ongoing' | 'custom';
    businessGoal: string;
    preferredStart: string;
    message: string;
  }) => Promise<void>;
  onDecideScopeChange?: (
    changeId: string,
    payload: { decision: 'APPROVED' | 'DECLINED'; decisionNote?: string }
  ) => Promise<void>;
  onMessageCoordinator?: (conversationId?: string) => void;
}

export const MasterPlanView: React.FC<Props> = ({
  onNavigate,
  masterPlanData,
  defaultGoal = '',
  onSubmitInquiry,
  onDecideScopeChange,
  onMessageCoordinator,
}) => {
  const [selectedFocus, setSelectedFocus] = useState<'sprint' | 'ongoing' | 'custom'>('ongoing');
  const [inquirySent, setInquirySent] = useState(false);
  const [businessGoal, setBusinessGoal] = useState(defaultGoal);
  const [contactMessage, setContactMessage] = useState('');
  const [preferredStartDate, setPreferredStartDate] = useState('Within 7 days');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const options = [
    {
      id: 'sprint' as const,
      name: 'Focused 30-Day Sprint',
      subtitle: 'Fix one clear priority like store pages or brand identity',
      features: [
        'Assigned AIZDIGI Growth Expert',
        'Coordinated work with 1–2 verified specialists',
        'Bi-weekly progress calls and written notes',
      ],
    },
    {
      id: 'ongoing' as const,
      name: 'Ongoing Growth Support',
      subtitle: 'Steady coordination across design, store updates, and marketing',
      features: [
        'Assigned AIZDIGI Growth Expert',
        'Coordinated team across multiple service areas',
        'Weekly check-ins and milestone review support',
      ],
    },
    {
      id: 'custom' as const,
      name: 'Custom Multi-Project Scope',
      subtitle: 'Tailored setup for larger catalogs or seasonal launches',
      features: [
        'Dedicated Growth Expert lead',
        'Custom roadmap and specialist sourcing',
        'Consolidated progress reporting',
      ],
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessGoal.trim() || !contactMessage.trim()) return;
    setSubmitError('');
    setIsSubmitting(true);
    try {
      if (onSubmitInquiry) {
        await onSubmitInquiry({
          focusOption: selectedFocus,
          businessGoal: businessGoal.trim(),
          preferredStart: preferredStartDate,
          message: contactMessage.trim(),
        });
      }
      setInquirySent(true);
      setContactMessage('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit Master Plan inquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const engagement = masterPlanData?.engagement ?? null;
  const inquiries = masterPlanData?.inquiries ?? [];
  const meetings = engagement?.reports ?? [];
  const scopeChanges = engagement?.scopeChanges ?? [];

  return (
    <div data-screen-id="MASTER-02" className="max-w-5xl mx-auto py-6 px-4 sm:px-6 space-y-8">
      <PageHeader
        eyebrow="Managed service"
        title="AIZDIGI Master Plan"
        subtitle="Work with a dedicated AIZDIGI Growth Expert who helps organize priorities, select specialists, and track project deliverables."
        screenId="MASTER-02"
      />

      {/* How Master Plan Works */}
      <section className="bg-brand-dark text-white rounded-xl p-7 sm:p-10 space-y-5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
          <Crown className="w-4 h-4" />
          <span>Managed Business Support</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold max-w-2xl leading-snug">
          Focus on running your business while we help coordinate the work.
        </h2>
        <p className="text-sm text-white/80 max-w-2xl leading-relaxed">
          If you don’t have time to brief multiple freelancers and check every deliverable yourself, an AIZDIGI Growth Expert steps in to coordinate the team and keep you updated. Scope and pricing are agreed after a consultation.
        </p>

        <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-white/85">
          <span className="flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-300" />
            <span>Dedicated Growth Expert</span>
          </span>
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Pre-vetted marketplace specialists</span>
          </span>
          <span className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-300" />
            <span>Regular progress check-ins</span>
          </span>
        </div>
      </section>

      {/* Active Assigned Growth Expert Workspace or Pending Status */}
      {engagement ? (
        <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-brand uppercase tracking-wider">
                  Assigned Growth Expert
                </span>
                <StatusBadge label={engagement.status} tone="success" />
              </div>
              <h3 className="text-base font-semibold text-bodytext">
                {engagement.expertName}
              </h3>
              <p className="text-xs text-sectext">{engagement.expertEmail}</p>
            </div>

            <button
              type="button"
              onClick={() =>
                onMessageCoordinator
                  ? onMessageCoordinator(engagement.conversationId)
                  : onNavigate('messaging', {
                      params: engagement.conversationId
                        ? { id: engagement.conversationId }
                        : undefined,
                    })
              }
              className="px-4 h-9 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg inline-flex items-center gap-1.5 w-fit"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Message coordinator</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-page rounded-lg border border-line">
              <span className="text-sectext block">Next check-in / target</span>
              <strong className="text-bodytext font-semibold mt-0.5 block">
                {engagement.nextDueDate || 'To be scheduled'}
              </strong>
            </div>
            <div className="p-3.5 bg-page rounded-lg border border-line">
              <span className="text-sectext block">Engagement track</span>
              <strong className="text-bodytext font-semibold mt-0.5 block">
                {engagement.serviceFocus}
              </strong>
            </div>
            <div className="p-3.5 bg-page rounded-lg border border-line">
              <span className="text-sectext block">Current focus</span>
              <strong className="text-bodytext font-semibold mt-0.5 block">
                {engagement.nextDueItem || engagement.agreedScope[0] || 'Coordinating deliverables'}
              </strong>
            </div>
          </div>

          {meetings.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-sectext flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-brand" />
                <span>Recent coordinator reports</span>
              </h4>
              <div className="space-y-2">
                {meetings.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 bg-page rounded-lg border border-line text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-bodytext">{m.title}</strong>
                      <span className="text-sectext">
                        {m.date} • {m.mode}
                      </span>
                    </div>
                    <p className="text-sectext leading-relaxed">{m.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {scopeChanges.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-sectext">
                Scope change requests
              </h4>
              <div className="space-y-2">
                {scopeChanges.map((chg) => (
                  <div
                    key={chg.id}
                    className="p-3.5 bg-page rounded-lg border border-line text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <strong className="text-bodytext">{chg.title}</strong>
                        <StatusBadge
                          label={chg.status}
                          tone={
                            chg.status === 'Approved'
                              ? 'success'
                              : chg.status === 'Declined'
                                ? 'error'
                                : 'warning'
                          }
                        />
                      </div>
                      <p className="text-sectext">{chg.reason}</p>
                      <p className="text-bodytext">Impact: {chg.impact}</p>
                    </div>
                    {chg.status === 'Pending review' && onDecideScopeChange && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={decidingId === chg.id}
                          onClick={async () => {
                            setDecidingId(chg.id);
                            try {
                              await onDecideScopeChange(chg.id, { decision: 'DECLINED' });
                            } finally {
                              setDecidingId(null);
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-status-error bg-status-errortint rounded-lg"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          disabled={decidingId === chg.id}
                          onClick={async () => {
                            setDecidingId(chg.id);
                            try {
                              await onDecideScopeChange(chg.id, { decision: 'APPROVED' });
                            } finally {
                              setDecidingId(null);
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-status-success rounded-lg"
                        >
                          Approve
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        inquiries.length > 0 && (
          <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <h3 className="text-sm font-semibold text-bodytext flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand" />
                <span>Your Master Plan consultation inquiries ({inquiries.length})</span>
              </h3>
            </div>
            <div className="divide-y divide-line">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <strong className="text-bodytext text-sm block">{inq.businessGoal}</strong>
                    <span className="text-sectext">
                      {inq.focusOption} • Start: {inq.preferredStart} • Sent{' '}
                      {new Date(inq.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <StatusBadge
                    label={inq.status}
                    tone={inq.status === 'ASSIGNED' ? 'success' : 'info'}
                  />
                </div>
              ))}
            </div>
          </section>
        )
      )}

      {/* Engagement Types */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-bodytext">Choose the support style you prefer</h2>
          <p className="text-xs text-sectext mt-0.5">
            Final scope and fees are finalized during your consultation call.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {options.map((opt) => {
            const isSelected = selectedFocus === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedFocus(opt.id)}
                className={`text-left rounded-xl p-5 border-2 transition-all duration-200 active:scale-[0.99] flex flex-col justify-between space-y-4 ${
                  isSelected
                    ? 'border-brand ring-2 ring-brand/15 bg-surface shadow-card'
                    : 'border-line bg-surface hover:border-brand/40 shadow-subtle'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-bodytext">{opt.name}</h3>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                        isSelected
                          ? 'bg-brand text-white scale-100 opacity-100'
                          : 'bg-secbg text-transparent scale-90 opacity-60'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  </div>
                  <p className="text-xs text-sectext leading-relaxed">{opt.subtitle}</p>
                  <ul className="space-y-2 text-xs text-bodytext pt-3 border-t border-line">
                    {opt.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-status-success shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Consultation Inquiry Form */}
      <section className="bg-surface rounded-xl border border-line p-6 sm:p-8 shadow-subtle">
        {inquirySent ? (
          <div className="text-center space-y-4 py-6">
            <div className="w-12 h-12 rounded-full bg-status-successtint text-status-success flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-bodytext">Consultation request submitted</h3>
            <p className="text-sm text-sectext max-w-md mx-auto">
              Your inquiry for{' '}
              <strong className="text-bodytext">
                {options.find((o) => o.id === selectedFocus)?.name}
              </strong>{' '}
              has been saved to your workspace. An operations administrator will review your request and assign a Growth Expert.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-4 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
              >
                Back to home
              </button>
              <button
                type="button"
                onClick={() => setInquirySent(false)}
                className="px-4 py-2 text-xs font-semibold text-bodytext bg-page border border-line rounded-lg"
              >
                Send another note
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-sm">
            <div className="border-b border-line pb-3">
              <h3 className="text-base font-semibold text-bodytext">Request a consultation</h3>
              <p className="text-xs text-sectext mt-0.5">
                Selected option:{' '}
                <strong className="text-brand">
                  {options.find((o) => o.id === selectedFocus)?.name}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Main goal <span className="text-status-error">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={businessGoal}
                  onChange={(e) => setBusinessGoal(e.target.value)}
                  className="w-full h-11 px-3.5 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  When would you like to start?
                </label>
                <select
                  value={preferredStartDate}
                  onChange={(e) => setPreferredStartDate(e.target.value)}
                  className="w-full h-11 px-3 bg-page border border-lineinput/60 rounded-lg"
                >
                  <option value="Right away">As soon as possible</option>
                  <option value="Within 7 days">Within 7 days</option>
                  <option value="Next month">Next month</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Tell us what kind of help you need <span className="text-status-error">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="Share a brief overview of your business and what you want coordinated..."
                className="w-full p-3.5 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            {submitError && (
              <div className="p-3 bg-status-errortint text-status-error text-xs rounded-lg border border-status-error/25">
                {submitError}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 h-11 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-2 disabled:opacity-50"
              >
                <span>{isSubmitting ? 'Submitting...' : 'Submit inquiry'}</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
