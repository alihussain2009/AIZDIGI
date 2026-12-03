import React from 'react';
import { ShieldAlert, ArrowLeft, LogIn } from 'lucide-react';
import type { UserAccount } from '../types';

interface Props {
  currentAccount: UserAccount;
  attemptedRole?: string;
  onNavigateHome: () => void;
  onOpenAuthModal?: () => void;
}

export const AccessDeniedView: React.FC<Props> = ({
  currentAccount,
  attemptedRole = 'protected',
  onNavigateHome,
  onOpenAuthModal,
}) => {
  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'business':
        return 'Business Owner';
      case 'freelancer':
        return 'Freelancer';
      case 'admin':
        return 'Platform Operations Admin';
      case 'expert':
        return 'Growth Expert';
      default:
        return role;
    }
  };

  return (
    <div data-screen-id="SYS-02" className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="bg-surface rounded-xl border border-line p-8 max-w-md w-full text-center space-y-5 shadow-subtle">
        <div className="w-12 h-12 rounded-xl bg-status-errortint text-status-error flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <span className="inline-block px-2.5 py-0.5 text-xs font-medium text-status-error bg-status-errortint rounded-full border border-status-error/20">
            Access restricted
          </span>
          <h1 className="text-2xl font-bold text-bodytext">You don’t have access to this page</h1>
          <p className="text-sm text-sectext leading-relaxed">
            This area is only available to <strong>{getRoleDisplayName(attemptedRole)}</strong> accounts.
          </p>
        </div>

        <div className="p-4 bg-page rounded-xl border border-line text-xs text-left space-y-2">
          <div className="flex justify-between items-center gap-2">
            <span className="text-sectext">Signed in as</span>
            <strong className="text-bodytext">{currentAccount.name}</strong>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-sectext">Current role</span>
            <span className="font-semibold text-brand">{currentAccount.title}</span>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full sm:w-auto px-5 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center justify-center gap-2"
            id="return-to-workspace-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to my workspace</span>
          </button>

          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="w-full sm:w-auto px-5 h-10 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg inline-flex items-center justify-center gap-2"
              id="switch-account-btn"
            >
              <LogIn className="w-4 h-4 text-sectext" />
              <span>Sign in with another account</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
