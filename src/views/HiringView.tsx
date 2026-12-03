import React, { useState, useMemo } from 'react';
import {
  FileCheck,
  CheckCircle2,
  Send,
  ShieldCheck,
  History,
  FolderKanban,
} from 'lucide-react';
import type { FreelancerProfile, HiringRequest, HiringProposalVersion, UserRole } from '../types';
import { PageHeader, StatusBadge, EmptyState, ModalShell } from '../components/ui';

const generateRequestId = () => `req_${Date.now()}`;

interface Props {
  selectedFreelancer?: FreelancerProfile | null;
  requests: HiringRequest[];
  currentRole?: UserRole;
  onSendHiringRequest: (req: HiringRequest) => Promise<void> | void;
  onCounterProposal?: (requestId: string, newProposal: HiringProposalVersion) => Promise<void> | void;
  onAcceptLatestProposal?: (
    requestId: string,
    versionNumber: number,
    actor: 'business' | 'freelancer'
  ) => Promise<void> | void;
  onDeclineRequest?: (requestId: string, reason: string) => Promise<void> | void;
  onWithdrawRequest?: (requestId: string) => Promise<void> | void;
  onNavigate: (view: string, extra?: any) => void;
  selectedRequestId?: string;
  initialTab?: 'create' | 'list';
  showAgreementForRequestId?: string;
  isStartedRequestId?: string;
}

