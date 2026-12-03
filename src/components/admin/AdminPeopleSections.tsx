import React, { useMemo, useState } from 'react';
import {
  Copy,
  Lock,
  Search,
  ShieldCheck,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AdminStaffInviteResult, AdminUserSummary } from '../../types';
import { ModalShell, StatusBadge } from '../ui';

interface UsersProps {
  users: AdminUserSummary[];
  busyId: string | null;
  onSuspendUser: (userId: string, reason: string) => Promise<void>;
  onReactivateUser: (userId: string) => Promise<void>;
  onInspectFreelancer?: (freelancerProfileId: string) => void;
}

export const AdminUsersSection: React.FC<UsersProps> = ({
  users,
  busyId,
  onSuspendUser,
  onReactivateUser,
  onInspectFreelancer,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'BUSINESS' | 'FREELANCER' | 'ADMIN' | 'EXPERT'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED' | 'UNVERIFIED'>('ALL');

  const [inspectingUser, setInspectingUser] = useState<AdminUserSummary | null>(null);
  const [suspendingUser, setSuspendingUser] = useState<AdminUserSummary | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [reactivatingUser, setReactivatingUser] = useState<AdminUserSummary | null>(null);
  const [modalError, setModalError] = useState('');

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.businessName || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const handleConfirmSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendingUser) return;
    const trimmed = suspendReason.trim();
    if (trimmed.length < 5) {
      setModalError('Please enter a reason of at least 5 characters.');
      return;
    }
    setModalError('');
    try {
      await onSuspendUser(suspendingUser.id, trimmed);
      setSuspendingUser(null);
      setSuspendReason('');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to suspend user account.');
    }
  };

  const handleConfirmReactivate = async () => {
    if (!reactivatingUser) return;
    setModalError('');
    try {
      await onReactivateUser(reactivatingUser.id);
      setReactivatingUser(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to reactivate account.');
    }
  };

  return (
    <div data-screen-id="ADMIN-02" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">People</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">Users</h1>
          <p className="text-sm text-sectext max-w-2xl">
            Inspect registered Business, Freelancer, and staff accounts, search by role or status, and enforce account suspensions.
          </p>
        </div>
        <div className="text-xs text-sectext tabular-nums">
          Total accounts: <strong className="text-bodytext">{users.length}</strong>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search by full name, email, or business..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as any)}
            aria-label="Filter users by role"
            className="h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
          >
            <option value="ALL">All roles</option>
            <option value="BUSINESS">Business</option>
            <option value="FREELANCER">Freelancer</option>
            <option value="ADMIN">Admin</option>
            <option value="EXPERT">Expert</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            aria-label="Filter users by account status"
            className="h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="UNVERIFIED">Legacy Unverified</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-1">
            <Users className="w-6 h-6 text-sectext mx-auto" />
            <p className="text-sm font-semibold text-bodytext">No accounts match these filters</p>
            <p className="text-xs text-sectext">
              Clear your search term or adjust the role and status dropdowns.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="bg-secbg border-b border-line text-sectext font-semibold">
                <tr>
                  <th className="py-3.5 px-5">User Name &amp; Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Workspace / Verification</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredUsers.map((u) => {
                  const isSuspended = u.status === 'SUSPENDED';
                  const isAdmin = u.role === 'ADMIN';
                  const isBusy = busyId === u.id;

                  return (
                    <tr key={u.id} className="hover:bg-page/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <strong className="text-sm font-semibold text-bodytext block">
                          {u.fullName}
                        </strong>
                        <span className="text-sectext">{u.email}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          label={u.role}
                          tone={isAdmin ? 'ai' : u.role === 'FREELANCER' ? 'verify' : 'info'}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-sectext">
                        {u.role === 'BUSINESS' && (u.businessName || 'New business workspace')}
                        {u.role === 'FREELANCER' && (
                          <span>
                            {u.verificationStatus || 'DRAFT'}
                            {u.isPublished ? ' • Public' : ''}
                          </span>
                        )}
                        {(u.role === 'ADMIN' || u.role === 'EXPERT') && 'Internal operations'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          label={u.status}
                          tone={
                            isSuspended ? 'error' : u.status === 'ACTIVE' ? 'success' : 'warning'
                          }
                        />
                      </td>
                      <td className="py-3.5 px-4 text-sectext whitespace-nowrap">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectingUser(u)}
                            className="px-2.5 h-8 text-xs font-medium text-bodytext bg-page hover:bg-secbg border border-line rounded-lg"
                          >
                            Details
                          </button>

                          {!isAdmin &&
                            (isSuspended ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setModalError('');
                                  setReactivatingUser(u);
                                }}
                                className="px-3 h-8 text-xs font-semibold text-status-success bg-status-successtint hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1 disabled:opacity-50"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setModalError('');
                                  setSuspendReason('');
                                  setSuspendingUser(u);
                                }}
                                className="px-3 h-8 text-xs font-semibold text-status-error bg-status-errortint hover:bg-red-100 rounded-lg inline-flex items-center gap-1 disabled:opacity-50"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>Suspend</span>
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* User Detail Modal */}
      {inspectingUser && (
        <ModalShell
          title={inspectingUser.fullName}
          subtitle={inspectingUser.email}
          onClose={() => setInspectingUser(null)}
          maxWidth="md"
          footer={
            <div className="w-full flex items-center justify-between gap-2">
              {inspectingUser.freelancerProfileId && onInspectFreelancer ? (
                <button
                  type="button"
                  onClick={() => {
                    const id = inspectingUser.freelancerProfileId!;
                    setInspectingUser(null);
                    onInspectFreelancer(id);
                  }}
                  className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
                >
                  Open Verification Review
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setInspectingUser(null)}
                className="px-4 h-9 text-xs font-semibold text-bodytext bg-page border border-line rounded-lg"
              >
                Close
              </button>
            </div>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3.5 bg-page rounded-lg border border-line">
              <div>
                <span className="text-sectext block">Account Role</span>
                <strong className="text-bodytext">{inspectingUser.role}</strong>
              </div>
              <div>
                <span className="text-sectext block">Status</span>
                <strong className="text-bodytext">{inspectingUser.status}</strong>
              </div>
              <div>
                <span className="text-sectext block">Created</span>
                <strong className="text-bodytext">
                  {new Date(inspectingUser.createdAt).toLocaleString()}
                </strong>
              </div>
              <div>
                <span className="text-sectext block">Last Login</span>
                <strong className="text-bodytext">
                  {inspectingUser.lastLoginAt
                    ? new Date(inspectingUser.lastLoginAt).toLocaleString()
                    : 'Not recorded'}
                </strong>
              </div>
            </div>
            {inspectingUser.businessName && (
              <div className="p-3 bg-page rounded-lg border border-line">
                <span className="text-sectext block">Business Workspace</span>
                <strong className="text-bodytext">{inspectingUser.businessName}</strong>
              </div>
            )}
          </div>
        </ModalShell>
      )}

      {/* Suspend Confirmation Modal */}
      {suspendingUser && (
        <ModalShell
          title={`Suspend ${suspendingUser.fullName}`}
          subtitle="Revokes active sessions immediately and prevents future sign-in until restored."
          onClose={() => {
            setModalError('');
            setSuspendingUser(null);
          }}
          maxWidth="md"
        >
          <form onSubmit={handleConfirmSuspend} className="space-y-4 text-xs">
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
                Suspension reason <span className="text-status-error">*</span>
              </label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="Reason recorded in audit log (min 5 characters)..."
                className="w-full p-3 bg-page border border-lineinput/60 rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setSuspendingUser(null)}
                className="px-4 py-2 font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === suspendingUser.id}
                className="px-4 py-2 font-semibold text-white bg-status-error hover:bg-red-800 rounded-lg disabled:opacity-50"
              >
                {busyId === suspendingUser.id ? 'Suspending...' : 'Confirm Suspension'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Restore Confirmation Modal */}
      {reactivatingUser && (
        <ModalShell
          title={`Restore ${reactivatingUser.fullName}?`}
          subtitle="Allows this user account to sign back into their workspace."
          onClose={() => {
            setModalError('');
            setReactivatingUser(null);
          }}
          maxWidth="sm"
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
            <p className="text-sectext">
              Account <strong className="text-bodytext">{reactivatingUser.email}</strong> will be returned to{' '}
              <strong>ACTIVE</strong> status and logged in the audit trail.
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setReactivatingUser(null)}
                className="px-4 py-2 font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === reactivatingUser.id}
                onClick={() => void handleConfirmReactivate()}
                className="px-4 py-2 font-semibold text-white bg-status-success hover:bg-emerald-800 rounded-lg disabled:opacity-50"
              >
                {busyId === reactivatingUser.id ? 'Restoring...' : 'Confirm Restore'}
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  );
};

// =========================================================================
// STAFF MANAGEMENT (ADMIN-18)
// =========================================================================
interface StaffProps {
  users: AdminUserSummary[];
  busyId: string | null;
  onInviteStaff: (payload: {
    email: string;
    fullName?: string;
    role: 'ADMIN' | 'EXPERT';
  }) => Promise<AdminStaffInviteResult>;
  onCopySuccess: (msg: string) => void;
}

export const AdminStaffSection: React.FC<StaffProps> = ({
  users,
  busyId,
  onInviteStaff,
  onCopySuccess,
}) => {
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'EXPERT'>('EXPERT');
  const [createdInvite, setCreatedInvite] = useState<AdminStaffInviteResult | null>(null);
  const [modalError, setModalError] = useState('');

  const staffAccounts = useMemo(
    () => users.filter((u) => u.role === 'ADMIN' || u.role === 'EXPERT'),
    [users]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setModalError('');
    try {
      const invite = await onInviteStaff({
        email: email.trim(),
        fullName: fullName.trim() || undefined,
        role,
      });
      setCreatedInvite(invite);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to generate staff invitation.');
    }
  };

  return (
    <div data-screen-id="ADMIN-18" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">People &amp; Permissions</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">
            Staff Management
          </h1>
          <p className="text-sm text-sectext max-w-2xl">
            Manage individual Admin and Growth Expert operators and issue single-use staff invitations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setModalError('');
            setCreatedInvite(null);
            setEmail('');
            setFullName('');
            setRole('EXPERT');
            setShowInviteModal(true);
          }}
          className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5 shadow-subtle shrink-0 self-start sm:self-end"
        >
          <UserPlus className="w-4 h-4" />
          <span>Invite Staff Member</span>
        </button>
      </div>

      {/* Role Governance Notice */}
      <section className="bg-surface rounded-xl border border-line p-4 sm:p-5 shadow-subtle flex items-start gap-3 text-xs">
        <ShieldCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="text-bodytext block">Role Governance &amp; Access Policy</strong>
          <p className="text-sectext leading-relaxed">
            Public registration strictly allows Business and Freelancer accounts. Individual Admin and Expert staff accounts are provisioned via explicit 24-hour invitation links and logged individually in the platform audit trail.
          </p>
        </div>
      </section>

      {/* Staff Accounts Table */}
      <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-semibold text-bodytext">
            Staff Directory ({staffAccounts.length})
          </h2>
        </div>
        {staffAccounts.length === 0 ? (
          <p className="px-5 py-10 text-xs text-sectext text-center">
            No staff accounts found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-secbg border-b border-line text-sectext font-semibold">
                <tr>
                  <th className="py-3.5 px-5">Name &amp; Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {staffAccounts.map((staff) => (
                  <tr key={staff.id} className="hover:bg-page/70 transition-colors">
                    <td className="py-3.5 px-5">
                      <strong className="text-sm font-semibold text-bodytext block">
                        {staff.fullName}
                      </strong>
                      <span className="text-sectext">{staff.email}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge
                        label={staff.role}
                        tone={staff.role === 'ADMIN' ? 'ai' : 'info'}
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge
                        label={staff.status}
                        tone={staff.status === 'ACTIVE' ? 'success' : 'error'}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-sectext whitespace-nowrap">
                      {staff.lastLoginAt
                        ? new Date(staff.lastLoginAt).toLocaleString()
                        : 'Never signed in'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showInviteModal && (
        <ModalShell
          title="Invite Staff Member"
          subtitle="Generate a single-use 24-hour invitation link for an Operations Admin or Growth Expert."
          onClose={() => {
            setModalError('');
            setShowInviteModal(false);
          }}
          maxWidth="md"
        >
          {createdInvite ? (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-status-successtint border border-status-success/25 text-status-success rounded-lg">
                <strong>Invitation created for {createdInvite.email}</strong> ({createdInvite.role})
              </div>
              <div className="space-y-1.5">
                <label className="block font-semibold text-bodytext">One-time invite URL</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={createdInvite.inviteUrl}
                    className="flex-1 h-9 px-3 bg-page border border-line rounded-lg font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(createdInvite.inviteUrl);
                      onCopySuccess('Invite URL copied to clipboard.');
                    }}
                    className="px-3 h-9 bg-brand text-white rounded-lg font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>
                <p className="text-sectext">
                  Share this link securely with the invited team member. Expires{' '}
                  {new Date(createdInvite.expiresAt).toLocaleString()}.
                </p>
              </div>
              <div className="flex justify-end pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-bodytext bg-page border border-line rounded-lg"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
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
                  Staff Email <span className="text-status-error">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@aizdigi.com"
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-bodytext mb-1.5">
                  Full Name (optional)
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Meera Nair"
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-bodytext mb-1.5">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'ADMIN' | 'EXPERT')}
                  className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                >
                  <option value="EXPERT">Growth Expert (EXPERT)</option>
                  <option value="ADMIN">Operations Admin (ADMIN)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 font-semibold text-sectext"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === 'invite-staff'}
                  className="px-4 py-2 font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
                >
                  {busyId === 'invite-staff' ? 'Generating...' : 'Generate Invite Link'}
                </button>
              </div>
            </form>
          )}
        </ModalShell>
      )}
    </div>
  );
};
