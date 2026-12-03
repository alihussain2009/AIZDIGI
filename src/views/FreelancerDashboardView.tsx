import React, { useState } from 'react';
import {
  CheckCircle2,
  Upload,
  ShieldCheck,
  MessageSquare,
  Star,
  X,
  Send,
  Briefcase,
  User,
  Award,
  Calendar,
  FolderKanban,
  Inbox,
  Wallet,
  Info,
} from 'lucide-react';
import type {
  FreelancerProfile,
  Project,
  HiringRequest,
  ServiceCategory,
} from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { PageHeader, StatusBadge, EmptyState, ModalShell } from '../components/ui';
import { Trash2, Plus } from 'lucide-react';

interface Props {
  freelancer: FreelancerProfile;
  categories?: ServiceCategory[];
  projects?: Project[];
  requests?: HiringRequest[];
  activeSubView?: string;
  onNavigate: (view: string, extra?: any) => void;
  onUploadDeliverable?: (
    projectId: string,
    milestoneId: string,
    fileName: string,
    fileBlob?: Blob,
    notes?: string
  ) => Promise<void> | void;
  onUpdateProfile?: (payload: {
    headline?: string;
    bio?: string;
    location?: string;
    skills?: string[];
    experienceYears?: number;
    availability?: string;
    pricingModel?: string;
    startingPrice?: number;
  }) => Promise<void>;
  onUpdateServices?: (categoryIds: string[], pricingModel: string, rateAmount: number) => Promise<void>;
  onAddPortfolio?: (payload: {
    title: string;
    description?: string;
    categoryIdOrSlug?: string;
    externalUrl?: string;
    file?: File;
  }) => Promise<void>;
  onRemovePortfolio?: (itemId: string) => Promise<void>;
  onAddCertification?: (payload: {
    name: string;
    issuer: string;
    issueYear: number;
    credentialUrl?: string;
    file?: File;
  }) => Promise<void>;
  onRemoveCertification?: (certId: string) => Promise<void>;
  onSubmitVerification?: (payload: {
    identityDocType: string;
    portfolioLink?: string;
    notes?: string;
    file?: File;
  }) => Promise<void>;
}

const resolveFreelancerTab = (subView?: string): string => {
  if (subView === 'pro-verification') return 'verification';
  if (subView === 'pro-profile' || subView === 'pro-onboarding' || subView === 'pro-preview')
    return 'profile';
  if (subView === 'pro-services') return 'services';
  if (subView === 'pro-portfolio') return 'portfolio';
  if (subView === 'pro-certifications') return 'certifications';
  if (subView === 'pro-availability') return 'availability';
  if (subView === 'pro-reviews') return 'reviews';
  if (subView === 'pro-requests') return 'requests';
  if (subView === 'pro-projects') return 'projects';
  if (subView === 'pro-account') return 'account';
  return 'overview';
};

