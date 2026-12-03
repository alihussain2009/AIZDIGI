import React from 'react';
import { AlertTriangle, ShieldAlert, WifiOff, ArrowRight } from 'lucide-react';
import type { UserRole } from '../types';

interface Props {
  type: '404' | '403' | '503';
  currentRole: UserRole;
  onNavigateHome: () => void;
  onRetry?: () => void;
}

export const SystemStatusView: React.FC<Props> = ({
  type,
  currentRole,
  onNavigateHome,
  onRetry,
}) => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="bg-surface rounded-xl border border-line shadow-subtle max-w-md w-full p-8 text-center space-y-5">
        {type === '404' && (
          <>
            <div className="w-12 h-12 rounded-xl bg-status-infotint text-brand flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-bodytext">Page not found</h1>
            <p className="text-sm text-sectext leading-relaxed">
              The project, profile, or page you requested is not available.
            </p>
          </>
        )}

        {type === '403' && (
          <>
            <div className="w-12 h-12 rounded-xl bg-status-errortint text-status-error flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-bodytext">Access unavailable</h1>
            <p className="text-sm text-sectext leading-relaxed">
              Your current account ({currentRole}) does not have permission to open this view.
            </p>
          </>
        )}

        {type === '503' && (
          <>
            <div className="w-12 h-12 rounded-xl bg-status-warningtint text-status-warning flex items-center justify-center mx-auto">
              <WifiOff className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-bodytext">Temporarily unavailable</h1>
            <p className="text-sm text-sectext leading-relaxed">
              We’re having trouble reaching this service right now. Please try again in a moment.
            </p>
          </>
        )}

        <div className="pt-2 flex items-center justify-center gap-3">
          {type === '503' && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-4 h-10 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg"
            >
              Try again
            </button>
          )}

          <button
            type="button"
            onClick={onNavigateHome}
            className="px-5 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
          >
            <span>Back to workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
