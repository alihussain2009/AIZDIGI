import React from 'react';
import { Compass, ArrowLeft } from 'lucide-react';

interface Props {
  onNavigateHome: () => void;
}

export const NotFoundView: React.FC<Props> = ({ onNavigateHome }) => {
  return (
    <div data-screen-id="SYS-01" className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="bg-surface rounded-xl border border-line p-8 max-w-md w-full text-center space-y-5 shadow-subtle">
        <div className="w-12 h-12 rounded-xl bg-status-infotint text-brand flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <span className="inline-block px-2.5 py-0.5 text-xs font-medium text-sectext bg-page rounded-full border border-line">
            Page not found
          </span>
          <h1 className="text-2xl font-bold text-bodytext">We couldn’t find that page</h1>
          <p className="text-sm text-sectext leading-relaxed">
            The link you followed may be broken or the page may have moved.
          </p>
        </div>

        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={onNavigateHome}
            className="px-5 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-2 transition-colors"
            id="not-found-return-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to workspace</span>
          </button>
        </div>
      </div>
    </div>
  );
};
