import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type {
  AdminAuditLog,
  AdminBillingOverview,
  AdminMasterPlanOverview,
  AdminStaffInviteResult,
  AdminStats,
  AdminUserSummary,
  DisputeCase,
  FreelancerProfile,
  ModerationFlagItem,
  ServiceCategory,
  SupportTicket,
} from '../types';
import { AdminOverviewSection } from '../components/admin/AdminOverviewSection';
import { AdminVerificationSection } from '../components/admin/AdminVerificationSection';
import { AdminStaffSection, AdminUsersSection } from '../components/admin/AdminPeopleSections';
import {
  AdminAuditLogSection,
  AdminCategoriesSection,
} from '../components/admin/AdminCatalogAndAuditSections';
import {
  AdminBillingSections,
  AdminDisputesSection,
  AdminMarketplaceActivitySection,
  AdminMasterPlanSection,
  AdminModerationSection,
  AdminPlatformInsightsSection,
  AdminSupportSection,
} from '../components/admin/AdminProvisionalSections';

interface Props {
  freelancers: FreelancerProfile[];
  categories: ServiceCategory[];
  activeSubView?: string;
  selectedProfileId?: string;
  auditLogsData?: AdminAuditLog[];
  usersData?: AdminUserSummary[];
  statsData?: AdminStats | null;
  supportTicketsData?: SupportTicket[];
  disputesData?: DisputeCase[];
  moderationFlagsData?: ModerationFlagItem[];
  masterPlanData?: AdminMasterPlanOverview | null;
  billingOverviewData?: AdminBillingOverview | null;
  onNavigate?: (view: string, extra?: Record<string, unknown>) => void;
  onApproveFreelancer: (
    id: string,
    payload?: {
      reason?: string;
      identityVerified?: boolean;
      workSamplesVerified?: boolean;
      certificationsVerified?: boolean;
    }
  ) => Promise<void>;
  onMarkUnderReview?: (id: string) => Promise<void>;
  onRejectFreelancer: (id: string, reason: string) => Promise<void>;
  onRejectVerification?: (id: string, reason: string) => Promise<void>;
  onSuspendFreelancer?: (id: string, reason: string) => Promise<void>;
  onSuspendUser?: (userId: string, reason: string) => Promise<void>;
  onReactivateUser?: (userId: string) => Promise<void>;
  onAddCategory: (category: { name: string; description: string }) => Promise<void> | void;
  onToggleCategory?: (categoryId: string) => Promise<void>;
  onInviteStaff?: (payload: {
    email: string;
    fullName?: string;
    role: 'ADMIN' | 'EXPERT';
  }) => Promise<AdminStaffInviteResult>;
  onReplySupportTicket?: (
    ticketId: string,
    body: string,
    status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  ) => Promise<void>;
  onUpdateSupportTicketStatus?: (
    ticketId: string,
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  ) => Promise<void>;
  onDecideDispute?: (
    disputeId: string,
    status: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED',
    resolutionNote: string
  ) => Promise<void>;
  onDecideModerationFlag?: (
    flagId: string,
    decision: 'DISMISSED' | 'ACTION_TAKEN',
    decisionNote: string
  ) => Promise<void>;
  onAssignMasterPlanExpert?: (
    inquiryId: string,
    payload: {
      expertUserId: string;
      serviceFocus?: string;
      nextDueItem?: string;
      nextDueDate?: string;
    }
  ) => Promise<void>;
  onCreateBillingRecord?: (payload: {
    businessId: string;
    planId: 'free' | 'growth' | 'enterprise';
    description: string;
    amountInr: number;
    referenceCode?: string;
    notes?: string;
  }) => Promise<void>;
}

