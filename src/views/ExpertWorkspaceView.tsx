import React, { useState } from 'react';
import {
  Users,
  FileText,
  MessageSquare,
  Calendar,
  ArrowLeft,
  Plus,
  CheckCircle2,
  AlertTriangle,
  FolderKanban,
} from 'lucide-react';
import type {
  ExpertAssignedClient,
  ExpertMeetingReport,
  ExpertScopeChange,
  UserAccount,
} from '../types';
import { PageHeader, StatusBadge, EmptyState, ModalShell } from '../components/ui';

const generateReportId = () => `meet_${Date.now()}`;
const generateChangeId = () => `chg_${Date.now()}`;

interface Props {
  currentAccount: UserAccount;
  clients: ExpertAssignedClient[];
  initialMeetings: ExpertMeetingReport[];
  initialScopeChanges: ExpertScopeChange[];
  selectedClientId?: string;
  activeSubView?: string;
  onCreateReport?: (
    engagementId: string,
    payload: {
      title: string;
      mode: ExpertMeetingReport['mode'];
      summary: string;
      nextStep?: string;
    }
  ) => Promise<void>;
  onCreateScopeChange?: (
    engagementId: string,
    payload: { title: string; reason: string; impact?: string }
  ) => Promise<void>;
  onDecideScopeChange?: (
    changeId: string,
    decision: 'APPROVED' | 'DECLINED'
  ) => Promise<void>;
  onMessageClient?: (client: ExpertAssignedClient) => void;
  onNavigate: (view: string, extra?: any) => void;
}

