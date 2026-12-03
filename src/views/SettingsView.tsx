import React, { useState } from 'react';
import {
  User,
  Bell,
  Sparkles,
  ShieldAlert,
  Trash2,
  Check,
  Save,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import type {
  BusinessProfile,
  NotificationPreferences,
  UserAccount,
  UserRole,
} from '../types';
import { PageHeader, ModalShell } from '../components/ui';

const getExportFilename = () => `AIZDIGI_Workspace_Export_${Date.now()}.json`;

interface Props {
  profile: BusinessProfile;
  currentRole: UserRole;
  currentAccount?: UserAccount;
  notificationPrefs?: NotificationPreferences;
  onSaveProfile: (profile: BusinessProfile) => Promise<void> | void;
  onUpdateAccount?: (payload: {
    fullName?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
  onUpdateNotificationPrefs?: (prefs: NotificationPreferences) => Promise<void>;
  onExportData?: () => Promise<Record<string, unknown>>;
  onCloseAccount?: (confirmation: string) => Promise<void>;
  onNavigate: (view: string) => void;
  hasActiveProjects?: boolean;
}

export const SettingsView: React.FC<Props> = ({
  profile,
  currentRole,
  currentAccount,
  notificationPrefs,
  onSaveProfile,
  onUpdateAccount,
  onUpdateNotificationPrefs,
  onExportData,
  onCloseAccount,
  onNavigate,
  hasActiveProjects = false,
}) => {
  const [activeTab, setActiveTab] = useState<'account' | 'notifications' | 'ai-data' | 'privacy'>(
    'account'
  );

  const defaultName =
    currentAccount?.name ||
    (currentRole === 'business'
      ? 'Business Owner'
      : currentRole === 'freelancer'
        ? 'Freelancer'
        : currentRole === 'expert'
          ? 'Growth Expert'
          : 'Platform Operations');
  const defaultEmail = currentAccount?.email || '';

  const [accountName, setAccountName] = useState(defaultName);
  const [accountEmail, setAccountEmail] = useState(defaultEmail);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [accountSavedMsg, setAccountSavedMsg] = useState('');
  const [accountErrorMsg, setAccountErrorMsg] = useState('');
  const [isSavingAccount, setIsSavingAccount] = useState(false);

  const [emailRecs, setEmailRecs] = useState(notificationPrefs?.emailRecs ?? true);
  const [emailHiring, setEmailHiring] = useState(notificationPrefs?.emailHiring ?? true);
  const [emailMilestones, setEmailMilestones] = useState(notificationPrefs?.emailMilestones ?? true);
  const [emailMarketing, setEmailMarketing] = useState(notificationPrefs?.emailMarketing ?? false);
  const [notifSavedMsg, setNotifSavedMsg] = useState('');
  const [notifErrorMsg, setNotifErrorMsg] = useState('');
  const [isSavingNotifs, setIsSavingNotifs] = useState(false);

  const [aiContextData, setAiContextData] = useState<BusinessProfile>(profile);
  const [aiDataSavedMsg, setAiDataSavedMsg] = useState('');

  const [prevSettingsKey, setPrevSettingsKey] = useState(
    `${currentRole}_${profile.id}_${currentAccount?.id || ''}_${currentAccount?.email || ''}_${currentAccount?.name || ''}`
  );
  const nextSettingsKey = `${currentRole}_${profile.id}_${currentAccount?.id || ''}_${currentAccount?.email || ''}_${currentAccount?.name || ''}`;
  if (prevSettingsKey !== nextSettingsKey) {
    setPrevSettingsKey(nextSettingsKey);
    setAccountName(defaultName);
    setAccountEmail(defaultEmail);
    setAiContextData(profile);
  }

  const prefKey = JSON.stringify(notificationPrefs || {});
  const [prevPrefKey, setPrevPrefKey] = useState(prefKey);
  if (prevPrefKey !== prefKey && notificationPrefs) {
    setPrevPrefKey(prefKey);
    setEmailRecs(notificationPrefs.emailRecs);
    setEmailHiring(notificationPrefs.emailHiring);
    setEmailMilestones(notificationPrefs.emailMilestones);
    setEmailMarketing(notificationPrefs.emailMarketing);
  }

  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isClosingAccount, setIsClosingAccount] = useState(false);

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountErrorMsg('');
    setAccountSavedMsg('');
    setIsSavingAccount(true);
    try {
      if (onUpdateAccount) {
        await onUpdateAccount({
          fullName: accountName.trim() || undefined,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        });
      }
      setCurrentPassword('');
      setNewPassword('');
      setAccountSavedMsg('Account settings saved.');
      setTimeout(() => setAccountSavedMsg(''), 3000);
    } catch (err) {
      setAccountErrorMsg(err instanceof Error ? err.message : 'Unable to save account details.');
    } finally {
      setIsSavingAccount(false);
    }
  };

  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotifErrorMsg('');
    setNotifSavedMsg('');
    setIsSavingNotifs(true);
    try {
      if (onUpdateNotificationPrefs) {
        await onUpdateNotificationPrefs({
          emailRecs,
          emailHiring,
          emailMilestones,
          emailMarketing,
        });
      }
      setNotifSavedMsg('Notification preferences saved.');
      setTimeout(() => setNotifSavedMsg(''), 3000);
    } catch (err) {
      setNotifErrorMsg(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setIsSavingNotifs(false);
    }
  };

  const handleSaveAIContext = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveProfile(aiContextData);
    setAiDataSavedMsg('Business summary updated. The AI Advisor will use these details.');
    setTimeout(() => setAiDataSavedMsg(''), 3500);
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const exportPayload = onExportData
        ? await onExportData()
        : {
            exportedAt: new Date().toISOString(),
            profile,
            exportVersion: '1.0',
          };
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = getExportFilename();
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccountAttempt = async () => {
    if (hasActiveProjects) {
      setDeleteError(
        'Your account cannot be closed while you have an active project. Please finish or cancel open work first.'
      );
      return;
    }
    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm.');
      return;
    }
    setIsClosingAccount(true);
    setDeleteError('');
    try {
      if (onCloseAccount) {
        await onCloseAccount('DELETE');
      }
      setShowDeleteModal(false);
      onNavigate('landing');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to close account.');
    } finally {
      setIsClosingAccount(false);
    }
  };

  return (
    <div data-screen-id="SET-01" className="max-w-5xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Account & privacy"
        title="Settings"
        subtitle="Update your account information, email notifications, and privacy preferences."
        screenId="SET-01"
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Tabs */}
        <nav className="md:col-span-3 flex md:flex-col gap-1 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveTab('account')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors text-left ${
              activeTab === 'account'
                ? 'bg-status-infotint text-brand font-semibold'
                : 'text-sectext hover:bg-secbg hover:text-bodytext'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>Account & password</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors text-left ${
              activeTab === 'notifications'
                ? 'bg-status-infotint text-brand font-semibold'
                : 'text-sectext hover:bg-secbg hover:text-bodytext'
            }`}
          >
            <Bell className="w-4 h-4 shrink-0" />
            <span>Notifications</span>
          </button>

          {currentRole === 'business' && (
            <button
              type="button"
              onClick={() => setActiveTab('ai-data')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors text-left ${
                activeTab === 'ai-data'
                  ? 'bg-ai-tint text-ai font-semibold'
                  : 'text-sectext hover:bg-secbg hover:text-bodytext'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0 text-ai" />
              <span>AI Advisor info</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors text-left ${
              activeTab === 'privacy'
                ? 'bg-status-errortint text-status-error font-semibold'
                : 'text-sectext hover:bg-secbg hover:text-bodytext'
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Data & account</span>
          </button>
        </nav>

        {/* Content */}
        <div className="md:col-span-9 bg-surface rounded-xl border border-line p-5 sm:p-6 shadow-subtle">
          {activeTab === 'account' && (
            <form data-screen-id="SET-02" onSubmit={handleSaveAccount} className="space-y-6">
              <div className="border-b border-line pb-3">
                <h2 className="text-base font-semibold text-bodytext">Account details</h2>
                <p className="text-xs text-sectext mt-0.5">
                  Update your name, email address, or password.
                </p>
              </div>

              {accountSavedMsg && (
                <div className="p-3 bg-status-successtint text-status-success text-xs font-medium rounded-lg border border-status-success/20 flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>{accountSavedMsg}</span>
                </div>
              )}

              {accountErrorMsg && (
                <div className="p-3 bg-status-errortint text-status-error text-xs font-medium rounded-lg border border-status-error/25 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{accountErrorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">Full name</label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg text-bodytext focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">
                    Account email (login identifier)
                  </label>
                  <input
                    type="email"
                    value={accountEmail}
                    readOnly
                    className="w-full h-10 px-3 bg-secbg/70 border border-line rounded-lg text-sectext cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">
                    Current password
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">
                    New password
                  </label>
                  <input
                    type="password"
                    placeholder="Leave blank to keep current"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-line flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingAccount}
                  className="px-5 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingAccount ? 'Saving...' : 'Save changes'}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'notifications' && (
            <form
              data-screen-id="SET-03"
              onSubmit={handleSaveNotifications}
              className="space-y-6"
            >
              <div className="border-b border-line pb-3">
                <h2 className="text-base font-semibold text-bodytext">Email alerts</h2>
                <p className="text-xs text-sectext mt-0.5">
                  Choose which updates you’d like to receive by email.
                </p>
              </div>

              {notifSavedMsg && (
                <div className="p-3 bg-status-successtint text-status-success text-xs font-medium rounded-lg border border-status-success/20 flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>{notifSavedMsg}</span>
                </div>
              )}

              {notifErrorMsg && (
                <div className="p-3 bg-status-errortint text-status-error text-xs font-medium rounded-lg border border-status-error/25 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{notifErrorMsg}</span>
                </div>
              )}

              <div className="space-y-3 text-sm">
                <div className="p-3.5 bg-page rounded-lg border border-line text-xs text-sectext">
                  Security and password emails are always sent so your account stays safe.
                </div>

                {[
                  {
                    checked: emailRecs,
                    set: setEmailRecs,
                    title: 'New AI Advisor suggestions',
                    desc: 'Email me when new recommendations are added to my workspace.',
                  },
                  {
                    checked: emailHiring,
                    set: setEmailHiring,
                    title: 'Hiring updates',
                    desc: 'Email me when a freelancer accepts or updates project terms.',
                  },
                  {
                    checked: emailMilestones,
                    set: setEmailMilestones,
                    title: 'Project files & reviews',
                    desc: 'Email me when deliverables are uploaded or approved.',
                  },
                  {
                    checked: emailMarketing,
                    set: setEmailMarketing,
                    title: 'Platform news & tips',
                    desc: 'Occasional helpful guides for business owners.',
                  },
                ].map((item) => (
                  <label
                    key={item.title}
                    className="flex items-start gap-3 p-3.5 bg-page rounded-lg border border-line cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.set(e.target.checked)}
                      className="rounded border-lineinput text-brand mt-0.5"
                    />
                    <div>
                      <strong className="text-xs font-semibold text-bodytext block">
                        {item.title}
                      </strong>
                      <span className="text-xs text-sectext">{item.desc}</span>
                    </div>
                  </label>
                ))}
              </div>

              <div className="pt-3 border-t border-line flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingNotifs}
                  className="px-5 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingNotifs ? 'Saving...' : 'Save preferences'}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'ai-data' && currentRole === 'business' && (
            <form data-screen-id="SET-04" onSubmit={handleSaveAIContext} className="space-y-6">
              <div className="border-b border-line pb-3 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-bodytext">
                    Business summary used by AI Advisor
                  </h2>
                  <p className="text-xs text-sectext mt-0.5">
                    Keep these details accurate so suggestions fit your business.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('advisor')}
                  className="text-xs text-brand font-semibold hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <span>Open Advisor</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              {aiDataSavedMsg && (
                <div className="p-3 bg-status-successtint text-status-success text-xs font-medium rounded-lg border border-status-success/20 flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>{aiDataSavedMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">
                    Business name
                  </label>
                  <input
                    type="text"
                    value={aiContextData.name}
                    onChange={(e) => setAiContextData({ ...aiContextData, name: e.target.value })}
                    className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">Stage</label>
                  <select
                    value={aiContextData.stage}
                    onChange={(e) =>
                      setAiContextData({ ...aiContextData, stage: e.target.value as any })
                    }
                    className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                  >
                    <option value="Idea">Idea</option>
                    <option value="Early Stage">Early Stage</option>
                    <option value="Growing">Growing</option>
                    <option value="Established">Established</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">
                    Industry
                  </label>
                  <input
                    type="text"
                    value={aiContextData.industry}
                    onChange={(e) =>
                      setAiContextData({ ...aiContextData, industry: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">
                    Monthly budget
                  </label>
                  <input
                    type="text"
                    value={aiContextData.monthlyBudget}
                    onChange={(e) =>
                      setAiContextData({ ...aiContextData, monthlyBudget: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-bodytext mb-1.5">
                    Main challenge
                  </label>
                  <input
                    type="text"
                    value={aiContextData.primaryChallenges[0] || ''}
                    onChange={(e) => {
                      const updated = [...aiContextData.primaryChallenges];
                      updated[0] = e.target.value;
                      setAiContextData({ ...aiContextData, primaryChallenges: updated });
                    }}
                    className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-line flex justify-end">
                <button
                  type="submit"
                  className="px-5 h-10 text-xs font-semibold text-white bg-ai hover:bg-indigo-700 rounded-lg inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save details</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'privacy' && (
            <div data-screen-id="SET-05" className="space-y-5">
              <div className="border-b border-line pb-3">
                <h2 className="text-base font-semibold text-bodytext">Your data & account</h2>
                <p className="text-xs text-sectext mt-0.5">
                  Download a copy of your workspace data or close your account.
                </p>
              </div>

              <div className="p-4 bg-page rounded-xl border border-line space-y-2.5 text-sm">
                <h3 className="font-semibold text-bodytext">Export workspace data</h3>
                <p className="text-xs text-sectext leading-relaxed">
                  Download a JSON copy of your business summary and preferences.
                </p>
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportData}
                  className="px-4 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line rounded-lg disabled:opacity-50"
                >
                  {isExporting ? 'Preparing export...' : 'Download JSON export'}
                </button>
              </div>

              <div className="p-4 bg-status-errortint/40 rounded-xl border border-status-error/25 space-y-2.5 text-sm">
                <h3 className="font-semibold text-status-error flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Close account</span>
                </h3>
                <p className="text-xs text-sectext leading-relaxed">
                  Accounts with open projects or pending deliverables cannot be closed until work is finished or cancelled.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError('');
                    setDeleteConfirmText('');
                    setShowDeleteModal(true);
                  }}
                  className="px-4 h-9 text-xs font-semibold text-white bg-status-error hover:bg-red-800 rounded-lg"
                >
                  Request account closure
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showDeleteModal && (
        <ModalShell
          title="Close your account"
          onClose={() => setShowDeleteModal(false)}
          maxWidth="md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isClosingAccount}
                onClick={handleDeleteAccountAttempt}
                className="px-4 py-2 text-xs font-semibold text-white bg-status-error hover:bg-red-800 rounded-lg disabled:opacity-50"
              >
                {isClosingAccount ? 'Closing...' : 'Confirm closure'}
              </button>
            </>
          }
        >
          <div className="space-y-3 text-sm">
            {deleteError ? (
              <div className="p-3 bg-status-errortint text-status-error text-xs rounded-lg border border-status-error/25 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{deleteError}</span>
              </div>
            ) : (
              <>
                <p className="text-xs text-sectext">
                  Type <strong>DELETE</strong> below to confirm closing your account.
                </p>
                <input
                  type="text"
                  placeholder="DELETE"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-status-error"
                />
              </>
            )}
          </div>
        </ModalShell>
      )}
    </div>
  );
};