export const AdminDashboardView: React.FC<Props> = ({
  freelancers,
  categories,
  activeSubView = 'admin-dashboard',
  selectedProfileId,
  auditLogsData = [],
  usersData = [],
  statsData = null,
  supportTicketsData = [],
  disputesData = [],
  moderationFlagsData = [],
  masterPlanData = null,
  billingOverviewData = null,
  onNavigate,
  onApproveFreelancer,
  onMarkUnderReview,
  onRejectFreelancer,
  onRejectVerification,
  onSuspendFreelancer,
  onSuspendUser,
  onReactivateUser,
  onAddCategory,
  onToggleCategory,
  onInviteStaff,
  onReplySupportTicket,
  onUpdateSupportTicketStatus,
  onDecideDispute,
  onDecideModerationFlag,
  onAssignMasterPlanExpert,
  onCreateBillingRecord,
}) => {
  const [inspectingIdState, setInspectingIdState] = useState<string | null>(
    selectedProfileId || null
  );
  const [prevRouteProfileId, setPrevRouteProfileId] = useState(selectedProfileId);
  if (prevRouteProfileId !== selectedProfileId) {
    setPrevRouteProfileId(selectedProfileId);
    setInspectingIdState(selectedProfileId || null);
  }

  const [prevSubViewState, setPrevSubViewState] = useState(activeSubView);
  if (prevSubViewState !== activeSubView) {
    setPrevSubViewState(activeSubView);
    if (activeSubView !== 'admin-verification-detail') {
      setInspectingIdState(null);
    }
  }

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const navigateAdmin = (view: string, extra?: Record<string, unknown>) => {
    setActionError('');
    if (onNavigate) {
      onNavigate(view, extra);
    }
  };

  const openApplicantReview = (id: string | null) => {
    setActionError('');
    setInspectingIdState(id);
    if (onNavigate) {
      if (id) {
        onNavigate('admin-verification-detail', { params: { id } });
      } else {
        onNavigate('admin-verification');
      }
    }
  };

  const runAction = async (
    id: string,
    fn: () => Promise<void>,
    successMsg: string,
    rethrow = false
  ) => {
    setActionError('');
    setActionSuccess('');
    setBusyId(id);
    try {
      await fn();
      setActionSuccess(successMsg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete action.';
      setActionError(msg);
      if (rethrow) throw err;
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveAction = async (
    id: string,
    payload: {
      reason?: string;
      identityVerified: boolean;
      workSamplesVerified: boolean;
      certificationsVerified: boolean;
    }
  ) => {
    const name = freelancers.find((f) => f.id === id)?.name || 'Freelancer';
    await runAction(
      id,
      () => onApproveFreelancer(id, payload),
      `${name} was approved and published. They are now eligible in the Business Marketplace.`,
      true
    );
  };

  const handleStartReviewAction = async (id: string) => {
    if (!onMarkUnderReview) return;
    await runAction(id, () => onMarkUnderReview(id), 'Verification moved to Under Review.');
  };

  const handleRequestChangesAction = async (id: string, reason: string) => {
    await runAction(
      id,
      () => onRejectFreelancer(id, reason),
      'Change request recorded and sent to the freelancer.',
      true
    );
  };

  const handleRejectAction = async (id: string, reason: string) => {
    if (!onRejectVerification) return;
    await runAction(
      id,
      () => onRejectVerification(id, reason),
      'Verification application rejected cleanly.',
      true
    );
  };

  const handleSuspendListingAction = async (id: string, reason: string) => {
    if (!onSuspendFreelancer) return;
    await runAction(
      id,
      () => onSuspendFreelancer(id, reason),
      'Freelancer marketplace listing suspended and hidden from clients.',
      true
    );
  };

  const handleSuspendUserAction = async (userId: string, reason: string) => {
    if (!onSuspendUser) return;
    await runAction(
      userId,
      () => onSuspendUser(userId, reason),
      'User account suspended and active sessions revoked.',
      true
    );
  };

  const handleReactivateUserAction = async (userId: string) => {
    if (!onReactivateUser) return;
    await runAction(
      userId,
      () => onReactivateUser(userId),
      'User account restored to ACTIVE status.',
      true
    );
  };

  const handleAddCategoryAction = async (category: { name: string; description: string }) => {
    await runAction(
      'add-category',
      async () => {
        await onAddCategory(category);
      },
      `Category "${category.name}" saved to catalog.`,
      true
    );
  };

  const handleToggleCategoryAction = async (categoryId: string) => {
    if (!onToggleCategory) return;
    await runAction(categoryId, () => onToggleCategory(categoryId), 'Service category status updated.');
  };

  const handleInviteStaffAction = async (payload: {
    email: string;
    fullName?: string;
    role: 'ADMIN' | 'EXPERT';
  }): Promise<AdminStaffInviteResult> => {
    if (!onInviteStaff) {
      throw new Error('Staff invitation handler is unavailable.');
    }
    setActionError('');
    setActionSuccess('');
    setBusyId('invite-staff');
    try {
      const invite = await onInviteStaff(payload);
      setActionSuccess(`One-time staff invite generated for ${invite.email}.`);
      return invite;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to invite staff.';
      setActionError(msg);
      throw err;
    } finally {
      setBusyId(null);
    }
  };

  const renderSection = () => {
    if (
      activeSubView === 'admin-verification' ||
      activeSubView === 'admin-verification-detail'
    ) {
      return (
        <AdminVerificationSection
          freelancers={freelancers}
          selectedApplicantId={inspectingIdState}
          busyId={busyId}
          onSelectApplicant={openApplicantReview}
          onApprove={handleApproveAction}
          onMarkUnderReview={handleStartReviewAction}
          onRequestChanges={handleRequestChangesAction}
          onReject={handleRejectAction}
          onSuspend={handleSuspendListingAction}
        />
      );
    }

    if (activeSubView === 'admin-users' || activeSubView === 'admin-user-detail') {
      return (
        <AdminUsersSection
          users={usersData}
          busyId={busyId}
          onSuspendUser={handleSuspendUserAction}
          onReactivateUser={handleReactivateUserAction}
          onInspectFreelancer={(profileId) => openApplicantReview(profileId)}
        />
      );
    }

    if (activeSubView === 'admin-staff') {
      return (
        <AdminStaffSection
          users={usersData}
          busyId={busyId}
          onInviteStaff={handleInviteStaffAction}
          onCopySuccess={(msg) => setActionSuccess(msg)}
        />
      );
    }

    if (activeSubView === 'admin-categories') {
      return (
        <AdminCategoriesSection
          categories={categories}
          busyId={busyId}
          onAddCategory={handleAddCategoryAction}
          onToggleCategory={handleToggleCategoryAction}
        />
      );
    }

    if (activeSubView === 'admin-audit') {
      return <AdminAuditLogSection logs={auditLogsData} />;
    }

    if (activeSubView === 'admin-moderation') {
      return (
        <AdminModerationSection
          flags={moderationFlagsData}
          busyId={busyId}
          onDecideFlag={async (flagId, decision, note) => {
            if (!onDecideModerationFlag) return;
            await runAction(
              flagId,
              () => onDecideModerationFlag(flagId, decision, note),
              'Moderation flag decision saved cleanly.',
              true
            );
          }}
        />
      );
    }

    if (activeSubView === 'admin-marketplace') {
      return (
        <AdminMarketplaceActivitySection
          freelancers={freelancers}
          statsData={statsData}
          onInspectApplicant={(id) => openApplicantReview(id)}
        />
      );
    }

    if (activeSubView === 'admin-disputes' || activeSubView === 'admin-reports') {
      return (
        <AdminDisputesSection
          disputes={disputesData}
          busyId={busyId}
          onDecideDispute={async (disputeId, status, resolutionNote) => {
            if (!onDecideDispute) return;
            await runAction(
              disputeId,
              () => onDecideDispute(disputeId, status, resolutionNote),
              'Dispute resolution recorded in MySQL.',
              true
            );
          }}
        />
      );
    }

    if (activeSubView === 'admin-support') {
      return (
        <AdminSupportSection
          tickets={supportTicketsData}
          busyId={busyId}
          onReplyTicket={async (ticketId, body, status) => {
            if (!onReplySupportTicket) return;
            await runAction(
              ticketId,
              () => onReplySupportTicket(ticketId, body, status),
              'Support reply sent and persisted.',
              true
            );
          }}
          onUpdateTicketStatus={async (ticketId, status) => {
            if (!onUpdateSupportTicketStatus) return;
            await runAction(
              ticketId,
              () => onUpdateSupportTicketStatus(ticketId, status),
              'Support ticket status updated.',
              true
            );
          }}
        />
      );
    }

    if (
      activeSubView === 'admin-master-plan' ||
      activeSubView === 'admin-master-plan-detail'
    ) {
      return (
        <AdminMasterPlanSection
          masterPlanData={masterPlanData}
          busyId={busyId}
          onAssignExpert={async (inquiryId, payload) => {
            if (!onAssignMasterPlanExpert) return;
            await runAction(
              inquiryId,
              () => onAssignMasterPlanExpert(inquiryId, payload),
              'Growth Expert assigned and Master Plan engagement activated.',
              true
            );
          }}
        />
      );
    }

    if (activeSubView === 'admin-plans') {
      return (
        <AdminBillingSections
          mode="plans"
          billingOverview={billingOverviewData}
          busyId={busyId}
          onNavigate={navigateAdmin}
          onCreateBillingRecord={async (payload) => {
            if (!onCreateBillingRecord) return;
            await runAction(
              'create-billing-record',
              () => onCreateBillingRecord(payload),
              'Manual billing record logged.',
              true
            );
          }}
        />
      );
    }
    if (activeSubView === 'admin-subscriptions') {
      return (
        <AdminBillingSections
          mode="subscriptions"
          billingOverview={billingOverviewData}
          busyId={busyId}
          onCreateBillingRecord={async (payload) => {
            if (!onCreateBillingRecord) return;
            await runAction(
              'create-billing-record',
              () => onCreateBillingRecord(payload),
              'Manual billing record logged.',
              true
            );
          }}
        />
      );
    }
    if (activeSubView === 'admin-payments') {
      return (
        <AdminBillingSections
          mode="payments"
          billingOverview={billingOverviewData}
          busyId={busyId}
          onCreateBillingRecord={async (payload) => {
            if (!onCreateBillingRecord) return;
            await runAction(
              'create-billing-record',
              () => onCreateBillingRecord(payload),
              'Manual billing record logged in ledger.',
              true
            );
          }}
        />
      );
    }

    if (activeSubView === 'admin-analytics') {
      return (
        <AdminPlatformInsightsSection
          mode="analytics"
          statsData={statsData}
          freelancers={freelancers}
          categories={categories}
          onNavigate={navigateAdmin}
        />
      );
    }
    if (activeSubView === 'admin-ai') {
      return (
        <AdminPlatformInsightsSection
          mode="ai"
          statsData={statsData}
          onNavigate={navigateAdmin}
        />
      );
    }

    const openSupportCount = supportTicketsData.filter((t) => t.status !== 'Resolved').length;
    const openDisputesCount = disputesData.filter(
      (d) => d.status === 'Open' || d.status === 'Under review'
    ).length;
    const openModerationCount = moderationFlagsData.filter((f) => f.status === 'OPEN').length;
    const pendingMasterPlanCount =
      masterPlanData?.inquiries.filter((i) => i.status === 'NEW').length ?? 0;

    return (
      <AdminOverviewSection
        freelancers={freelancers}
        categories={categories}
        usersData={usersData}
        auditLogs={auditLogsData}
        statsData={statsData}
        openSupportCount={openSupportCount}
        openDisputesCount={openDisputesCount}
        openModerationCount={openModerationCount}
        pendingMasterPlanCount={pendingMasterPlanCount}
        onNavigate={navigateAdmin}
        onInspectApplicant={(id) => openApplicantReview(id)}
      />
    );
  };

  return (
    <div className="space-y-5">
      {actionError && (
        <div
          role="alert"
          className="p-3.5 bg-status-errortint border border-status-error/25 text-status-error rounded-xl text-xs font-medium flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionError('')}
            aria-label="Dismiss error"
            className="p-1 hover:bg-red-100 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="p-3.5 bg-status-successtint border border-status-success/25 text-status-success rounded-xl text-xs font-medium flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionSuccess}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionSuccess('')}
            aria-label="Dismiss confirmation"
            className="p-1 hover:bg-emerald-100 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {renderSection()}
    </div>
  );
};
