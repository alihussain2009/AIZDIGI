import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Ban,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck,
  FolderKanban,
  Globe,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import type { FreelancerProfile } from '../../types';
import { ModalShell, StatusBadge } from '../ui';

export type VerificationBucket =
  | 'ready'
  | 'under-review'
  | 'changes-requested'
  | 'approved'
  | 'rejected'
  | 'drafts';

interface Props {
  freelancers: FreelancerProfile[];
  selectedApplicantId: string | null;
  busyId: string | null;
  onSelectApplicant: (id: string | null) => void;
  onApprove: (
    id: string,
    payload: {
      reason?: string;
      identityVerified: boolean;
      workSamplesVerified: boolean;
      certificationsVerified: boolean;
    }
  ) => Promise<void>;
  onMarkUnderReview: (id: string) => Promise<void>;
  onRequestChanges: (id: string, reason: string) => Promise<void>;
  onReject: (id: string, reason: string) => Promise<void>;
  onSuspend: (id: string, reason: string) => Promise<void>;
}

const getRawStatus = (f: FreelancerProfile): string => {
  if (f.rawVerificationStatus) return f.rawVerificationStatus;
  switch (f.verificationStatus) {
    case 'Approved':
      return 'APPROVED';
    case 'Under review':
      return 'SUBMITTED';
    case 'Changes requested':
      return 'CHANGES_REQUESTED';
    case 'Rejected':
      return 'REJECTED';
    case 'Suspended':
      return 'SUSPENDED';
    default:
      return 'DRAFT';
  }
};

const computeReadinessScore = (f: FreelancerProfile) => {
  const checks = [
    Boolean(f.name?.trim()),
    Boolean(f.headline?.trim() && f.headline !== 'Service Specialist'),
    Boolean(f.bio?.trim()),
    Boolean(f.location?.trim()),
    f.categories.length > 0,
    f.portfolio.length > 0,
  ];
  return {
    done: checks.filter(Boolean).length,
    total: checks.length,
    percent: Math.round((checks.filter(Boolean).length / checks.length) * 100),
  };
};

