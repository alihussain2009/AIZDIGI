import React, { useState } from 'react';
import {
  FolderKanban,
  CheckCircle2,
  FileText,
  MessageSquare,
  Download,
  Check,
  AlertTriangle,
  Eye,
  Clock,
  Compass,
  Sparkles,
} from 'lucide-react';
import type { Project, ProjectMilestone, UserRole } from '../types';
import { PageHeader, StatusBadge, EmptyState, ModalShell } from '../components/ui';

interface Props {
  projects: Project[];
  currentRole?: UserRole;
  onApproveMilestone: (projectId: string, milestoneId: string) => void;
  onRequestChanges: (projectId: string, milestoneId: string, feedback: string) => void;
  onConfirmProjectCompletion?: (projectId: string) => void;
  onCreateChangeRequest?: (
    projectId: string,
    payload: { title: string; reason: string; impact?: string }
  ) => Promise<void>;
  onDecideChangeRequest?: (
    projectId: string,
    crId: string,
    payload: { decision: 'APPROVED' | 'DECLINED'; decisionNote?: string }
  ) => Promise<void>;
  onReportDispute?: (payload: {
    projectId: string;
    title: string;
    reason: string;
    amountInr?: number;
  }) => Promise<void>;
  onNavigate: (view: string, extra?: any) => void;
  initialProjectId?: string;
}