export const ExpertWorkspaceView: React.FC<Props> = ({
  currentAccount,
  clients,
  initialMeetings,
  initialScopeChanges,
  selectedClientId,
  activeSubView,
  onCreateReport,
  onCreateScopeChange,
  onDecideScopeChange,
  onMessageClient,
  onNavigate,
}) => {
  // Assignment boundary (FS-AC-34): show only clients assigned to this Expert
  const assignedClients = clients.filter((c) => c.assignedExpertId === currentAccount.id);

  const [localMeetings, setLocalMeetings] = useState<ExpertMeetingReport[]>(initialMeetings);
  const [localScopeChanges, setLocalScopeChanges] =
    useState<ExpertScopeChange[]>(initialScopeChanges);
  const meetings = onCreateReport ? initialMeetings : localMeetings;
  const scopeChanges = onCreateScopeChange ? initialScopeChanges : localScopeChanges;

  const [showAddMeetingModal, setShowAddMeetingModal] = useState(false);
  const [showAddChangeModal, setShowAddChangeModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState('');

  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingMode, setMeetingMode] = useState<ExpertMeetingReport['mode']>('Online call');
  const [meetingSummary, setMeetingSummary] = useState('');
  const [meetingNextStep, setMeetingNextStep] = useState('');

  const [changeTitle, setChangeTitle] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [changeImpact, setChangeImpact] = useState('');

  const isInvalidClient = Boolean(
    selectedClientId && !assignedClients.some((c) => c.id === selectedClientId)
  );
  const activeClient = selectedClientId
    ? assignedClients.find((c) => c.id === selectedClientId)
    : undefined;

  const [clientTab, setClientTab] = useState<'overview' | 'reports' | 'changes'>(() => {
    if (activeSubView === 'expert-reports') return 'reports';
    if (activeSubView === 'expert-changes') return 'changes';
    return 'overview';
  });

  const [prevSubView, setPrevSubView] = useState(activeSubView);
  if (prevSubView !== activeSubView) {
    setPrevSubView(activeSubView);
    if (activeSubView === 'expert-reports') setClientTab('reports');
    else if (activeSubView === 'expert-changes') setClientTab('changes');
    else if (activeSubView === 'expert-client') setClientTab('overview');
  }

  // FS-AC-34: Unassigned client URL must be blocked cleanly without leaking existence
  if (isInvalidClient) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4">
        <EmptyState
          icon={<AlertTriangle className="w-6 h-6 text-status-error" />}
          title="Client workspace unavailable"
          description="You can only open Master Plan client workspaces that are currently assigned to you."
          action={
            <button
              type="button"
              onClick={() => onNavigate('expert-dashboard')}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
            >
              Back to my clients
            </button>
          }
        />
      </div>
    );
  }

  const handleAddMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClient = activeClient || assignedClients[0];
    if (!targetClient || !meetingTitle.trim() || !meetingSummary.trim()) return;
    setActionError('');
    setIsSaving(true);
    try {
      if (onCreateReport) {
        await onCreateReport(targetClient.id, {
          title: meetingTitle.trim(),
          mode: meetingMode,
          summary: meetingSummary.trim(),
          nextStep: meetingNextStep.trim() || undefined,
        });
      } else {
        const record: ExpertMeetingReport = {
          id: generateReportId(),
          clientId: targetClient.id,
          date: 'Today',
          mode: meetingMode,
          title: meetingTitle.trim(),
          summary: meetingSummary.trim(),
          nextSteps: meetingNextStep.trim() ? [meetingNextStep.trim()] : [],
          attendees: [currentAccount.name, targetClient.ownerName],
        };
        setLocalMeetings([record, ...localMeetings]);
      }
      setShowAddMeetingModal(false);
      setMeetingTitle('');
      setMeetingSummary('');
      setMeetingNextStep('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to publish report.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddScopeChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClient = activeClient || assignedClients[0];
    if (!targetClient || !changeTitle.trim() || !changeReason.trim()) return;
    setActionError('');
    setIsSaving(true);
    try {
      if (onCreateScopeChange) {
        await onCreateScopeChange(targetClient.id, {
          title: changeTitle.trim(),
          reason: changeReason.trim(),
          impact: changeImpact.trim() || undefined,
        });
      } else {
        const record: ExpertScopeChange = {
          id: generateChangeId(),
          clientId: targetClient.id,
          title: changeTitle.trim(),
          requestedBy: `${targetClient.ownerName} (Client)`,
          reason: changeReason.trim(),
          impact: changeImpact.trim() || 'Reviewed with client',
          status: 'Pending review',
          createdAt: 'Today',
        };
        setLocalScopeChanges([record, ...localScopeChanges]);
      }
      setShowAddChangeModal(false);
      setChangeTitle('');
      setChangeReason('');
      setChangeImpact('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to log scope change.');
    } finally {
      setIsSaving(false);
    }
  };

  // EXP-02 / EXP-03 / EXP-04: Specific Client Workspace
  if (activeClient) {
    const clientMeetings = meetings.filter((m) => m.clientId === activeClient.id);
    const clientChanges = scopeChanges.filter((c) => c.clientId === activeClient.id);

    return (
      <div data-screen-id="EXP-02" className="max-w-6xl mx-auto py-6 px-4 sm:px-6 space-y-6">
        <button
          type="button"
          onClick={() => onNavigate('expert-dashboard')}
          className="text-xs font-semibold text-sectext hover:text-bodytext inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All assigned clients</span>
        </button>

        <PageHeader
          eyebrow={`${activeClient.industry} • ${activeClient.location}`}
          title={activeClient.businessName}
          subtitle={`Owner: ${activeClient.ownerName} • Focus: ${activeClient.serviceFocus}`}
          screenId="EXP-02"
          actions={
            <>
              <StatusBadge
                label={activeClient.status}
                tone={activeClient.status === 'Active' ? 'success' : 'warning'}
              />
              <button
                type="button"
                onClick={() =>
                  onMessageClient
                    ? onMessageClient(activeClient)
                    : onNavigate('expert-messages', {
                        params: activeClient.conversationId
                          ? { id: activeClient.conversationId }
                          : undefined,
                      })
                }
                className="px-3.5 h-9 text-xs font-semibold text-brand bg-status-infotint rounded-lg inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Message client</span>
              </button>
            </>
          }
        />

        {/* Workspace Tabs */}
        <div className="flex items-center gap-1.5 border-b border-line pb-2.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setClientTab('overview')}
            className={`px-3.5 py-1.5 rounded-lg ${
              clientTab === 'overview'
                ? 'bg-status-infotint text-brand font-semibold'
                : 'text-sectext hover:text-bodytext'
            }`}
          >
            Overview & Scope
          </button>
          <button
            type="button"
            onClick={() => setClientTab('reports')}
            className={`px-3.5 py-1.5 rounded-lg ${
              clientTab === 'reports'
                ? 'bg-status-infotint text-brand font-semibold'
                : 'text-sectext hover:text-bodytext'
            }`}
          >
            Meetings & Reports ({clientMeetings.length})
          </button>
          <button
            type="button"
            onClick={() => setClientTab('changes')}
            className={`px-3.5 py-1.5 rounded-lg ${
              clientTab === 'changes'
                ? 'bg-status-infotint text-brand font-semibold'
                : 'text-sectext hover:text-bodytext'
            }`}
          >
            Scope Changes ({clientChanges.length})
          </button>
        </div>

        {clientTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-4">
              <h2 className="text-base font-semibold text-bodytext">Agreed client scope</h2>
              <ul className="space-y-2.5 text-sm text-bodytext">
                {activeClient.agreedScope.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <aside className="lg:col-span-4 bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-3 text-sm">
              <h3 className="text-sm font-semibold text-bodytext border-b border-line pb-2.5">
                Next upcoming step
              </h3>
              <p className="font-medium text-bodytext">{activeClient.nextDueItem}</p>
              <span className="text-xs text-sectext flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Target date: {activeClient.nextDueDate}</span>
              </span>
              {activeClient.linkedProjectId && (
                <div className="pt-2">
                  <span className="text-xs text-sectext inline-flex items-center gap-1.5">
                    <FolderKanban className="w-3.5 h-3.5 text-brand" />
                    <span>Linked project active</span>
                  </span>
                </div>
              )}
            </aside>
          </div>
        )}

        {clientTab === 'reports' && (
          <section data-screen-id="EXP-03" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-bodytext">Meeting & progress notes</h2>
              <button
                type="button"
                onClick={() => setShowAddMeetingModal(true)}
                className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add meeting report</span>
              </button>
            </div>

            {clientMeetings.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-5 h-5" />}
                title="No meeting reports yet"
                description="Record notes and next steps after each call with your client."
              />
            ) : (
              <div className="space-y-4">
                {clientMeetings.map((m) => (
                  <article
                    key={m.id}
                    className="bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                      <div>
                        <h3 className="text-sm font-semibold text-bodytext">{m.title}</h3>
                        <span className="text-xs text-sectext">
                          {m.date} • {m.mode} • {m.attendees.join(', ')}
                        </span>
                      </div>
                      <StatusBadge label="Published to client" tone="success" />
                    </div>
                    <p className="text-sm text-sectext leading-relaxed">{m.summary}</p>
                    {m.nextSteps.length > 0 && (
                      <div className="pt-2">
                        <span className="text-xs font-semibold text-bodytext block mb-1">
                          Next steps
                        </span>
                        <ul className="list-disc pl-5 text-xs text-sectext space-y-1">
                          {m.nextSteps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {clientTab === 'changes' && (
          <section data-screen-id="EXP-04" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-bodytext">Scope change log</h2>
              <button
                type="button"
                onClick={() => setShowAddChangeModal(true)}
                className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log scope change</span>
              </button>
            </div>

            {clientChanges.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-5 h-5" />}
                title="No scope changes logged"
                description="Use this log to keep track of any work added outside the initial Master Plan scope."
              />
            ) : (
              <div className="space-y-3">
                {clientChanges.map((chg) => (
                  <article
                    key={chg.id}
                    className="bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-bodytext">{chg.title}</h3>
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
                    <p className="text-xs text-sectext">{chg.reason}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <p className="text-xs text-bodytext">
                        <strong>Impact:</strong> {chg.impact}
                      </p>
                      {chg.status === 'Pending review' && onDecideScopeChange && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onDecideScopeChange(chg.id, 'DECLINED')}
                            className="px-3 py-1 text-xs font-semibold text-status-error bg-status-errortint rounded-lg"
                          >
                            Decline
                          </button>
                          <button
                            type="button"
                            onClick={() => onDecideScopeChange(chg.id, 'APPROVED')}
                            className="px-3 py-1 text-xs font-semibold text-white bg-status-success rounded-lg"
                          >
                            Approve
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Modals */}
        {showAddMeetingModal && (
          <ModalShell
            title="New meeting & progress report"
            onClose={() => setShowAddMeetingModal(false)}
            maxWidth="md"
          >
            <form onSubmit={handleAddMeeting} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">Title</label>
                <input
                  type="text"
                  required
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="e.g. Weekly store progress review"
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">Format</label>
                <select
                  value={meetingMode}
                  onChange={(e) => setMeetingMode(e.target.value as any)}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                >
                  <option value="Online call">Online call</option>
                  <option value="In-person">In-person meeting</option>
                  <option value="Written update">Written progress update</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">Summary</label>
                <textarea
                  required
                  rows={3}
                  value={meetingSummary}
                  onChange={(e) => setMeetingSummary(e.target.value)}
                  placeholder="Key points discussed and progress made..."
                  className="w-full p-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Next step (optional)
                </label>
                <input
                  type="text"
                  value={meetingNextStep}
                  onChange={(e) => setMeetingNextStep(e.target.value)}
                  placeholder="e.g. Client to review Step 1 PDF"
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              {actionError && (
                <div className="p-3 bg-status-errortint text-status-error text-xs rounded-lg border border-status-error/25">
                  {actionError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowAddMeetingModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-sectext"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
                >
                  {isSaving ? 'Publishing...' : 'Publish report'}
                </button>
              </div>
            </form>
          </ModalShell>
        )}

        {showAddChangeModal && (
          <ModalShell
            title="Log scope change"
            onClose={() => setShowAddChangeModal(false)}
            maxWidth="md"
          >
            <form onSubmit={handleAddScopeChange} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Requested change
                </label>
                <input
                  type="text"
                  required
                  value={changeTitle}
                  onChange={(e) => setChangeTitle(e.target.value)}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">Reason</label>
                <textarea
                  required
                  rows={2}
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  className="w-full p-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Schedule or budget impact
                </label>
                <input
                  type="text"
                  value={changeImpact}
                  onChange={(e) => setChangeImpact(e.target.value)}
                  placeholder="e.g. Adds 2 days to Step 2"
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              {actionError && (
                <div className="p-3 bg-status-errortint text-status-error text-xs rounded-lg border border-status-error/25">
                  {actionError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowAddChangeModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-sectext"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : 'Save change record'}
                </button>
              </div>
            </form>
          </ModalShell>
        )}
      </div>
    );
  }

  // EXP-01: My Clients List & Global Meetings View
  return (
    <div data-screen-id="EXP-01" className="max-w-6xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Growth Expert workspace"
        title="My Assigned Clients"
        subtitle="Manage Master Plan engagements assigned to you, review progress, and record meeting notes."
        screenId="EXP-01"
        actions={
          <button
            type="button"
            onClick={() => onNavigate('expert-messages')}
            className="px-4 h-9 text-xs font-semibold text-brand bg-status-infotint rounded-lg inline-flex items-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Client messages</span>
          </button>
        }
      />

      {assignedClients.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No clients assigned yet"
          description="When an operations admin assigns a Master Plan client to you, their workspace will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {assignedClients.map((client) => (
            <article
              key={client.id}
              className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-bodytext">{client.businessName}</h2>
                    <p className="text-xs text-sectext mt-0.5">
                      Owner: {client.ownerName} • {client.location}
                    </p>
                  </div>
                  <StatusBadge
                    label={client.status}
                    tone={client.status === 'Active' ? 'success' : 'warning'}
                  />
                </div>

                <div className="p-3 bg-page rounded-lg border border-line text-xs space-y-1">
                  <span className="text-sectext block">Current focus</span>
                  <strong className="text-bodytext block">{client.serviceFocus}</strong>
                  <p className="text-sectext pt-1">{client.stageSummary}</p>
                </div>

                <div className="text-xs text-sectext flex items-center justify-between">
                  <span>Next: {client.nextDueItem}</span>
                  <span className="font-medium text-bodytext">{client.nextDueDate}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('expert-reports', { params: { id: client.id } })
                  }
                  className="px-3 h-9 text-xs font-semibold text-sectext hover:text-bodytext bg-page border border-line rounded-lg"
                >
                  Reports
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('expert-client', { params: { id: client.id } })
                  }
                  className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
                >
                  Open client workspace
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Recent Reports Overview */}
      {meetings.length > 0 && (
        <section className="bg-surface rounded-xl border border-line overflow-hidden shadow-subtle">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h3 className="text-sm font-semibold text-bodytext">Recent meeting reports</h3>
          </div>
          <div className="divide-y divide-line">
            {meetings.map((m) => {
              const client = assignedClients.find((c) => c.id === m.clientId);
              if (!client) return null;
              return (
                <div
                  key={m.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <strong className="text-sm text-bodytext block">{m.title}</strong>
                    <span className="text-sectext">
                      {client.businessName} • {m.date} • {m.mode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('expert-reports', { params: { id: client.id } })
                    }
                    className="text-xs font-semibold text-brand hover:underline self-start sm:self-center"
                  >
                    Open report
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