export const HiringView: React.FC<Props> = ({
  selectedFreelancer,
  requests,
  currentRole = 'business',
  onSendHiringRequest,
  onCounterProposal,
  onAcceptLatestProposal,
  onDeclineRequest,
  onWithdrawRequest,
  onNavigate,
  selectedRequestId,
  initialTab,
  showAgreementForRequestId,
  isStartedRequestId,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'list'>(
    initialTab || (selectedFreelancer && currentRole === 'business' ? 'create' : 'list')
  );
  const [selectedRequestIdState, setSelectedRequestIdState] = useState<string | null>(() => {
    return selectedRequestId || showAgreementForRequestId || isStartedRequestId || null;
  });

  const selectedRequest = useMemo(() => {
    if (!selectedRequestIdState) return null;
    return requests.find((r) => r.id === selectedRequestIdState) || null;
  }, [requests, selectedRequestIdState]);

  const setSelectedRequest = (req: HiringRequest | null) => {
    setSelectedRequestIdState(req ? req.id : null);
  };

  const [projectTitle, setProjectTitle] = useState(
    selectedFreelancer ? `Project with ${selectedFreelancer.name}` : ''
  );
  const [scopeRequirements, setScopeRequirements] = useState('');
  const [budget, setBudget] = useState(selectedFreelancer ? selectedFreelancer.startingPrice : 30000);
  const [timeline, setTimeline] = useState('3 Weeks');
  const [pricingModel, setPricingModel] = useState<'Hourly' | 'Project' | 'Milestone'>('Project');

  const [showCounterModal, setShowCounterModal] = useState(false);
  const [counterBudget, setCounterBudget] = useState(0);
  const [counterTimeline, setCounterTimeline] = useState('');
  const [counterScope, setCounterScope] = useState('');
  const [counterNotes, setCounterNotes] = useState('');

  const [showAgreementModal, setShowAgreementModal] = useState(!!showAgreementForRequestId);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReasonText, setDeclineReasonText] = useState('');

  const [prevRouteKey, setPrevRouteKey] = useState(
    `${initialTab}_${selectedRequestId}_${showAgreementForRequestId}_${isStartedRequestId}_${selectedFreelancer?.id}`
  );
  const nextRouteKey = `${initialTab}_${selectedRequestId}_${showAgreementForRequestId}_${isStartedRequestId}_${selectedFreelancer?.id}`;
  if (prevRouteKey !== nextRouteKey) {
    setPrevRouteKey(nextRouteKey);
    const nextReqId = selectedRequestId || showAgreementForRequestId || isStartedRequestId || null;
    setSelectedRequestIdState(nextReqId);
    setShowAgreementModal(Boolean(showAgreementForRequestId));
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (!nextReqId && currentRole === 'business' && selectedFreelancer) {
      setActiveTab('create');
    } else if (nextReqId) {
      setActiveTab('list');
    }
    if (selectedFreelancer) {
      setProjectTitle(`Project with ${selectedFreelancer.name}`);
      setBudget(selectedFreelancer.startingPrice);
    }
  }

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFreelancer) return;

    const initialProposal: HiringProposalVersion = {
      version: 1,
      proposedBy: 'business',
      createdAt: 'Today',
      budget: Number(budget),
      timeline,
      pricingModel,
      scopeRequirements,
      notes: 'Initial project request',
    };

    const newReq: HiringRequest = {
      id: generateRequestId(),
      freelancerId: selectedFreelancer.id,
      freelancerName: selectedFreelancer.name,
      freelancerAvatar: selectedFreelancer.avatar,
      serviceCategory: selectedFreelancer.categories[0] || 'Website Design & Development',
      projectTitle,
      scopeRequirements,
      budget: Number(budget),
      timeline,
      pricingModel,
      status: 'Requested',
      createdDate: 'Today',
      currentVersion: 1,
      proposals: [initialProposal],
      businessAcceptedVersion: 1,
      freelancerAcceptedVersion: null,
      acceptedByBusiness: true,
      acceptedByFreelancer: false,
    };

    onSendHiringRequest(newReq);
    setActiveTab('list');
  };

  const handleOpenNegotiation = (req: HiringRequest) => {
    setSelectedRequest(req);
    const latest = req.proposals[req.proposals.length - 1];
    setCounterBudget(latest?.budget || req.budget);
    setCounterTimeline(latest?.timeline || req.timeline);
    setCounterScope(latest?.scopeRequirements || req.scopeRequirements);
    setCounterNotes('');
  };

  const handleSendCounter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !onCounterProposal) return;

    const newVersionNum = selectedRequest.proposals.length + 1;
    const newVersion: HiringProposalVersion = {
      version: newVersionNum,
      proposedBy: currentRole === 'freelancer' ? 'freelancer' : 'business',
      createdAt: 'Just now',
      budget: Number(counterBudget),
      timeline: counterTimeline,
      pricingModel: selectedRequest.pricingModel,
      scopeRequirements: counterScope,
      notes: counterNotes.trim() || `Updated terms v${newVersionNum}`,
    };

    onCounterProposal(selectedRequest.id, newVersion);
    setShowCounterModal(false);
  };

  return (
    <div data-screen-id="HIRE-02" className="max-w-5xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Requests & agreements"
        title={currentRole === 'freelancer' ? 'Client requests' : 'Hiring requests'}
        subtitle="Review project scope, discuss terms together, and confirm before starting work."
        screenId="HIRE-02"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`px-3.5 h-9 text-xs font-semibold rounded-lg transition-colors ${
                activeTab === 'list'
                  ? 'bg-brand text-white'
                  : 'bg-surface border border-line text-bodytext hover:bg-secbg'
              }`}
            >
              All requests ({requests.length})
            </button>
            {currentRole === 'business' && selectedFreelancer && (
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className={`px-3.5 h-9 text-xs font-semibold rounded-lg transition-colors ${
                  activeTab === 'create'
                    ? 'bg-brand text-white'
                    : 'bg-surface border border-line text-bodytext hover:bg-secbg'
                }`}
              >
                New request
              </button>
            )}
          </div>
        }
      />

      {/* CREATE NEW HIRING REQUEST (HIRE-01) */}
      {activeTab === 'create' && currentRole === 'business' && selectedFreelancer && (
        <form
          data-screen-id="HIRE-01"
          onSubmit={handleSubmitRequest}
          className="bg-surface rounded-xl border border-line p-6 sm:p-8 shadow-subtle space-y-6"
        >
          <div className="border-b border-line pb-4">
            <h2 className="text-lg font-semibold text-bodytext">
              Start a project request with {selectedFreelancer.name}
            </h2>
            <p className="text-xs text-sectext mt-0.5">
              Describe what you need in simple words. You can refine budget or timeline together before finalizing.
            </p>
          </div>

          <div className="p-4 bg-page rounded-xl border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={selectedFreelancer.avatar}
                alt={selectedFreelancer.name}
                className="w-11 h-11 rounded-full object-cover border border-line"
              />
              <div>
                <strong className="text-sm font-semibold text-bodytext block">
                  {selectedFreelancer.name}
                </strong>
                <span className="text-xs text-sectext">{selectedFreelancer.headline}</span>
              </div>
            </div>
            <span className="text-xs font-medium text-brand bg-status-infotint px-3 py-1 rounded-full w-fit">
              {selectedFreelancer.categories[0]}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Project title <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g. AuraCraft Online Store"
                className="w-full h-11 px-3.5 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                How would you like to pay?
              </label>
              <select
                value={pricingModel}
                onChange={(e) => setPricingModel(e.target.value as any)}
                className="w-full h-11 px-3 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
              >
                <option value="Project">Fixed project price</option>
                <option value="Milestone">By milestone step</option>
                <option value="Hourly">Hourly rate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Estimated budget (₹) <span className="text-status-error">*</span>
              </label>
              <input
                type="number"
                required
                min={1000}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full h-11 px-3.5 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Target timeline <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                placeholder="e.g. 3 Weeks"
                className="w-full h-11 px-3.5 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                What do you need done? <span className="text-status-error">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={scopeRequirements}
                onChange={(e) => setScopeRequirements(e.target.value)}
                placeholder="Describe the work, pages, or materials you want delivered..."
                className="w-full p-3.5 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
              />
            </div>
          </div>

          <div className="p-3.5 bg-status-infotint text-brand rounded-lg border border-brand/20 text-xs leading-relaxed">
            Work starts only after both you and {selectedFreelancer.name} confirm the same project terms.
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className="px-4 h-10 text-xs font-semibold text-sectext hover:text-bodytext"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5 shadow-subtle"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send request</span>
            </button>
          </div>
        </form>
      )}

      {/* REQUESTS LIST (HIRE-02) */}
      {activeTab === 'list' && (
        <div className="space-y-5">
          {requests.length === 0 ? (
            <EmptyState
              icon={<FileCheck className="w-5 h-5" />}
              title="No hiring requests yet"
              description="Browse verified professionals and send a request when you find someone who fits your project."
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
                >
                  Find a professional
                </button>
              }
            />
          ) : (
            requests.map((req) => {
              const latestProposal = req.proposals[req.proposals.length - 1];
              const isBusinessAccepted = req.businessAcceptedVersion === req.currentVersion;
              const isFreelancerAccepted = req.freelancerAcceptedVersion === req.currentVersion;
              const isMutuallyAccepted = isBusinessAccepted && isFreelancerAccepted;
              const isOneSidedAccepted =
                (isBusinessAccepted && !isFreelancerAccepted) ||
                (!isBusinessAccepted && isFreelancerAccepted);

              return (
                <article
                  key={req.id}
                  className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-5"
                >
                  {/* Top Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={req.freelancerAvatar}
                        alt={req.freelancerName}
                        className="w-11 h-11 rounded-full object-cover border border-line shrink-0"
                      />
                      <div>
                        <h3 className="text-base font-semibold text-bodytext">{req.projectTitle}</h3>
                        <p className="text-xs text-sectext mt-0.5">
                          <strong className="text-bodytext font-medium">{req.freelancerName}</strong> •{' '}
                          {req.serviceCategory}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-medium text-sectext bg-page px-2.5 py-0.5 rounded-full border border-line tabular-nums">
                        Proposal v{req.currentVersion}
                      </span>
                      <StatusBadge
                        label={
                          isMutuallyAccepted
                            ? 'Agreed & active'
                            : isOneSidedAccepted
                            ? `Waiting for ${isBusinessAccepted ? req.freelancerName : 'client'}`
                            : req.status
                        }
                        tone={
                          isMutuallyAccepted ? 'success' : isOneSidedAccepted ? 'warning' : 'info'
                        }
                      />
                    </div>
                  </div>

                  {/* Step Indicator */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div
                      className={`p-2.5 rounded-lg border text-center font-medium ${
                        req.proposals.length >= 1
                          ? 'bg-status-infotint/60 border-brand/25 text-brand'
                          : 'bg-page border-line text-sectext'
                      }`}
                    >
                      1. Request sent
                    </div>
                    <div
                      className={`p-2.5 rounded-lg border text-center font-medium ${
                        isOneSidedAccepted || isMutuallyAccepted
                          ? 'bg-status-infotint/60 border-brand/25 text-brand'
                          : 'bg-page border-line text-sectext'
                      }`}
                    >
                      2. Terms reviewed
                    </div>
                    <div
                      className={`p-2.5 rounded-lg border text-center font-medium ${
                        isMutuallyAccepted
                          ? 'bg-status-successtint border-status-success/25 text-status-success'
                          : 'bg-page border-line text-sectext'
                      }`}
                    >
                      3. Both agreed
                    </div>
                  </div>

                  {/* Key Terms */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-page p-4 rounded-xl border border-line text-sm">
                    <div>
                      <span className="text-xs text-sectext block">Budget</span>
                      <strong className="text-bodytext font-semibold tabular-nums">
                        ₹{(latestProposal?.budget || req.budget).toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-xs text-sectext block">Timeline</span>
                      <strong className="text-bodytext font-semibold">
                        {latestProposal?.timeline || req.timeline}
                      </strong>
                    </div>
                    <div>
                      <span className="text-xs text-sectext block">Payment setup</span>
                      <strong className="text-bodytext font-semibold">
                        {latestProposal?.pricingModel || req.pricingModel}
                      </strong>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <span className="text-xs font-semibold text-sectext block">What is included</span>
                    <p className="text-bodytext leading-relaxed bg-page p-3.5 rounded-lg border border-line">
                      {latestProposal?.scopeRequirements || req.scopeRequirements}
                    </p>
                  </div>

                  {req.proposals.length > 1 && (
                    <div className="p-3.5 bg-page rounded-xl border border-line space-y-2 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-bodytext">
                        <History className="w-3.5 h-3.5 text-brand" />
                        <span>Previous versions ({req.proposals.length})</span>
                      </div>
                      <div className="space-y-1.5 pl-3 border-l-2 border-brand/25">
                        {req.proposals.map((prop) => (
                          <div key={prop.version} className="text-sectext">
                            <strong className="text-bodytext">v{prop.version}</strong> ({prop.createdAt}{' '}
                            by {prop.proposedBy}): ₹{prop.budget.toLocaleString('en-IN')} • {prop.timeline}
                            {prop.notes ? ` — ${prop.notes}` : ''}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Acceptance Status Row */}
                  <div className="px-3.5 py-2.5 rounded-lg border border-line bg-page text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span
                        className={`font-medium ${
                          isBusinessAccepted ? 'text-status-success' : 'text-sectext'
                        }`}
                      >
                        {isBusinessAccepted
                          ? `✓ Business confirmed (v${req.businessAcceptedVersion})`
                          : '○ Business pending'}
                      </span>
                      <span className="text-sectext">•</span>
                      <span
                        className={`font-medium ${
                          isFreelancerAccepted ? 'text-status-success' : 'text-sectext'
                        }`}
                      >
                        {isFreelancerAccepted
                          ? `✓ Freelancer confirmed (v${req.freelancerAcceptedVersion})`
                          : '○ Freelancer pending'}
                      </span>
                    </div>
                    <span className="text-sectext">Sent {req.createdDate}</span>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {!isMutuallyAccepted && onWithdrawRequest && (
                        <button
                          type="button"
                          onClick={() => onWithdrawRequest(req.id)}
                          className="text-xs text-status-error hover:underline font-medium"
                        >
                          Withdraw request
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isMutuallyAccepted ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('project')}
                          className="px-4 h-10 text-xs font-semibold text-white bg-status-success hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5"
                        >
                          <FolderKanban className="w-4 h-4" />
                          <span>Open project</span>
                        </button>
                      ) : req.status === 'Declined' || req.status === 'Withdrawn' ? (
                        <span className="text-xs text-sectext">
                          {req.declineReason || `Request ${req.status.toLowerCase()}`}
                        </span>
                      ) : (
                        <>
                          {currentRole === 'freelancer' && onDeclineRequest && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRequest(req);
                                setDeclineReasonText('');
                                setShowDeclineModal(true);
                              }}
                              className="px-3.5 h-9 text-xs font-semibold text-status-error bg-status-errortint hover:bg-red-100 rounded-lg transition-colors"
                            >
                              Decline
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              handleOpenNegotiation(req);
                              setShowCounterModal(true);
                            }}
                            className="px-3.5 h-9 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg transition-colors"
                          >
                            Suggest changes
                          </button>

                          {currentRole === 'business' && !isBusinessAccepted && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRequest(req);
                                setShowAgreementModal(true);
                              }}
                              className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Accept terms (v{req.currentVersion})</span>
                            </button>
                          )}

                          {currentRole === 'freelancer' && !isFreelancerAccepted && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRequest(req);
                                setShowAgreementModal(true);
                              }}
                              className="px-4 h-9 text-xs font-semibold text-white bg-verify hover:bg-teal-800 rounded-lg inline-flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Accept terms (v{req.currentVersion})</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Suggest Changes Modal (HIRE-03) */}
      {showCounterModal && selectedRequest && (
        <ModalShell
          title="Suggest updated terms"
          subtitle={`Creates proposal v${selectedRequest.proposals.length + 1} for both sides to review`}
          onClose={() => setShowCounterModal(false)}
          maxWidth="lg"
        >
          <form data-screen-id="HIRE-03" onSubmit={handleSendCounter} className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Proposed budget (₹)
                </label>
                <input
                  type="number"
                  required
                  value={counterBudget}
                  onChange={(e) => setCounterBudget(Number(e.target.value))}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg text-bodytext tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Proposed timeline
                </label>
                <input
                  type="text"
                  required
                  value={counterTimeline}
                  onChange={(e) => setCounterTimeline(e.target.value)}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg text-bodytext"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Project scope
                </label>
                <textarea
                  required
                  rows={3}
                  value={counterScope}
                  onChange={(e) => setCounterScope(e.target.value)}
                  className="w-full p-3 bg-page border border-lineinput/60 rounded-lg text-bodytext"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Note about changes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Added time for mobile testing"
                  value={counterNotes}
                  onChange={(e) => setCounterNotes(e.target.value)}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg text-bodytext"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => setShowCounterModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
              >
                Send updated terms
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Agreement Review Modal (HIRE-04) */}
      {showAgreementModal && selectedRequest && (
        <ModalShell
          title="Confirm project terms"
          subtitle="Both parties confirm the exact same details before starting"
          onClose={() => setShowAgreementModal(false)}
          maxWidth="lg"
          footer={
            <>
              <button
                type="button"
                onClick={() => setShowAgreementModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Review again
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onAcceptLatestProposal) {
                    onAcceptLatestProposal(
                      selectedRequest.id,
                      selectedRequest.currentVersion,
                      currentRole === 'freelancer' ? 'freelancer' : 'business'
                    );
                  }
                  setShowAgreementModal(false);
                }}
                className="px-5 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm agreement</span>
              </button>
            </>
          }
        >
          <div data-screen-id="HIRE-04" className="space-y-4 text-sm">
            <div className="space-y-2.5 bg-page p-4 rounded-xl border border-line">
              <div className="flex justify-between gap-4">
                <span className="text-sectext">Project</span>
                <strong className="text-bodytext text-right">{selectedRequest.projectTitle}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-sectext">Freelancer</span>
                <strong className="text-bodytext">{selectedRequest.freelancerName}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-sectext">Budget</span>
                <strong className="text-brand tabular-nums">
                  ₹
                  {(
                    selectedRequest.proposals[selectedRequest.proposals.length - 1]?.budget ||
                    selectedRequest.budget
                  ).toLocaleString('en-IN')}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-sectext">Timeline</span>
                <strong className="text-bodytext">
                  {selectedRequest.proposals[selectedRequest.proposals.length - 1]?.timeline ||
                    selectedRequest.timeline}
                </strong>
              </div>
              <div className="pt-2.5 border-t border-line">
                <span className="text-xs text-sectext block mb-1">Scope</span>
                <p className="text-bodytext leading-relaxed">
                  {selectedRequest.proposals[selectedRequest.proposals.length - 1]
                    ?.scopeRequirements || selectedRequest.scopeRequirements}
                </p>
              </div>
            </div>

            <div className="p-3 bg-status-infotint text-brand rounded-lg border border-brand/20 text-xs flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Once both sides confirm, the project workspace and milestone tracker are created automatically.
              </span>
            </div>
          </div>
        </ModalShell>
      )}

      {/* Decline Hiring Request Modal */}
      {showDeclineModal && selectedRequest && (
        <ModalShell
          title="Decline hiring request"
          subtitle={`Share a brief reason with ${selectedRequest.projectTitle}`}
          onClose={() => setShowDeclineModal(false)}
          maxWidth="md"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!declineReasonText.trim() || !onDeclineRequest) return;
              await onDeclineRequest(selectedRequest.id, declineReasonText.trim());
              setShowDeclineModal(false);
            }}
            className="space-y-4 text-sm"
          >
            <textarea
              required
              rows={3}
              placeholder="e.g. Timeline conflicts with current client milestones..."
              value={declineReasonText}
              onChange={(e) => setDeclineReasonText(e.target.value)}
              className="w-full p-3 bg-page border border-lineinput/60 rounded-lg"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowDeclineModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-status-error hover:bg-red-800 rounded-lg"
              >
                Decline request
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