export const AdminVerificationSection: React.FC<Props> = ({
  freelancers,
  selectedApplicantId,
  busyId,
  onSelectApplicant,
  onApprove,
  onMarkUnderReview,
  onRequestChanges,
  onReject,
  onSuspend,
}) => {
  const [bucket, setBucket] = useState<VerificationBucket>('ready');
  const [searchQuery, setSearchQuery] = useState('');

  // Full-page decision states
  const [approveNote, setApproveNote] = useState('Verification criteria reviewed and approved.');
  const [checkIdentity, setCheckIdentity] = useState(true);
  const [checkSamples, setCheckSamples] = useState(true);
  const [checkCerts, setCheckCerts] = useState(false);

  // Confirmation modal states for Approve / Request Changes / Reject / Suspend
  const [confirmApproveTarget, setConfirmApproveTarget] = useState<FreelancerProfile | null>(null);
  const [decisionModal, setDecisionModal] = useState<{
    mode: 'changes' | 'reject' | 'suspend';
    applicant: FreelancerProfile;
  } | null>(null);
  const [decisionReason, setDecisionReason] = useState('');
  const [modalError, setModalError] = useState('');

  const [prevSelectedId, setPrevSelectedId] = useState<string | null>(selectedApplicantId);
  if (prevSelectedId !== selectedApplicantId) {
    setPrevSelectedId(selectedApplicantId);
    const match = freelancers.find((f) => f.id === selectedApplicantId);
    if (match) {
      setApproveNote('Verification criteria reviewed and approved.');
      setCheckIdentity(Boolean(match.identityDocType || match.verificationDocFile));
      setCheckSamples(match.portfolio.length > 0);
      setCheckCerts(match.certifications.length > 0);
      setModalError('');
    }
  }

  const counts = useMemo(() => {
    const result = {
      ready: 0,
      underReview: 0,
      changesRequested: 0,
      approved: 0,
      rejected: 0,
      drafts: 0,
    };
    for (const f of freelancers) {
      const raw = getRawStatus(f);
      if (raw === 'SUBMITTED') result.ready += 1;
      else if (raw === 'UNDER_REVIEW') result.underReview += 1;
      else if (raw === 'CHANGES_REQUESTED') result.changesRequested += 1;
      else if (raw === 'APPROVED') result.approved += 1;
      else if (raw === 'REJECTED' || raw === 'SUSPENDED') result.rejected += 1;
      else result.drafts += 1;
    }
    return result;
  }, [freelancers]);

  const filteredApplicants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return freelancers.filter((f) => {
      const raw = getRawStatus(f);
      if (bucket === 'ready' && raw !== 'SUBMITTED') return false;
      if (bucket === 'under-review' && raw !== 'UNDER_REVIEW') return false;
      if (bucket === 'changes-requested' && raw !== 'CHANGES_REQUESTED') return false;
      if (bucket === 'approved' && raw !== 'APPROVED') return false;
      if (bucket === 'rejected' && raw !== 'REJECTED' && raw !== 'SUSPENDED') return false;
      if (bucket === 'drafts' && raw !== 'DRAFT') return false;

      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.email || '').toLowerCase().includes(q) ||
        f.headline.toLowerCase().includes(q) ||
        f.location.toLowerCase().includes(q) ||
        f.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [freelancers, bucket, searchQuery]);

  const selectedApplicant = useMemo(
    () => freelancers.find((f) => f.id === selectedApplicantId) || null,
    [freelancers, selectedApplicantId]
  );

  const openDecisionModal = (mode: 'changes' | 'reject' | 'suspend', applicant: FreelancerProfile) => {
    setModalError('');
    setDecisionReason(mode === 'changes' ? applicant.verificationFeedback || '' : '');
    setDecisionModal({ mode, applicant });
  };

  const handleConfirmDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionModal) return;
    const trimmed = decisionReason.trim();
    if (trimmed.length < 5) {
      setModalError('Please enter a clear explanation of at least 5 characters.');
      return;
    }

    setModalError('');
    try {
      if (decisionModal.mode === 'changes') {
        await onRequestChanges(decisionModal.applicant.id, trimmed);
      } else if (decisionModal.mode === 'reject') {
        await onReject(decisionModal.applicant.id, trimmed);
      } else {
        await onSuspend(decisionModal.applicant.id, trimmed);
      }
      setDecisionModal(null);
      setDecisionReason('');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to save verification decision.');
    }
  };

  const handleConfirmApprove = async () => {
    if (!confirmApproveTarget) return;
    setModalError('');
    try {
      await onApprove(confirmApproveTarget.id, {
        reason: approveNote.trim() || 'Verification review approved.',
        identityVerified: checkIdentity,
        workSamplesVerified: checkSamples,
        certificationsVerified: checkCerts,
      });
      setConfirmApproveTarget(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to approve application.');
    }
  };

  // =========================================================================
  // FULL-PAGE FREELANCER REVIEW EXPERIENCE (ADMIN-05)
  // =========================================================================
  if (selectedApplicant) {
    const rawStatus = getRawStatus(selectedApplicant);
    const canReviewDecisions =
      rawStatus === 'SUBMITTED' ||
      rawStatus === 'UNDER_REVIEW' ||
      rawStatus === 'CHANGES_REQUESTED';
    const isDraft = rawStatus === 'DRAFT';
    const isApproved = rawStatus === 'APPROVED';
    const isBusy = busyId === selectedApplicant.id;
    const readiness = computeReadinessScore(selectedApplicant);

    return (
      <div data-screen-id="ADMIN-05" className="space-y-6">
        {/* Top Navigation Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-line">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onSelectApplicant(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Verification Queue</span>
            </button>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-semibold text-bodytext tracking-tight">
                {selectedApplicant.name}
              </h1>
              <StatusBadge
                label={isDraft ? 'Unsubmitted Draft' : selectedApplicant.verificationStatus}
                tone={
                  isApproved
                    ? 'verify'
                    : rawStatus === 'REJECTED' || rawStatus === 'SUSPENDED'
                      ? 'error'
                      : isDraft
                        ? 'neutral'
                        : 'warning'
                }
                size="md"
              />
              {selectedApplicant.isPublished && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-status-successtint text-status-success border border-status-success/20">
                  Published in Marketplace
                </span>
              )}
            </div>
          </div>

          <div className="text-xs text-sectext space-y-0.5 sm:text-right">
            <div>
              Submitted:{' '}
              <strong className="text-bodytext">
                {selectedApplicant.submittedAt
                  ? new Date(selectedApplicant.submittedAt).toLocaleString()
                  : 'Not yet submitted'}
              </strong>
            </div>
            <div>
              Profile readiness: <strong className="text-bodytext">{readiness.percent}%</strong> (
              {readiness.done}/{readiness.total} sections)
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: Structured 10-Section Applicant Dossier */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Identity & Basic Information */}
            <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <img
                  src={selectedApplicant.avatar}
                  alt={selectedApplicant.name}
                  className="w-16 h-16 rounded-full object-cover border border-line shrink-0"
                />
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-semibold text-bodytext">{selectedApplicant.name}</h2>
                    <span className="text-xs text-sectext font-mono">
                      ID: {selectedApplicant.id.slice(0, 8)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-brand">{selectedApplicant.headline}</p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-sectext pt-1">
                    {selectedApplicant.email && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" />
                        <span>{selectedApplicant.email}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{selectedApplicant.location || 'Location not specified'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" />
                      <span>{selectedApplicant.serviceArea || 'Service area not specified'}</span>
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Professional Title & Biography */}
            <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-3">
              <div className="flex items-center gap-2 border-b border-line pb-3">
                <User className="w-4 h-4 text-brand" />
                <h3 className="text-sm font-semibold text-bodytext">
                  Professional Title &amp; Biography
                </h3>
              </div>
              <div className="space-y-2 text-sm">
                <p className="font-medium text-bodytext">{selectedApplicant.headline}</p>
                <p className="text-sectext leading-relaxed whitespace-pre-line">
                  {selectedApplicant.bio || 'No biography has been provided yet.'}
                </p>
              </div>
            </section>

            {/* 3 & 4. Skills, Services, Experience & Availability */}
            <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-5">
              <div className="flex items-center gap-2 border-b border-line pb-3">
                <Briefcase className="w-4 h-4 text-brand" />
                <h3 className="text-sm font-semibold text-bodytext">
                  Services, Skills, Experience &amp; Availability
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-page rounded-lg border border-line">
                  <span className="text-sectext block">Starting rate</span>
                  <strong className="text-sm text-bodytext tabular-nums mt-0.5 block">
                    ₹{selectedApplicant.startingPrice.toLocaleString('en-IN')} /{' '}
                    {selectedApplicant.pricingModel}
                  </strong>
                </div>
                <div className="p-3.5 bg-page rounded-lg border border-line">
                  <span className="text-sectext block">Experience</span>
                  <strong className="text-sm text-bodytext tabular-nums mt-0.5 block">
                    {selectedApplicant.experienceYears} year(s)
                  </strong>
                </div>
                <div className="p-3.5 bg-page rounded-lg border border-line">
                  <span className="text-sectext block">Availability &amp; Languages</span>
                  <strong className="text-sm text-bodytext mt-0.5 block">
                    {selectedApplicant.availability}
                  </strong>
                  {selectedApplicant.languages && selectedApplicant.languages.length > 0 && (
                    <span className="text-sectext block mt-0.5">
                      {selectedApplicant.languages.join(', ')}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="font-semibold text-bodytext block mb-1.5">
                    Service Categories ({selectedApplicant.categories.length})
                  </span>
                  {selectedApplicant.categories.length === 0 ? (
                    <p className="text-sectext">No service categories selected.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(selectedApplicant.serviceDetails && selectedApplicant.serviceDetails.length > 0
                        ? selectedApplicant.serviceDetails
                        : selectedApplicant.categories.map((name, i) => ({
                            id: String(i),
                            categoryName: name,
                            pricingModel: selectedApplicant.pricingModel,
                            rateAmount: selectedApplicant.startingPrice,
                            isPrimary: i === 0,
                          }))
                      ).map((svc) => (
                        <div
                          key={svc.id}
                          className="p-3 bg-page rounded-lg border border-line flex items-center justify-between gap-2"
                        >
                          <span className="font-medium text-bodytext">{svc.categoryName}</span>
                          <span className="text-sectext tabular-nums">
                            ₹{svc.rateAmount.toLocaleString('en-IN')} ({svc.pricingModel})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <span className="font-semibold text-bodytext block mb-1.5">
                    Skills ({selectedApplicant.skills.length})
                  </span>
                  {selectedApplicant.skills.length === 0 ? (
                    <p className="text-sectext">No skills listed.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedApplicant.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-md bg-page border border-line text-bodytext"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* 5 & 6. Portfolio Projects, External Links & Uploaded Files */}
            <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-brand" />
                  <h3 className="text-sm font-semibold text-bodytext">
                    Portfolio Projects &amp; Work Files ({selectedApplicant.portfolio.length})
                  </h3>
                </div>
              </div>

              {selectedApplicant.portfolio.length === 0 ? (
                <p className="text-xs text-sectext">
                  No portfolio projects or work links uploaded yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedApplicant.portfolio.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-line bg-page overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[16/10] bg-secbg overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between text-xs">
                        <div>
                          <strong className="text-sm font-semibold text-bodytext block">
                            {item.title}
                          </strong>
                          <span className="text-sectext block">{item.category}</span>
                          {item.description && (
                            <p className="text-sectext mt-1 line-clamp-2">{item.description}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line">
                          {item.externalUrl && (
                            <a
                              href={item.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand font-semibold inline-flex items-center gap-1 hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open project URL</span>
                            </a>
                          )}
                          {item.downloadUrl && (
                            <a
                              href={item.downloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-verify font-semibold inline-flex items-center gap-1 hover:underline"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download work file</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 7. Identity Verification Document & Credentials */}
            <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-4">
              <div className="flex items-center gap-2 border-b border-line pb-3">
                <FileCheck className="w-4 h-4 text-verify" />
                <h3 className="text-sm font-semibold text-bodytext">
                  Identity Document &amp; Certifications
                </h3>
              </div>

              <div className="p-4 bg-page rounded-xl border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-sectext block">Government / Identity Document Type</span>
                  <strong className="text-sm text-bodytext">
                    {selectedApplicant.identityDocType || 'Not uploaded'}
                  </strong>
                  {selectedApplicant.verificationDocFile && (
                    <span className="text-sectext block mt-0.5">
                      File: {selectedApplicant.verificationDocFile.originalName} (
                      {Math.max(1, Math.round(selectedApplicant.verificationDocFile.sizeBytes / 1024))}{' '}
                      KB)
                    </span>
                  )}
                </div>
                {selectedApplicant.verificationDocFile && (
                  <a
                    href={selectedApplicant.verificationDocFile.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-surface border border-line rounded-lg text-brand font-semibold inline-flex items-center gap-1.5 hover:bg-secbg shrink-0 self-start sm:self-center"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>View ID document</span>
                  </a>
                )}
              </div>

              <div className="space-y-2 text-xs">
                <strong className="text-bodytext block">
                  Certifications ({selectedApplicant.certifications.length})
                </strong>
                {selectedApplicant.certifications.length === 0 ? (
                  <p className="text-sectext">No certifications attached.</p>
                ) : (
                  <div className="divide-y divide-line border border-line rounded-lg overflow-hidden">
                    {selectedApplicant.certifications.map((cert, idx) => (
                      <div
                        key={cert.id || idx}
                        className="p-3 bg-page flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <Award className="w-4 h-4 text-verify shrink-0" />
                          <div>
                            <strong className="text-bodytext block">{cert.name}</strong>
                            <span className="text-sectext">
                              {cert.issuer} • {cert.year}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusBadge
                            label={cert.verified ? 'Verified' : 'Pending check'}
                            tone={cert.verified ? 'verify' : 'neutral'}
                          />
                          {cert.downloadUrl && (
                            <a
                              href={cert.downloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand font-semibold inline-flex items-center gap-1 hover:underline"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Certificate</span>
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 9 & 10. Feedback & Review History */}
            <section className="bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle space-y-4">
              <div className="flex items-center gap-2 border-b border-line pb-3">
                <Calendar className="w-4 h-4 text-brand" />
                <h3 className="text-sm font-semibold text-bodytext">
                  Submission &amp; Review History
                </h3>
              </div>

              {selectedApplicant.verificationFeedback && (
                <div className="p-3.5 bg-status-warningtint border border-status-warning/25 text-status-warning rounded-lg text-xs">
                  <strong>Latest Admin Feedback:</strong> {selectedApplicant.verificationFeedback}
                </div>
              )}

              {!selectedApplicant.verificationHistory ||
              selectedApplicant.verificationHistory.length === 0 ? (
                <p className="text-xs text-sectext">No verification review events recorded yet.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {selectedApplicant.verificationHistory.map((h) => (
                    <div
                      key={h.id}
                      className="p-3 bg-page rounded-lg border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <strong className="text-bodytext">{h.decision}</strong> —{' '}
                        <span className="text-sectext">{h.reason || 'Recorded'}</span>
                      </div>
                      <span className="text-[11px] text-sectext shrink-0">
                        {h.actorName} • {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right 4 Columns: Sticky Verification Checklist & Decision Controls */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
            <section className="bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-5">
              <div className="border-b border-line pb-3">
                <h3 className="text-sm font-semibold text-bodytext">Verification Checklist &amp; Decision</h3>
                <p className="text-xs text-sectext mt-0.5">
                  Review evidence before updating marketplace eligibility.
                </p>
              </div>

              {/* 8. Verification Checklist */}
              <div className="space-y-2.5 text-xs">
                <label className="flex items-center justify-between gap-2 p-2.5 bg-page rounded-lg border border-line cursor-pointer">
                  <span className="font-medium text-bodytext">Identity document checked</span>
                  <input
                    type="checkbox"
                    checked={checkIdentity}
                    disabled={!canReviewDecisions || isBusy}
                    onChange={(e) => setCheckIdentity(e.target.checked)}
                  />
                </label>
                <label className="flex items-center justify-between gap-2 p-2.5 bg-page rounded-lg border border-line cursor-pointer">
                  <span className="font-medium text-bodytext">Work samples verified</span>
                  <input
                    type="checkbox"
                    checked={checkSamples}
                    disabled={!canReviewDecisions || isBusy}
                    onChange={(e) => setCheckSamples(e.target.checked)}
                  />
                </label>
                <label className="flex items-center justify-between gap-2 p-2.5 bg-page rounded-lg border border-line cursor-pointer">
                  <span className="font-medium text-bodytext">Credentials verified</span>
                  <input
                    type="checkbox"
                    checked={checkCerts}
                    disabled={!canReviewDecisions || isBusy}
                    onChange={(e) => setCheckCerts(e.target.checked)}
                  />
                </label>
              </div>

              {isDraft && (
                <div className="p-3.5 bg-status-warningtint border border-status-warning/25 rounded-lg text-xs text-status-warning leading-relaxed">
                  This profile is currently an <strong>unsubmitted Draft</strong>. The freelancer must click{' '}
                  <strong>Submit for verification</strong> before an Admin can approve, request changes, or reject it.
                </div>
              )}

              {canReviewDecisions && (
                <div className="space-y-3 pt-2 border-t border-line">
                  <div>
                    <label
                      htmlFor="admin-approval-note"
                      className="block text-xs font-semibold text-bodytext mb-1.5"
                    >
                      Approval / Review Note
                    </label>
                    <input
                      id="admin-approval-note"
                      type="text"
                      value={approveNote}
                      disabled={isBusy}
                      onChange={(e) => setApproveNote(e.target.value)}
                      placeholder="Optional note recorded in review history..."
                      className="w-full h-9 px-3 text-xs bg-page border border-lineinput/60 rounded-lg"
                    />
                  </div>

                  {rawStatus === 'SUBMITTED' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onMarkUnderReview(selectedApplicant.id)}
                      className="w-full h-9 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 border border-brand/20 rounded-lg inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Updating...' : 'Start Review'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setModalError('');
                      setConfirmApproveTarget(selectedApplicant);
                    }}
                    className="w-full h-10 text-xs font-semibold text-white bg-status-success hover:bg-emerald-800 rounded-lg inline-flex items-center justify-center gap-1.5 shadow-subtle disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isBusy ? 'Processing...' : 'Approve & Publish'}</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openDecisionModal('changes', selectedApplicant)}
                      className="h-9 text-xs font-semibold text-status-warning bg-status-warningtint hover:bg-amber-100 border border-status-warning/25 rounded-lg inline-flex items-center justify-center gap-1 disabled:opacity-50"
                    >
                      <span>Request Changes</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openDecisionModal('reject', selectedApplicant)}
                      className="h-9 text-xs font-semibold text-status-error bg-status-errortint hover:bg-red-100 border border-status-error/25 rounded-lg inline-flex items-center justify-center gap-1 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              )}

              {isApproved && (
                <div className="pt-2 border-t border-line space-y-3">
                  <div className="p-3 bg-verify-tint border border-verify/20 rounded-lg text-xs text-verify font-medium">
                    Approved &amp; active in the Business Marketplace.
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openDecisionModal('suspend', selectedApplicant)}
                    className="w-full h-9 text-xs font-semibold text-status-error bg-status-errortint hover:bg-red-100 border border-status-error/25 rounded-lg inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Suspend Marketplace Listing</span>
                  </button>
                </div>
              )}
            </section>
          </aside>
        </div>

        {/* Approve Confirmation Modal */}
        {confirmApproveTarget && (
          <ModalShell
            title={`Approve ${confirmApproveTarget.name}?`}
            subtitle="This marks the profile APPROVED and publishes it immediately in the Business Marketplace."
            onClose={() => {
              setModalError('');
              setConfirmApproveTarget(null);
            }}
            maxWidth="md"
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
              <div className="p-3.5 bg-page rounded-lg border border-line space-y-1 text-sectext">
                <div>
                  <strong className="text-bodytext">Badges applied:</strong>{' '}
                  {[
                    checkIdentity ? 'Identity' : null,
                    checkSamples ? 'Work samples' : null,
                    checkCerts ? 'Certifications' : null,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'None'}
                </div>
                <div>
                  <strong className="text-bodytext">Approval note:</strong>{' '}
                  {approveNote.trim() || 'Verification review approved.'}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setConfirmApproveTarget(null)}
                  className="px-4 py-2 font-semibold text-sectext hover:text-bodytext"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === confirmApproveTarget.id}
                  onClick={() => void handleConfirmApprove()}
                  className="px-5 py-2 font-semibold text-white bg-status-success hover:bg-emerald-800 rounded-lg disabled:opacity-50"
                >
                  {busyId === confirmApproveTarget.id ? 'Approving...' : 'Confirm Approval'}
                </button>
              </div>
            </div>
          </ModalShell>
        )}

        {/* Request Changes / Reject / Suspend Reason Modal */}
        {decisionModal && (
          <ModalShell
            title={
              decisionModal.mode === 'reject'
                ? `Reject ${decisionModal.applicant.name}`
                : decisionModal.mode === 'suspend'
                  ? `Suspend listing: ${decisionModal.applicant.name}`
                  : `Request changes from ${decisionModal.applicant.name}`
            }
            subtitle="Provide a clear reason recorded in the freelancer verification timeline."
            onClose={() => {
              setModalError('');
              setDecisionModal(null);
            }}
            maxWidth="md"
          >
            <form onSubmit={handleConfirmDecision} className="space-y-4 text-xs">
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
                rows={4}
                value={decisionReason}
                onChange={(e) => setDecisionReason(e.target.value)}
                placeholder="Write actionable feedback (at least 5 characters)..."
                className="w-full p-3 bg-page border border-lineinput/60 rounded-lg text-sm"
              />
              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setDecisionModal(null)}
                  className="px-4 py-2 font-semibold text-sectext hover:text-bodytext"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === decisionModal.applicant.id}
                  className="px-5 py-2 font-semibold text-white bg-status-error hover:bg-red-800 rounded-lg disabled:opacity-50"
                >
                  {busyId === decisionModal.applicant.id
                    ? 'Saving...'
                    : decisionModal.mode === 'reject'
                      ? 'Confirm Reject'
                      : decisionModal.mode === 'suspend'
                        ? 'Confirm Suspend'
                        : 'Send Change Request'}
                </button>
              </div>
            </form>
          </ModalShell>
        )}
      </div>
    );
  }

  // =========================================================================
  // VERIFICATION QUEUE WORKSPACE (ADMIN-04)
  // =========================================================================
  const statusTabs: Array<{ id: VerificationBucket; label: string; count: number }> = [
    { id: 'ready', label: 'Ready for Review', count: counts.ready },
    { id: 'under-review', label: 'Under Review', count: counts.underReview },
    { id: 'changes-requested', label: 'Changes Requested', count: counts.changesRequested },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
    { id: 'drafts', label: 'Unsubmitted Drafts', count: counts.drafts },
  ];

  return (
    <div data-screen-id="ADMIN-04" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">People &amp; Trust</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">
            Freelancer Verification
          </h1>
          <p className="text-sm text-sectext max-w-2xl">
            Inspect submitted freelancer profiles, review work samples and documents, and approve qualified talent for the Business Marketplace.
          </p>
        </div>
      </div>

      {/* Status Filter Tabs & Search */}
      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle space-y-4">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
          {statusTabs.map((tab) => {
            const active = bucket === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBucket(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 inline-flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-status-infotint text-brand font-semibold'
                    : 'text-sectext hover:text-bodytext hover:bg-secbg'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                    active ? 'bg-brand text-white' : 'bg-page text-sectext border border-line'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search by applicant name, email, specialty, or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>
      </div>

      {/* Queue List / Table */}
      <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
        {filteredApplicants.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <ShieldCheck className="w-7 h-7 text-verify mx-auto" />
            <h2 className="text-sm font-semibold text-bodytext">
              {bucket === 'ready'
                ? 'No submitted applications in Ready for Review'
                : 'No profiles found in this category'}
            </h2>
            <p className="text-xs text-sectext max-w-md mx-auto">
              {bucket === 'drafts'
                ? 'Unsubmitted drafts belong to freelancers who have not submitted verification yet.'
                : bucket === 'ready' && counts.drafts > 0
                  ? `${counts.drafts} profile(s) are in Unsubmitted Drafts. Only freelancers who submit verification appear in Ready for Review.`
                  : 'Try another verification status tab or adjust your search query.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead className="bg-secbg border-b border-line text-sectext font-semibold">
                <tr>
                  <th className="py-3.5 px-5">Applicant</th>
                  <th className="py-3.5 px-4">Services &amp; Proof</th>
                  <th className="py-3.5 px-4">Readiness</th>
                  <th className="py-3.5 px-4">Submitted</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredApplicants.map((f) => {
                  const raw = getRawStatus(f);
                  const isDraft = raw === 'DRAFT';
                  const readiness = computeReadinessScore(f);
                  const tone =
                    raw === 'APPROVED'
                      ? 'verify'
                      : raw === 'REJECTED' || raw === 'SUSPENDED'
                        ? 'error'
                        : isDraft
                          ? 'neutral'
                          : raw === 'CHANGES_REQUESTED'
                            ? 'warning'
                            : 'info';

                  return (
                    <tr key={f.id} className="hover:bg-page/70 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={f.avatar}
                            alt={f.name}
                            className="w-9 h-9 rounded-full object-cover border border-line shrink-0"
                          />
                          <div className="min-w-0">
                            <strong className="text-sm font-semibold text-bodytext block truncate">
                              {f.name}
                            </strong>
                            <span className="text-sectext block truncate">
                              {f.email || f.headline}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-bodytext">
                        <div>{f.categories.length} service(s)</div>
                        <span className="text-sectext">
                          {f.portfolio.length} portfolio • {f.certifications.length} credential(s)
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-secbg overflow-hidden">
                            <div
                              className="h-full bg-verify rounded-full"
                              style={{ width: `${readiness.percent}%` }}
                            />
                          </div>
                          <span className="font-semibold text-bodytext tabular-nums">
                            {readiness.percent}%
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-sectext whitespace-nowrap">
                        {f.submittedAt ? new Date(f.submittedAt).toLocaleDateString() : 'Not submitted'}
                      </td>
                      <td className="py-4 px-4">
                        <StatusBadge label={isDraft ? 'Draft' : f.verificationStatus} tone={tone} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectApplicant(f.id)}
                          className={`px-3.5 h-8 text-xs font-semibold rounded-lg transition-colors ${
                            isDraft
                              ? 'text-bodytext bg-page hover:bg-secbg border border-line'
                              : 'text-white bg-brand hover:bg-brand-hover'
                          }`}
                        >
                          {isDraft ? 'View Draft' : 'Inspect & Review'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
