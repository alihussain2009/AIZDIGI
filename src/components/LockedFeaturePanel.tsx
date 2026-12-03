import React from 'react';
import { Lock, ArrowRight } from 'lucide-react';

interface Props {
  featureName: string;
  requiredPlan?: string;
  description?: string;
  onViewPlans: () => void;
  compact?: boolean;
}

export const LockedFeaturePanel: React.FC<Props> = ({
  featureName,
  requiredPlan = 'Growth Pro',
  description = 'This feature is available on the paid Growth Pro plan. You can compare plans or keep using your free allowance.',
  onViewPlans,
  compact = false,
}) => {
  if (compact) {
    return (
      <div className="p-3.5 bg-page rounded-xl border border-line flex items-center justify-between text-xs gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-lg bg-status-infotint text-brand shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-semibold text-bodytext block truncate">{featureName}</span>
            <span className="text-xs text-sectext">Included in {requiredPlan}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onViewPlans}
          className="px-3.5 py-2 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg transition-colors flex items-center gap-1 shrink-0"
        >
          <span>See plans</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-line p-8 text-center max-w-md mx-auto space-y-4 my-6 shadow-subtle">
      <div className="w-11 h-11 rounded-xl bg-status-infotint text-brand flex items-center justify-center mx-auto">
        <Lock className="w-5 h-5" />
      </div>
      <div className="space-y-1.5">
        <span className="inline-block text-xs font-medium text-brand bg-status-infotint px-2.5 py-0.5 rounded-full">
          Included in {requiredPlan}
        </span>
        <h3 className="text-lg font-semibold text-bodytext">{featureName}</h3>
        <p className="text-sm text-sectext leading-relaxed">
          {description}
        </p>
      </div>

      <div className="pt-1 flex items-center justify-center">
        <button
          type="button"
          onClick={onViewPlans}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg shadow-subtle flex items-center gap-2 transition-colors"
        >
          <span>View plans</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