export const FreelancerDashboardView: React.FC<Props> = ({
  freelancer,
  categories = [],
  projects = [],
  requests = [],
  activeSubView,
  onNavigate,
  onUploadDeliverable,
  onUpdateProfile,
  onUpdateServices,
  onAddPortfolio,
  onRemovePortfolio,
  onAddCertification,
  onRemoveCertification,
  onSubmitVerification,
}) => {
  const [verificationStatus, setVerificationStatus] = useState(freelancer.verificationStatus);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>('ms_2');
  const [deliverableFileName, setDeliverableFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [deliverableNotes, setDeliverableNotes] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [modalError, setModalError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  // Editable Profile State
  const [headline, setHeadline] = useState(freelancer.headline);
  const [location, setLocation] = useState(freelancer.location);
  const [bio, setBio] = useState(freelancer.bio);
  const [skillsInput, setSkillsInput] = useState(freelancer.skills.join(', '));
  const [experienceYears, setExperienceYears] = useState(freelancer.experienceYears);
  const [availability, setAvailability] = useState(freelancer.availability);
  const [pricingModel, setPricingModel] = useState<string>(freelancer.pricingModel);
  const [startingPrice, setStartingPrice] = useState(freelancer.startingPrice);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    () =>
      freelancer.serviceDetails?.map((s) => s.categoryId) ||
      categories
        .filter((c) => freelancer.categories.includes(c.name))
        .map((c) => c.id)
  );

  // Portfolio & certification add forms
  const [newPortfolioTitle, setNewPortfolioTitle] = useState('');
  const [newPortfolioCategory, setNewPortfolioCategory] = useState('');
  const [newPortfolioUrl, setNewPortfolioUrl] = useState('');
  const [newPortfolioFile, setNewPortfolioFile] = useState<File | null>(null);

  const [newCertName, setNewCertName] = useState('');
  const [newCertIssuer, setNewCertIssuer] = useState('');
  const [newCertYear, setNewCertYear] = useState(() => new Date().getFullYear());
  const [newCertFile, setNewCertFile] = useState<File | null>(null);

  const [govIdFile, setGovIdFile] = useState<File | null>(null);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [activeTab, setActiveTab] = useState<string>(() => resolveFreelancerTab(activeSubView));

  const [prevSubView, setPrevSubView] = useState(activeSubView);
  if (prevSubView !== activeSubView) {
    setPrevSubView(activeSubView);
    if (activeSubView) {
      setActiveTab(resolveFreelancerTab(activeSubView));
    }
  }

  const [prevProfileSyncKey, setPrevProfileSyncKey] = useState(
    `${freelancer.id}_${freelancer.verificationStatus}_${freelancer.headline}_${freelancer.categories.join(',')}`
  );
  const nextSyncKey = `${freelancer.id}_${freelancer.verificationStatus}_${freelancer.headline}_${freelancer.categories.join(',')}`;
  if (prevProfileSyncKey !== nextSyncKey) {
    setPrevProfileSyncKey(nextSyncKey);
    setVerificationStatus(freelancer.verificationStatus);
    setHeadline(freelancer.headline);
    setLocation(freelancer.location);
    setBio(freelancer.bio);
    setSkillsInput(freelancer.skills.join(', '));
    setExperienceYears(freelancer.experienceYears);
    setAvailability(freelancer.availability);
    setPricingModel(freelancer.pricingModel);
    setStartingPrice(freelancer.startingPrice);
    setSelectedCategoryIds(
      freelancer.serviceDetails?.map((s) => s.categoryId) ||
        categories.filter((c) => freelancer.categories.includes(c.name)).map((c) => c.id)
    );
  }

  const [govIdType, setGovIdType] = useState('Aadhaar / Passport');
  const [portfolioLink, setPortfolioLink] = useState(
    () => freelancer.portfolio.find((p) => p.externalUrl)?.externalUrl || ''
  );
  const [certIssuer, setCertIssuer] = useState('');

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0];
  const effectiveMilestoneId =
    activeProject?.milestones.some((m) => m.id === selectedMilestoneId)
      ? selectedMilestoneId
      : activeProject?.milestones.find((m) => m.status !== 'Approved')?.id ||
        activeProject?.milestones[0]?.id ||
        selectedMilestoneId;
  const pendingRequestsCount = requests.filter((r) => r.status === 'Requested').length;

  const readinessChecklist = [
    {
      label: 'Professional title (headline)',
      done: Boolean((headline || '').trim()) && headline !== 'Service Specialist',
      tab: 'profile',
    },
    { label: 'Short introduction (bio)', done: Boolean((bio || '').trim()), tab: 'profile' },
    { label: 'Location / city', done: Boolean((location || '').trim()), tab: 'profile' },
    {
      label: 'At least one service category',
      done: selectedCategoryIds.length > 0 || freelancer.categories.length > 0,
      tab: 'services',
    },
    {
      label: 'Portfolio sample or work link',
      done: freelancer.portfolio.length > 0 || Boolean(portfolioLink.trim()),
      tab: 'portfolio',
    },
  ];
  const readyForReviewSubmit = readinessChecklist.every((item) => item.done);

  const profileCompletionFields = [
    Boolean(freelancer.name),
    Boolean(headline && headline !== 'Service Specialist'),
    Boolean(bio),
    freelancer.portfolio.length > 0,
    freelancer.categories.length > 0,
    verificationStatus === 'Approved',
  ];
  const profileCompletionPct = Math.round(
    (profileCompletionFields.filter(Boolean).length / profileCompletionFields.length) * 100
  );

  const handleConfirmVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setModalError('');
    setIsBusy(true);
    try {
      if (onSubmitVerification) {
        await onSubmitVerification({
          identityDocType: govIdType,
          portfolioLink: portfolioLink.trim() || undefined,
          notes: certIssuer.trim() ? `Credential issuer: ${certIssuer.trim()}` : undefined,
          file: govIdFile || undefined,
        });
      }
      setVerificationStatus('Under review');
      setShowVerificationModal(false);
      setGovIdFile(null);
      setSubmittedMessage('Your verification details were submitted for staff review.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to submit verification details.';
      setModalError(msg);
      setActionError(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setDeliverableFileName(file.name);
    }
  };

  const handleDeliverableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliverableFileName.trim()) return;
    setActionError('');
    setModalError('');
    setIsBusy(true);
    try {
      if (onUploadDeliverable && activeProject) {
        await onUploadDeliverable(
          activeProject.id,
          effectiveMilestoneId,
          deliverableFileName.trim(),
          selectedFile || undefined,
          deliverableNotes.trim() || undefined
        );
      }
      setShowUploadModal(false);
      setSelectedFile(null);
      setDeliverableNotes('');
      setSubmittedMessage(`"${deliverableFileName}" was shared with the client for review.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to upload deliverable.';
      setModalError(msg);
      setActionError(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveProfileSection = async (e: React.FormEvent, label: string) => {
    e.preventDefault();
    setActionError('');
    setIsBusy(true);
    try {
      const parsedSkills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (label === 'Services and pricing' && onUpdateServices) {
        await onUpdateServices(selectedCategoryIds, pricingModel, Number(startingPrice));
      }
      if (onUpdateProfile) {
        await onUpdateProfile({
          headline,
          location,
          bio,
          skills: parsedSkills,
          experienceYears: Number(experienceYears),
          availability,
          pricingModel,
          startingPrice: Number(startingPrice),
        });
      }
      setSubmittedMessage(`${label} saved to your workspace.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : `Unable to save ${label.toLowerCase()}.`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddPortfolioSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPortfolioTitle.trim() || !onAddPortfolio) return;
    setActionError('');
    setIsBusy(true);
    try {
      await onAddPortfolio({
        title: newPortfolioTitle.trim(),
        categoryIdOrSlug: newPortfolioCategory || undefined,
        externalUrl: newPortfolioUrl.trim() || undefined,
        file: newPortfolioFile || undefined,
      });
      setNewPortfolioTitle('');
      setNewPortfolioUrl('');
      setNewPortfolioFile(null);
      setSubmittedMessage('Portfolio sample added.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add portfolio sample.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddCertificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCertName.trim() || !newCertIssuer.trim() || !onAddCertification) return;
    setActionError('');
    setIsBusy(true);
    try {
      await onAddCertification({
        name: newCertName.trim(),
        issuer: newCertIssuer.trim(),
        issueYear: Number(newCertYear),
        file: newCertFile || undefined,
      });
      setNewCertName('');
      setNewCertIssuer('');
      setNewCertFile(null);
      setSubmittedMessage('Certification added.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add certification.');
    } finally {
      setIsBusy(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: FolderKanban },
    { id: 'requests', label: `Requests (${requests.length})`, icon: Inbox },
    { id: 'projects', label: `Projects (${projects.length})`, icon: Briefcase },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'services', label: 'Services & pricing', icon: Briefcase },
    { id: 'portfolio', label: 'Portfolio', icon: FolderKanban },
    { id: 'certifications', label: 'Certifications', icon: Award },
    { id: 'availability', label: 'Availability', icon: Calendar },
    { id: 'verification', label: 'Verification', icon: ShieldCheck },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'account', label: 'Account & fees', icon: Wallet },
  ];

  return (
    <div data-screen-id="FREE-02" className="max-w-7xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Freelancer workspace"
        title={`Welcome back, ${freelancer.name}`}
        subtitle="Manage your profile, respond to client requests, and upload milestone deliverables."
        screenId="FREE-02"
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('messaging')}
              className="px-3.5 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line rounded-lg inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5 text-brand" />
              <span>Messages</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('hiring')}
              className="px-4 h-9 text-xs font-semibold text-white bg-verify hover:bg-teal-800 rounded-lg inline-flex items-center gap-1.5"
            >
              <span>Client requests ({pendingRequestsCount})</span>
            </button>
          </>
        }
      />

      {/* Section Tabs */}
      <div className="flex items-center gap-1.5 border-b border-line pb-2.5 overflow-x-auto scrollbar-none text-xs font-medium">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-lg shrink-0 inline-flex items-center gap-1.5 transition-colors ${isActive
                ? 'bg-verify-tint text-verify font-semibold'
                : 'text-sectext hover:text-bodytext hover:bg-secbg'
                }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {actionError && (
        <div className="p-3.5 bg-status-errortint border border-status-error/25 text-status-error rounded-xl text-xs font-medium flex items-center justify-between">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="p-1 hover:bg-red-100 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {submittedMessage && (
        <div className="p-3.5 bg-status-successtint text-status-success text-xs font-medium rounded-lg border border-status-success/20 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{submittedMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setSubmittedMessage('')}
            className="p-1 hover:bg-emerald-100 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Verification Decision Banner */}
          {verificationStatus !== 'Approved' && (
            <section
              className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                verificationStatus === 'Rejected' || verificationStatus === 'Suspended'
                  ? 'bg-status-errortint border-status-error/25'
                  : verificationStatus === 'Changes requested'
                    ? 'bg-status-warningtint border-status-warning/25'
                    : verificationStatus === 'Under review'
                      ? 'bg-status-infotint border-brand/25'
                      : 'bg-surface border-line shadow-subtle'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-verify shrink-0" />
                  <strong className="text-sm font-semibold text-bodytext">
                    {verificationStatus === 'Under review'
                      ? 'Verification submitted — under Admin review'
                      : verificationStatus === 'Changes requested'
                        ? 'Admin requested profile updates before approval'
                        : verificationStatus === 'Rejected'
                          ? 'Verification application rejected — updates needed'
                          : verificationStatus === 'Suspended'
                            ? 'Marketplace listing suspended'
                            : 'Complete your profile & submit for Admin verification'}
                  </strong>
                </div>
                <p className="text-xs text-sectext leading-relaxed">
                  {freelancer.verificationFeedback
                    ? `Feedback: ${freelancer.verificationFeedback}`
                    : verificationStatus === 'Under review'
                      ? 'Our operations team is reviewing your profile, services, and portfolio samples.'
                      : 'Your profile stays hidden from the Business Marketplace until submitted and approved by Operations Admin.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('verification')}
                className="px-4 h-9 text-xs font-semibold text-white bg-verify hover:bg-teal-800 rounded-lg shrink-0 self-start sm:self-center"
              >
                {verificationStatus === 'Under review' ? 'View verification status' : 'Go to verification'}
              </button>
            </section>
          )}

          {/* Status Strip */}
          <section className="bg-surface rounded-xl border border-line p-5 shadow-subtle">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 divide-y sm:divide-y-0 sm:divide-x divide-line">
              <div className="space-y-1 sm:pr-4">
                <span className="text-xs text-sectext block">Profile completion</span>
                <div className="text-2xl font-bold text-bodytext tabular-nums">
                  {profileCompletionPct}%
                </div>
                <span className="text-xs text-sectext">
                  {profileCompletionPct === 100
                    ? 'All sections complete'
                    : 'Complete verification to list publicly'}
                </span>
              </div>

              <div className="pt-3 sm:pt-0 sm:px-4 space-y-1.5">
                <span className="text-xs text-sectext block">Marketplace visibility</span>
                <div>
                  <StatusBadge
                    label={verificationStatus === 'Approved' ? 'Publicly listed' : verificationStatus}
                    tone={verificationStatus === 'Approved' ? 'verify' : 'warning'}
                  />
                </div>
                <span className="text-xs text-sectext block">
                  {verificationStatus === 'Approved'
                    ? 'Visible to business clients'
                    : 'Hidden until staff approves verification'}
                </span>
              </div>

              <div className="pt-3 sm:pt-0 sm:px-4 space-y-1">
                <span className="text-xs text-sectext block">New client requests</span>
                <div className="text-2xl font-bold text-brand tabular-nums">
                  {pendingRequestsCount}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('hiring')}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Review requests
                </button>
              </div>

              <div className="pt-3 sm:pt-0 sm:pl-4 space-y-1">
                <span className="text-xs text-sectext block">Active projects</span>
                <div className="text-2xl font-bold text-bodytext tabular-nums">
                  {projects.length}
                </div>
                <span className="text-xs text-sectext block truncate">
                  {activeProject?.title || 'No active projects'}
                </span>
              </div>
            </div>
          </section>

          {/* Active Client Work */}
          {activeProject ? (
            <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <StatusBadge label="Active project" tone="info" />
                    <span className="text-xs font-semibold text-bodytext tabular-nums">
                      ₹{activeProject.agreedTerms.totalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-bodytext">{activeProject.title}</h2>
                  <p className="text-xs text-sectext mt-0.5">
                    Client: <strong className="text-bodytext">{activeProject.businessName}</strong> •{' '}
                    {activeProject.agreedTerms.timeline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('messaging')}
                    className="px-3.5 h-9 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg inline-flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-brand" />
                    <span>Message client</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(true)}
                    className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Submit work for review</span>
                  </button>
                </div>
              </div>

              <div className="divide-y divide-line">
                {activeProject.milestones.map((ms, idx) => (
                  <div
                    key={ms.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-secbg text-sectext font-semibold flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div>
                        <strong className="text-sm font-medium text-bodytext block">
                          {ms.title}
                        </strong>
                        <span className="text-sectext">Due {ms.dueDate}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <span className="font-semibold text-bodytext tabular-nums">
                        ₹{ms.amount.toLocaleString('en-IN')}
                      </span>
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
                      {ms.status !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMilestoneId(ms.id);
                            setShowUploadModal(true);
                          }}
                          className="px-3 h-8 bg-page hover:bg-secbg border border-line rounded-lg font-medium text-bodytext"
                        >
                          Upload file
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <EmptyState
              icon={<Briefcase className="w-5 h-5" />}
              title="No active projects yet"
              description="Once you and a business client agree on proposal terms, your project milestones appear here."
            />
          )}
        </div>
      )}

      {/* PROJECTS TAB */}
      {activeTab === 'projects' && (
        <section className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-base font-semibold text-bodytext">Your projects</h2>
            {projects.length > 1 && (
              <select
                value={activeProject?.id}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="h-9 px-3 text-xs bg-page border border-line rounded-lg"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>
          {activeProject ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-bodytext">{activeProject.title}</h3>
                  <p className="text-xs text-sectext">
                    {activeProject.businessName} • {activeProject.agreedTerms.scope}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(true)}
                  className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg shrink-0"
                >
                  Submit work for review
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-sectext">No projects started yet.</p>
          )}
        </section>
      )}

      {/* PROFILE DETAILS (FREE-03) */}
      {activeTab === 'profile' && (
        <form
          data-screen-id="FREE-03"
          onSubmit={(e) => handleSaveProfileSection(e, 'Profile details')}
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-3.5">
              <img
                src={freelancer.avatar}
                alt={freelancer.name}
                className="w-14 h-14 rounded-full object-cover border border-line"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-bodytext">{freelancer.name}</h2>
                  {verificationStatus === 'Approved' && (
                    <VerificationBadge verifiedBadges={freelancer.verifiedBadges} />
                  )}
                </div>
                <p className="text-xs text-sectext">{freelancer.categories.join(', ')}</p>
              </div>
            </div>

            <StatusBadge
              label={
                verificationStatus === 'Approved'
                  ? 'Approved in marketplace'
                  : `Status: ${verificationStatus}`
              }
              tone={verificationStatus === 'Approved' ? 'verify' : 'warning'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Professional title
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Short introduction
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full p-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="e.g. Shopify, UI Design, Brand Strategy"
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Years of experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-line flex justify-end">
            <button
              type="submit"
              disabled={isBusy}
              className="px-5 h-10 text-xs font-semibold text-white bg-verify hover:bg-teal-800 disabled:opacity-60 rounded-lg"
            >
              {isBusy ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      )}

      {/* SERVICES & RATES (FREE-04) */}
      {activeTab === 'services' && (
        <form
          data-screen-id="FREE-04"
          onSubmit={(e) => handleSaveProfileSection(e, 'Services and pricing')}
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-5"
        >
          <div className="border-b border-line pb-4">
            <h2 className="text-base font-semibold text-bodytext">Services & starting rate</h2>
            <p className="text-xs text-sectext mt-0.5">
              Help business owners understand what you offer and how projects typically start.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-bodytext mb-2">
                Primary service categories
              </label>
              {categories.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {categories.map((cat) => {
                    const selected = selectedCategoryIds.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setSelectedCategoryIds((prev) =>
                            prev.includes(cat.id)
                              ? prev.filter((id) => id !== cat.id)
                              : [...prev, cat.id]
                          )
                        }
                        className={`px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-verify-tint border-verify text-verify font-semibold'
                            : 'bg-page border-line text-bodytext hover:bg-secbg'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 bg-page rounded-lg border border-line text-bodytext text-xs">
                  {freelancer.categories.join(', ') || 'No service categories selected yet.'}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Pricing model
              </label>
              <select
                value={pricingModel}
                onChange={(e) => setPricingModel(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              >
                <option value="Hourly">Hourly</option>
                <option value="Daily">Daily</option>
                <option value="Project">Project</option>
                <option value="Milestone">Milestone</option>
                <option value="Campaign">Campaign</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Starting price (₹ — {pricingModel})
              </label>
              <input
                type="number"
                min={0}
                value={startingPrice}
                onChange={(e) => setStartingPrice(Number(e.target.value))}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-line flex justify-end">
            <button
              type="submit"
              disabled={isBusy}
              className="px-5 h-10 text-xs font-semibold text-white bg-verify hover:bg-teal-800 disabled:opacity-60 rounded-lg"
            >
              {isBusy ? 'Saving...' : 'Update pricing'}
            </button>
          </div>
        </form>
      )}

      {/* PORTFOLIO (FREE-05) */}
      {activeTab === 'portfolio' && (
        <section
          data-screen-id="FREE-05"
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-5"
        >
          <div className="border-b border-line pb-4">
            <h2 className="text-base font-semibold text-bodytext">Portfolio work samples</h2>
            <p className="text-xs text-sectext mt-0.5">
              Examples shown on your public marketplace profile.
            </p>
          </div>

          {onAddPortfolio && (
            <form
              onSubmit={handleAddPortfolioSubmit}
              className="p-4 bg-page rounded-xl border border-line grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Work sample title *"
                value={newPortfolioTitle}
                onChange={(e) => setNewPortfolioTitle(e.target.value)}
                className="h-9 px-3 bg-surface border border-lineinput/60 rounded-lg"
              />
              <select
                value={newPortfolioCategory}
                onChange={(e) => setNewPortfolioCategory(e.target.value)}
                className="h-9 px-3 bg-surface border border-lineinput/60 rounded-lg"
              >
                <option value="">Select category (optional)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="url"
                placeholder="External sample link (https://...)"
                value={newPortfolioUrl}
                onChange={(e) => setNewPortfolioUrl(e.target.value)}
                className="h-9 px-3 bg-surface border border-lineinput/60 rounded-lg"
              />
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf"
                onChange={(e) => setNewPortfolioFile(e.target.files?.[0] || null)}
                className="h-9 px-2 py-1 bg-surface border border-lineinput/60 rounded-lg text-[11px]"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isBusy}
                  className="px-4 h-9 text-xs font-semibold text-white bg-verify hover:bg-teal-800 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add portfolio item</span>
                </button>
              </div>
            </form>
          )}

          {freelancer.portfolio.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="w-5 h-5" />}
              title="No portfolio items yet"
              description="Add examples of your past work so business owners can see what you deliver."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {freelancer.portfolio.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-line overflow-hidden bg-page"
                >
                  <div className="aspect-[4/3] w-full bg-secbg overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-bodytext">{item.title}</h3>
                      <span className="text-xs text-sectext">{item.category}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        label={freelancer.verifiedBadges.workSamples ? 'Verified' : 'Pending review'}
                        tone={freelancer.verifiedBadges.workSamples ? 'verify' : 'warning'}
                      />
                      {onRemovePortfolio && (
                        <button
                          type="button"
                          onClick={() => void onRemovePortfolio(item.id)}
                          aria-label={`Remove ${item.title}`}
                          className="p-1.5 text-sectext hover:text-status-error rounded-md hover:bg-secbg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* CERTIFICATIONS (FREE-06) */}
      {activeTab === 'certifications' && (
        <section
          data-screen-id="FREE-06"
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-5"
        >
          <div className="border-b border-line pb-4">
            <h2 className="text-base font-semibold text-bodytext">Certifications & credentials</h2>
            <p className="text-xs text-sectext mt-0.5">
              Degrees or training credentials reviewed during onboarding.
            </p>
          </div>

          {onAddCertification && (
            <form
              onSubmit={handleAddCertificationSubmit}
              className="p-4 bg-page rounded-xl border border-line grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Certification name *"
                value={newCertName}
                onChange={(e) => setNewCertName(e.target.value)}
                className="h-9 px-3 bg-surface border border-lineinput/60 rounded-lg"
              />
              <input
                type="text"
                required
                placeholder="Issuing organization *"
                value={newCertIssuer}
                onChange={(e) => setNewCertIssuer(e.target.value)}
                className="h-9 px-3 bg-surface border border-lineinput/60 rounded-lg"
              />
              <input
                type="number"
                required
                min={1960}
                max={2100}
                value={newCertYear}
                onChange={(e) => setNewCertYear(Number(e.target.value))}
                className="h-9 px-3 bg-surface border border-lineinput/60 rounded-lg tabular-nums"
              />
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setNewCertFile(e.target.files?.[0] || null)}
                className="h-9 px-2 py-1 bg-surface border border-lineinput/60 rounded-lg text-[11px]"
              />
              <div className="sm:col-span-4 flex justify-end">
                <button
                  type="submit"
                  disabled={isBusy}
                  className="px-4 h-9 text-xs font-semibold text-white bg-verify hover:bg-teal-800 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add certification</span>
                </button>
              </div>
            </form>
          )}

          {freelancer.certifications.length === 0 ? (
            <p className="text-sm text-sectext">No certifications added yet.</p>
          ) : (
            <div className="divide-y divide-line">
              {freelancer.certifications.map((cert, idx) => (
                <div key={cert.id || idx} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Award className="w-5 h-5 text-verify shrink-0" />
                    <div>
                      <h4 className="font-semibold text-bodytext text-sm">{cert.name}</h4>
                      <span className="text-xs text-sectext">
                        {cert.issuer} • {cert.year}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={cert.verified ? 'Verified' : 'Pending check'}
                      tone={cert.verified ? 'verify' : 'warning'}
                    />
                    {cert.id && onRemoveCertification && (
                      <button
                        type="button"
                        onClick={() => void onRemoveCertification(cert.id!)}
                        aria-label={`Remove ${cert.name}`}
                        className="p-1.5 text-sectext hover:text-status-error rounded-md hover:bg-secbg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* AVAILABILITY (FREE-07) */}
      {activeTab === 'availability' && (
        <form
          data-screen-id="FREE-07"
          onSubmit={(e) => handleSaveProfileSection(e, 'Availability')}
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-5"
        >
          <div className="border-b border-line pb-4">
            <h2 className="text-base font-semibold text-bodytext">Availability</h2>
            <p className="text-xs text-sectext mt-0.5">
              Let clients know when you can start new work.
            </p>
          </div>

          <div className="max-w-md space-y-3 text-sm">
            <label className="block text-xs font-semibold text-bodytext">Current status</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as any)}
              className="w-full h-11 px-3 bg-page border border-lineinput/60 rounded-lg"
            >
              <option value="Available now">Available now</option>
              <option value="Available in 1 week">Available in 1 week</option>
              <option value="Limited availability">Limited availability</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>

          <div className="pt-3 border-t border-line flex justify-end">
            <button
              type="submit"
              className="px-5 h-10 text-xs font-semibold text-white bg-verify hover:bg-teal-800 rounded-lg"
            >
              Save availability
            </button>
          </div>
        </form>
      )}

      {/* VERIFICATION (FREE-08) */}
      {activeTab === 'verification' && (
        <section
          data-screen-id="FREE-08"
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-bodytext">Account verification</h2>
              <p className="text-xs text-sectext mt-0.5">
                Verification checks keep the marketplace trustworthy for both clients and freelancers.
              </p>
            </div>
            <StatusBadge
              label={verificationStatus}
              tone={
                verificationStatus === 'Approved'
                  ? 'verify'
                  : verificationStatus === 'Rejected'
                    ? 'error'
                    : 'warning'
              }
              size="md"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-page rounded-xl border border-line flex items-center justify-between">
              <div>
                <strong className="text-bodytext block">Identity check</strong>
                <span className="text-sectext">Government ID</span>
              </div>
              <StatusBadge
                label={freelancer.verifiedBadges.identity ? 'Checked' : 'Pending'}
                tone={freelancer.verifiedBadges.identity ? 'verify' : 'warning'}
              />
            </div>

            <div className="p-4 bg-page rounded-xl border border-line flex items-center justify-between">
              <div>
                <strong className="text-bodytext block">Work samples</strong>
                <span className="text-sectext">Portfolio review</span>
              </div>
              <StatusBadge
                label={freelancer.verifiedBadges.workSamples ? 'Checked' : 'Pending'}
                tone={freelancer.verifiedBadges.workSamples ? 'verify' : 'warning'}
              />
            </div>

            <div className="p-4 bg-page rounded-xl border border-line flex items-center justify-between">
              <div>
                <strong className="text-bodytext block">Credentials</strong>
                <span className="text-sectext">Certificates</span>
              </div>
              <StatusBadge
                label={freelancer.verifiedBadges.certifications ? 'Checked' : 'Not verified'}
                tone={freelancer.verifiedBadges.certifications ? 'verify' : 'neutral'}
              />
            </div>
          </div>

          {freelancer.verificationFeedback && (
            <div
              className={`p-3.5 rounded-lg text-xs border ${
                verificationStatus === 'Rejected' || verificationStatus === 'Suspended'
                  ? 'bg-status-errortint border-status-error/25 text-status-error'
                  : 'bg-status-warningtint border-status-warning/25 text-status-warning'
              }`}
            >
              <strong>Reviewer feedback:</strong> {freelancer.verificationFeedback}
            </div>
          )}

          {/* Readiness checklist before submitting */}
          {verificationStatus !== 'Approved' && (
            <div className="p-4 bg-page rounded-xl border border-line space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-xs font-semibold text-bodytext">
                  Submission requirements checklist
                </strong>
                <span className="text-[11px] font-medium text-sectext">
                  {readinessChecklist.filter((i) => i.done).length}/{readinessChecklist.length} complete
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {readinessChecklist.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-surface rounded-lg border border-line"
                  >
                    <span className={item.done ? 'text-bodytext font-medium' : 'text-sectext'}>
                      {item.done ? '✓ ' : '○ '}
                      {item.label}
                    </span>
                    {!item.done && (
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.tab)}
                        className="text-brand font-semibold hover:underline shrink-0"
                      >
                        Add
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {verificationStatus !== 'Approved' && (
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setModalError('');
                  setShowVerificationModal(true);
                }}
                className="px-5 h-10 text-xs font-semibold text-white bg-verify hover:bg-teal-800 rounded-lg"
              >
                {verificationStatus === 'Under review'
                  ? 'Update verification submission'
                  : 'Submit for verification'}
              </button>
              {!readyForReviewSubmit && (
                <span className="text-xs text-sectext">
                  Complete all checklist items above (or provide a portfolio link below) before submitting.
                </span>
              )}
            </div>
          )}

          {freelancer.verificationHistory && freelancer.verificationHistory.length > 0 && (
            <div className="pt-4 border-t border-line space-y-2">
              <h3 className="text-xs font-semibold text-bodytext uppercase tracking-wider">
                Verification review history
              </h3>
              <div className="space-y-2 text-xs">
                {freelancer.verificationHistory.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 bg-page rounded-lg border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                  >
                    <div>
                      <strong className="text-bodytext">{ev.decision}</strong> —{' '}
                      <span className="text-sectext">{ev.reason || 'Recorded'}</span>
                    </div>
                    <span className="text-[11px] text-sectext">
                      {ev.actorName} • {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* CLIENT REVIEWS (FREE-10) */}
      {activeTab === 'reviews' && (
        <section
          data-screen-id="FREE-10"
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-4"
        >
          <div className="border-b border-line pb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-bodytext">Client feedback</h2>
              <p className="text-xs text-sectext mt-0.5">
                Summary based on completed client engagements.
              </p>
            </div>
            {freelancer.reviewCount > 0 && (
              <span className="text-sm font-semibold text-bodytext tabular-nums">
                ★ {freelancer.rating} ({freelancer.reviewCount} reviews)
              </span>
            )}
          </div>

          {freelancer.reviewCount === 0 ? (
            <p className="text-sm text-sectext">
              Client feedback appears here after you finish projects on AIZDIGI.
            </p>
          ) : (
            <div className="p-4 bg-page rounded-xl border border-line text-sm space-y-1.5">
              <div className="flex items-center justify-between">
                <strong className="text-bodytext">Verified client summary (Demo record)</strong>
                <span className="text-xs font-semibold text-bodytext tabular-nums">
                  ★ {freelancer.rating}
                </span>
              </div>
              <p className="text-xs text-sectext">
                Detailed individual client review comments are populated after project completion in production.
              </p>
            </div>
          )}
        </section>
      )}

      {/* REQUESTS TAB (PRO-REQ) */}
      {activeTab === 'requests' && (
        <section
          data-screen-id="PRO-REQ"
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-4"
        >
          <div className="flex items-center justify-between border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-bodytext">Client requests</h2>
              <p className="text-xs text-sectext mt-0.5">
                Review client proposals, suggest adjustments, or accept terms.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('hiring')}
              className="px-4 h-9 text-xs font-semibold text-white bg-verify hover:bg-teal-800 rounded-lg"
            >
              Open requests workspace
            </button>
          </div>
          <p className="text-sm text-sectext">
            You currently have <strong className="text-bodytext">{requests.length}</strong> client request(s). Open the requests workspace to respond to terms.
          </p>
        </section>
      )}

      {/* ACCOUNT & FEES (PLAN-05) */}
      {activeTab === 'account' && (
        <section
          data-screen-id="PLAN-05"
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-4"
        >
          <div className="border-b border-line pb-4">
            <h2 className="text-base font-semibold text-bodytext">Account & fees</h2>
            <p className="text-xs text-sectext mt-0.5">
              Commercial terms and fee structures for freelancers.
            </p>
          </div>
          <div className="p-4 bg-page rounded-xl border border-line flex items-start gap-3 text-xs text-sectext leading-relaxed">
            <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" />
            <span>
              Marketplace payment processing and platform fee schedules are still provisional for V1 and will be confirmed before live payouts launch. Agreed project totals remain visible inside each project workspace.
            </span>
          </div>
        </section>
      )}

      {/* Verification Submit Modal */}
      {showVerificationModal && (
        <ModalShell
          title="Submit verification details"
          onClose={() => {
            setModalError('');
            setShowVerificationModal(false);
          }}
          maxWidth="md"
        >
          <form onSubmit={handleConfirmVerification} className="space-y-4 text-sm">
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-status-errortint border border-status-error/25 text-status-error rounded-lg text-xs font-medium"
              >
                {modalError}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">ID document</label>
              <select
                value={govIdType}
                onChange={(e) => setGovIdType(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              >
                <option value="Aadhaar / Passport">Aadhaar or Passport</option>
                <option value="PAN / Business Registration">PAN or Business Registration</option>
                <option value="Driving License">Driving License</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Link to past work (Portfolio / Website){freelancer.portfolio.length === 0 ? ' *' : ' (optional)'}
              </label>
              <input
                type="url"
                required={freelancer.portfolio.length === 0}
                placeholder="https://yourportfolio.com/work"
                value={portfolioLink}
                onChange={(e) => setPortfolioLink(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Verification document upload (optional PNG/JPEG/PDF)
              </label>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.pdf"
                onChange={(e) => setGovIdFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-sectext border border-line rounded-lg p-1.5 bg-page"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Notes or credential issuer (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Shopify Partners / Google Ads Certified"
                value={certIssuer}
                onChange={(e) => setCertIssuer(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => {
                  setModalError('');
                  setShowVerificationModal(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="px-5 py-2 text-xs font-semibold text-white bg-verify hover:bg-teal-800 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isBusy ? 'Submitting...' : 'Submit for review'}</span>
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Upload Deliverable Modal */}
      {showUploadModal && (
        <ModalShell
          title="Submit work for review"
          onClose={() => {
            setModalError('');
            setShowUploadModal(false);
          }}
          maxWidth="md"
        >
          <form onSubmit={handleDeliverableSubmit} className="space-y-4 text-sm">
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-status-errortint border border-status-error/25 text-status-error rounded-lg text-xs font-medium"
              >
                {modalError}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Project step
              </label>
              <select
                value={effectiveMilestoneId}
                onChange={(e) => setSelectedMilestoneId(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              >
                {activeProject?.milestones.map((ms) => (
                  <option key={ms.id} value={ms.id}>
                    {ms.title} (₹{ms.amount.toLocaleString('en-IN')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Choose file (optional in demo)
              </label>
              <input
                type="file"
                onChange={handleFileChange}
                className="w-full text-xs text-sectext file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-status-infotint file:text-brand border border-line rounded-lg p-1.5 bg-page"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">File name</label>
              <input
                type="text"
                required
                value={deliverableFileName}
                onChange={(e) => setDeliverableFileName(e.target.value)}
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Note for client
              </label>
              <textarea
                rows={3}
                value={deliverableNotes}
                onChange={(e) => setDeliverableNotes(e.target.value)}
                placeholder="Summarize what you completed..."
                className="w-full p-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Send to client</span>
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