export const ProjectView: React.FC<Props> = ({
  projects,
  currentRole = 'business',
  onApproveMilestone,
  onRequestChanges,
  onConfirmProjectCompletion,
  onCreateChangeRequest,
  onDecideChangeRequest,
  onReportDispute,
  onNavigate,
  initialProjectId,
}) => {
  const isInvalidInitialProject = Boolean(
    initialProjectId && !projects.some((p) => p.id === initialProjectId)
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    if (initialProjectId && projects.some((p) => p.id === initialProjectId)) {
      return initialProjectId;
    }
    if (initialProjectId) return '';
    return projects[0]?.id || '';
  });

  const [prevInitialId, setPrevInitialId] = useState(initialProjectId);
  if (prevInitialId !== initialProjectId) {
    setPrevInitialId(initialProjectId);
    if (initialProjectId && projects.some((p) => p.id === initialProjectId)) {
      setSelectedProjectId(initialProjectId);
    } else if (initialProjectId) {
      setSelectedProjectId('');
    }
  }

  const [activeTab, setActiveTab] = useState<'overview' | 'files' | 'activity'>('overview');
  const [previewingMilestone, setPreviewingMilestone] = useState<ProjectMilestone | null>(null);
  const [requestingChangesMilestoneId, setRequestingChangesMilestoneId] = useState<string | null>(
    null
  );
  const [changeFeedback, setChangeFeedback] = useState(
    'Please make the Add to Cart button slightly larger on mobile screens.'
  );
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [showScopeModal, setShowScopeModal] = useState(false);
  const [scopeTitle, setScopeTitle] = useState('');
  const [scopeReason, setScopeReason] = useState('');
  const [scopeImpact, setScopeImpact] = useState('');
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeTitle, setDisputeTitle] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeAmount, setDisputeAmount] = useState('');
  const [submittingExtra, setSubmittingExtra] = useState(false);
  const [extraError, setExtraError] = useState('');

  const activeProject = projects.find((p) => p.id === selectedProjectId);

  const handleDownloadDeliverable = (milestone: ProjectMilestone) => {
    if (!milestone.deliverableFile) return;
    const file = milestone.deliverableFile;
    if (file.url && file.url.startsWith('/api/v1/files/')) {
      window.open(file.url, '_blank', 'noopener,noreferrer');
      return;
    }
    const blob =
      file.fileBlob ||
      new Blob(
        [
          `AIZDIGI Project Deliverable File\n` +
            `File: ${file.name}\n` +
            `Version: ${file.version}\n` +
            `Uploaded: ${file.uploadedAt}\n` +
            `Freelancer: ${activeProject?.freelancerName || 'Freelancer'}\n` +
            `Client: ${activeProject?.businessName || 'Client'}\n` +
            `Project: ${activeProject?.title || 'Project'}\n` +
            `Step: ${milestone.title}\n` +
            `Notes: ${file.notes || 'Deliverable package'}\n`,
        ],
        { type: 'text/plain;charset=utf-8' }
      );

    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = file.name.includes('.') ? file.name : `${file.name}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(objUrl);
  };

  if (isInvalidInitialProject) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4">
        <EmptyState
          icon={<AlertTriangle className="w-6 h-6 text-status-warning" />}
          title="Project not found"
          description={`We couldn’t find a project matching "${initialProjectId}".`}
          action={
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
            >
              View all projects
            </button>
          }
        />
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4">
        <EmptyState
          icon={<FolderKanban className="w-6 h-6" />}
          title="No active projects yet"
          description="When you and a verified professional accept project terms, your project workspace appears here."
          action={
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
            >
              Find a professional
            </button>
          }
        />
      </div>
    );
  }

  const handleConfirmChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestingChangesMilestoneId || !changeFeedback.trim()) return;
    onRequestChanges(activeProject.id, requestingChangesMilestoneId, changeFeedback.trim());
    setRequestingChangesMilestoneId(null);
    setChangeFeedback('');
  };

  const currentMilestone =
    activeProject.milestones.find((m) => m.status === 'Delivered') ||
    activeProject.milestones.find((m) => m.status === 'Changes requested') ||
    activeProject.milestones.find((m) => m.status !== 'Approved') ||
    activeProject.milestones[0];

  const allMilestonesApproved =
    activeProject.milestones.length > 0 &&
    activeProject.milestones.every((m) => m.status === 'Approved');

  const isProjectCompleted = activeProject.status === 'Completed';
  const uploadedFiles = activeProject.milestones.filter((m) => m.deliverableFile);

  return (
    <div data-screen-id="PROJ-02" className="max-w-6xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      {projects.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-semibold text-sectext shrink-0">Switch project:</span>
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProjectId(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                selectedProjectId === p.id
                  ? 'bg-brand text-white'
                  : 'bg-surface border border-line text-sectext hover:text-bodytext'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>
      )}

      <PageHeader
        eyebrow={activeProject.serviceCategory}
        title={activeProject.title}
        subtitle={`Working with ${activeProject.freelancerName} • ${activeProject.agreedTerms.timeline}`}
        screenId="PROJ-02"
        actions={
          <>
            <StatusBadge
              label={activeProject.status}
              tone={isProjectCompleted ? 'success' : 'info'}
              size="md"
            />
            <button
              type="button"
              onClick={() => onNavigate('messaging')}
              className="px-3.5 h-9 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Message {activeProject.freelancerName}</span>
            </button>
          </>
        }
      />

      {/* Completion Gate Banner */}
      {allMilestonesApproved && !isProjectCompleted && currentRole === 'business' && (
        <section className="bg-status-successtint border border-status-success/30 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-status-success block">
              All steps approved
            </span>
            <h3 className="text-base font-semibold text-bodytext">
              Ready to mark this project complete?
            </h3>
            <p className="text-xs text-sectext max-w-xl">
              Confirming completion records the project as finished in your Growth Plan and project history.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCompletionModal(true)}
            className="px-5 h-10 text-xs font-semibold text-white bg-status-success hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>Mark project complete</span>
          </button>
        </section>
      )}

      {isProjectCompleted && (
        <section className="bg-surface rounded-xl border border-status-success/30 p-5 space-y-3 shadow-subtle">
          <div className="flex items-center gap-2 text-status-success font-semibold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span>Project completed</span>
          </div>
          <p className="text-sm text-sectext">
            All milestone deliverables were approved and archived. You can return to your Growth Plan or ask the AI Advisor what to tackle next.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('growth-plan')}
              className="px-4 h-9 text-xs font-semibold text-brand bg-status-infotint rounded-lg inline-flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>View Growth Plan</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="px-4 h-9 text-xs font-semibold text-white bg-ai hover:bg-indigo-700 rounded-lg inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI Advisor what’s next</span>
            </button>
          </div>
        </section>
      )}

      {/* Workspace Tabs */}
      <div className="flex items-center gap-1.5 border-b border-line pb-2 overflow-x-auto text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-2 rounded-lg transition-colors shrink-0 ${
            activeTab === 'overview'
              ? 'bg-status-infotint text-brand'
              : 'text-sectext hover:text-bodytext hover:bg-secbg'
          }`}
        >
          Milestones & Progress
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('files')}
          className={`px-3.5 py-2 rounded-lg transition-colors shrink-0 ${
            activeTab === 'files'
              ? 'bg-status-infotint text-brand'
              : 'text-sectext hover:text-bodytext hover:bg-secbg'
          }`}
        >
          Files ({uploadedFiles.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('activity')}
          className={`px-3.5 py-2 rounded-lg transition-colors shrink-0 ${
            activeTab === 'activity'
              ? 'bg-status-infotint text-brand'
              : 'text-sectext hover:text-bodytext hover:bg-secbg'
          }`}
        >
          Activity & Terms
        </button>
      </div>

      {/* Main Content Grid: Left Workspace + Right Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {activeTab === 'overview' && (
            <>
              {/* Active Milestone Focus */}
              {currentMilestone && !isProjectCompleted && (
                <section className="bg-surface rounded-xl border border-brand/35 p-5 sm:p-6 shadow-subtle space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-brand">Current step</span>
                      <StatusBadge
                        label={currentMilestone.status}
                        tone={
                          currentMilestone.status === 'Approved'
                            ? 'success'
                            : currentMilestone.status === 'Delivered'
                            ? 'info'
                            : currentMilestone.status === 'Changes requested'
                            ? 'warning'
                            : 'neutral'
                        }
                      />
                    </div>
                    <span className="text-xs text-sectext tabular-nums">
                      Step amount:{' '}
                      <strong className="text-bodytext">
                        ₹{currentMilestone.amount.toLocaleString('en-IN')}
                      </strong>
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-bodytext">
                      {currentMilestone.title}
                    </h3>
                    <p className="text-xs text-sectext mt-1">
                      Due {currentMilestone.dueDate} • Assigned to {activeProject.freelancerName}
                    </p>
                  </div>

                  {currentMilestone.deliverableFile ? (
                    <div className="p-4 bg-page rounded-xl border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 rounded-lg bg-status-infotint text-brand shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <strong className="text-xs font-semibold text-bodytext block truncate">
                            {currentMilestone.deliverableFile.name}
                          </strong>
                          <span className="text-xs text-sectext block">
                            Version {currentMilestone.deliverableFile.version} • Uploaded{' '}
                            {currentMilestone.deliverableFile.uploadedAt}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewingMilestone(currentMilestone)}
                          className="px-3 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line rounded-lg inline-flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5 text-brand" />
                          <span>Review file</span>
                        </button>

                        {currentMilestone.status === 'Delivered' && currentRole === 'business' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setRequestingChangesMilestoneId(currentMilestone.id)}
                              className="px-3 h-9 text-xs font-semibold text-status-warning bg-status-warningtint hover:bg-amber-100 rounded-lg"
                            >
                              Request changes
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onApproveMilestone(activeProject.id, currentMilestone.id)
                              }
                              className="px-4 h-9 text-xs font-semibold text-white bg-status-success hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve step</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-page rounded-xl border border-dashed border-line text-xs text-sectext flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>
                          {activeProject.freelancerName} is working on this step. Files will appear here once uploaded.
                        </span>
                      </span>
                    </div>
                  )}
                </section>
              )}

              {/* All Milestones List */}
              <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
                <div className="px-5 py-4 border-b border-line flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-bodytext">All project steps</h3>
                  <span className="text-xs font-semibold text-brand tabular-nums">
                    {activeProject.progressPercentage}% complete
                  </span>
                </div>

                <div className="px-5 pt-3">
                  <div className="w-full h-2 bg-secbg rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand rounded-full transition-all duration-300"
                      style={{ width: `${activeProject.progressPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="divide-y divide-line mt-2">
                  {activeProject.milestones.map((ms, idx) => (
                    <div
                      key={ms.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5 tabular-nums ${
                            ms.status === 'Approved'
                              ? 'bg-status-success text-white'
                              : ms.status === 'Delivered'
                              ? 'bg-brand text-white'
                              : 'bg-secbg text-sectext'
                          }`}
                        >
                          {ms.status === 'Approved' ? '✓' : idx + 1}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-sm font-medium text-bodytext">{ms.title}</h4>
                          <p className="text-xs text-sectext">
                            Due {ms.dueDate} • ₹{ms.amount.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                      <StatusBadge
                        label={ms.status}
                        tone={
                          ms.status === 'Approved'
                            ? 'success'
                            : ms.status === 'Delivered'
                            ? 'info'
                            : ms.status === 'Changes requested'
                            ? 'warning'
                            : 'neutral'
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeTab === 'files' && (
            <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
              <div className="px-5 py-4 border-b border-line">
                <h3 className="text-sm font-semibold text-bodytext">Shared files</h3>
              </div>
              {uploadedFiles.length === 0 ? (
                <div className="p-8 text-center text-sm text-sectext">
                  No files have been uploaded for this project yet.
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {uploadedFiles.map((m) => (
                    <div
                      key={m.id}
                      className="p-4 sm:px-5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-5 h-5 text-brand shrink-0" />
                        <div className="min-w-0">
                          <strong className="text-sm font-medium text-bodytext block truncate">
                            {m.deliverableFile?.name}
                          </strong>
                          <span className="text-xs text-sectext">
                            Version {m.deliverableFile?.version} • {m.title}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewingMilestone(m)}
                          className="px-3 h-9 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadDeliverable(m)}
                          className="p-2 text-sectext hover:text-bodytext bg-page hover:bg-secbg border border-line rounded-lg"
                          title="Download file"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'activity' && (
            <section className="bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-bodytext mb-2">Agreed project scope</h3>
                <p className="text-sm text-sectext bg-page p-4 rounded-lg border border-line leading-relaxed">
                  {activeProject.agreedTerms.scope}
                </p>
              </div>
              <div className="space-y-3 border-t border-line pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-sectext">
                    Scope change requests ({activeProject.changeRequests?.length ?? 0})
                  </h4>
                  {onCreateChangeRequest && (
                    <button
                      type="button"
                      onClick={() => {
                        setExtraError('');
                        setShowScopeModal(true);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-brand bg-status-infotint rounded-lg"
                    >
                      Request scope change
                    </button>
                  )}
                </div>

                {activeProject.changeRequests && activeProject.changeRequests.length > 0 ? (
                  <div className="space-y-2.5 text-xs">
                    {activeProject.changeRequests.map((cr) => (
                      <div
                        key={cr.id}
                        className="p-3.5 bg-page rounded-lg border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <strong className="text-bodytext">{cr.title}</strong>
                            <StatusBadge
                              label={cr.status}
                              tone={
                                cr.status.toUpperCase() === 'APPROVED'
                                  ? 'success'
                                  : cr.status.toUpperCase() === 'DECLINED'
                                    ? 'error'
                                    : 'warning'
                              }
                            />
                          </div>
                          <p className="text-sectext">{cr.reason}</p>
                          <span className="text-sectext block">
                            {cr.impact ? `Impact: ${cr.impact} • ` : ''}
                            Logged {new Date(cr.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                        {cr.status.toUpperCase() === 'PENDING' && onDecideChangeRequest && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onDecideChangeRequest(activeProject.id, cr.id, {
                                  decision: 'DECLINED',
                                })
                              }
                              className="px-2.5 py-1.5 text-xs font-semibold text-status-error bg-status-errortint rounded-lg"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDecideChangeRequest(activeProject.id, cr.id, {
                                  decision: 'APPROVED',
                                })
                              }
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-status-success rounded-lg"
                            >
                              Approve
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-sectext">
                    No scope change requests logged. Accepted date: {activeProject.agreedTerms.acceptedDate}.
                  </p>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Right Summary Column */}
        <aside className="lg:col-span-4 bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-4">
          <h3 className="text-sm font-semibold text-bodytext border-b border-line pb-3">
            Project summary
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-xs text-sectext">Freelancer</span>
              <strong className="text-bodytext font-medium">{activeProject.freelancerName}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-xs text-sectext">Agreed budget</span>
              <strong className="text-bodytext font-semibold tabular-nums">
                ₹{activeProject.agreedTerms.totalAmount.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-xs text-sectext">Timeline</span>
              <span className="text-bodytext font-medium">{activeProject.agreedTerms.timeline}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-xs text-sectext">Payment terms</span>
              <span className="text-bodytext text-xs text-right">
                {activeProject.agreedTerms.pricingModel}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-line space-y-3">
            <p className="text-xs text-sectext leading-relaxed">
              Need to adjust the scope or ask a question? Send a message or log a formal change request.
            </p>
            {onReportDispute && (
              <button
                type="button"
                onClick={() => {
                  setExtraError('');
                  setShowDisputeModal(true);
                }}
                className="w-full h-9 text-xs font-semibold text-status-error bg-status-errortint/60 hover:bg-status-errortint rounded-lg"
              >
                Report dispute to Admin
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* File Preview Modal */}
      {previewingMilestone && previewingMilestone.deliverableFile && (
        <ModalShell
          title={previewingMilestone.deliverableFile.name}
          subtitle={previewingMilestone.title}
          onClose={() => setPreviewingMilestone(null)}
          maxWidth="xl"
          footer={
            <>
              <button
                type="button"
                onClick={() => handleDownloadDeliverable(previewingMilestone)}
                className="px-4 py-2 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line rounded-lg inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-brand" />
                <span>Download file</span>
              </button>
              {previewingMilestone.status === 'Delivered' && currentRole === 'business' && (
                <button
                  type="button"
                  onClick={() => {
                    onApproveMilestone(activeProject.id, previewingMilestone.id);
                    setPreviewingMilestone(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-status-success hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve step</span>
                </button>
              )}
            </>
          }
        >
          <div className="p-6 bg-page rounded-xl border border-line text-center space-y-3">
            <div className="w-14 h-14 rounded-xl bg-status-infotint text-brand flex items-center justify-center mx-auto">
              <FileText className="w-7 h-7" />
            </div>
            <h4 className="font-semibold text-bodytext text-sm">{activeProject.title}</h4>
            <p className="text-xs text-sectext max-w-md mx-auto leading-relaxed">
              {previewingMilestone.deliverableFile.notes ||
                'Shared file package ready for your review.'}
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-sectext bg-surface px-3 py-1 rounded-full border border-line">
              <span>Version {previewingMilestone.deliverableFile.version}</span>
              <span>• Uploaded {previewingMilestone.deliverableFile.uploadedAt}</span>
              <span>• {previewingMilestone.deliverableFile.size || '4.2 MB'}</span>
            </div>
          </div>
        </ModalShell>
      )}

      {/* Request Changes Modal */}
      {requestingChangesMilestoneId && (
        <ModalShell
          title="Request changes"
          subtitle={`Explain what needs updating for ${activeProject.freelancerName}`}
          onClose={() => setRequestingChangesMilestoneId(null)}
          maxWidth="md"
        >
          <form onSubmit={handleConfirmChanges} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Your feedback <span className="text-status-error">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={changeFeedback}
                onChange={(e) => setChangeFeedback(e.target.value)}
                placeholder="Describe what you’d like changed..."
                className="w-full p-3 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setRequestingChangesMilestoneId(null)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-status-warning hover:bg-amber-700 rounded-lg"
              >
                Send change request
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Completion Confirmation Modal */}
      {showCompletionModal && (
        <ModalShell
          title="Mark project complete"
          onClose={() => setShowCompletionModal(false)}
          maxWidth="md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setShowCompletionModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onConfirmProjectCompletion) {
                    onConfirmProjectCompletion(activeProject.id);
                  }
                  setShowCompletionModal(false);
                }}
                className="px-5 py-2 text-xs font-semibold text-white bg-status-success hover:bg-emerald-800 rounded-lg"
              >
                Confirm completion
              </button>
            </>
          }
        >
          <p className="text-sm text-sectext leading-relaxed">
            Confirm that you’ve received all deliverables for{' '}
            <strong className="text-bodytext">{activeProject.title}</strong> from{' '}
            <strong className="text-bodytext">{activeProject.freelancerName}</strong>.
          </p>
        </ModalShell>
      )}

      {showScopeModal && onCreateChangeRequest && (
        <ModalShell
          title="Request scope change"
          subtitle={activeProject.title}
          onClose={() => setShowScopeModal(false)}
          maxWidth="md"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!scopeTitle.trim() || !scopeReason.trim()) return;
              setExtraError('');
              setSubmittingExtra(true);
              try {
                await onCreateChangeRequest(activeProject.id, {
                  title: scopeTitle.trim(),
                  reason: scopeReason.trim(),
                  impact: scopeImpact.trim() || undefined,
                });
                setShowScopeModal(false);
                setScopeTitle('');
                setScopeReason('');
                setScopeImpact('');
              } catch (err) {
                setExtraError(err instanceof Error ? err.message : 'Unable to submit change request.');
              } finally {
                setSubmittingExtra(false);
              }
            }}
            className="space-y-4 text-sm"
          >
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Change title</label>
              <input
                type="text"
                required
                value={scopeTitle}
                onChange={(e) => setScopeTitle(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Reason</label>
              <textarea
                required
                rows={3}
                value={scopeReason}
                onChange={(e) => setScopeReason(e.target.value)}
                className="w-full p-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Timeline or price impact (optional)
              </label>
              <input
                type="text"
                value={scopeImpact}
                onChange={(e) => setScopeImpact(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            {extraError && (
              <div className="p-2.5 bg-status-errortint text-status-error text-xs rounded-lg">
                {extraError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowScopeModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingExtra}
                className="px-4 py-2 text-xs font-semibold text-white bg-brand rounded-lg disabled:opacity-50"
              >
                {submittingExtra ? 'Submitting...' : 'Submit request'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {showDisputeModal && onReportDispute && (
        <ModalShell
          title="Report project dispute"
          subtitle="Escalated issues are reviewed by Platform Operations"
          onClose={() => setShowDisputeModal(false)}
          maxWidth="md"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!disputeTitle.trim() || !disputeReason.trim()) return;
              setExtraError('');
              setSubmittingExtra(true);
              try {
                await onReportDispute({
                  projectId: activeProject.id,
                  title: disputeTitle.trim(),
                  reason: disputeReason.trim(),
                  amountInr: disputeAmount ? Number(disputeAmount) : undefined,
                });
                setShowDisputeModal(false);
                setDisputeTitle('');
                setDisputeReason('');
                setDisputeAmount('');
              } catch (err) {
                setExtraError(err instanceof Error ? err.message : 'Unable to submit dispute.');
              } finally {
                setSubmittingExtra(false);
              }
            }}
            className="space-y-4 text-sm"
          >
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Dispute title</label>
              <input
                type="text"
                required
                value={disputeTitle}
                onChange={(e) => setDisputeTitle(e.target.value)}
                placeholder="e.g. Unresolved milestone deliverable issue"
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Details</label>
              <textarea
                required
                rows={3}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="w-full p-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Disputed amount (INR, optional)
              </label>
              <input
                type="number"
                min="0"
                value={disputeAmount}
                onChange={(e) => setDisputeAmount(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            {extraError && (
              <div className="p-2.5 bg-status-errortint text-status-error text-xs rounded-lg">
                {extraError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowDisputeModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingExtra}
                className="px-4 py-2 text-xs font-semibold text-white bg-status-error rounded-lg disabled:opacity-50"
              >
                {submittingExtra ? 'Submitting...' : 'Submit dispute'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
