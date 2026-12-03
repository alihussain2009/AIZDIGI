import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  Clock,
  EyeOff,
  Tag,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import type { AIRecommendation } from '../types';

interface Props {
  recommendation: AIRecommendation;
  onAccept: (rec: AIRecommendation) => void;
  onFindProfessionals?: (serviceCategoryId?: string) => void;
  onDismiss?: (id: string) => void;
  onSnooze?: (id: string) => void;
  compact?: boolean;
}

export const RecommendationCard: React.FC<Props> = ({
  recommendation,
  onAccept,
  onFindProfessionals,
  onDismiss,
  onSnooze,
  compact = false,
}) => {
  const [isAccepted, setIsAccepted] = useState(recommendation.status === 'Accepted');
  const [showReasoning, setShowReasoning] = useState(false);

  const handleAccept = () => {
    setIsAccepted(true);
    onAccept(recommendation);
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-status-errortint text-status-error border-status-error/20';
      case 'Medium':
        return 'bg-status-warningtint text-status-warning border-status-warning/20';
      default:
        return 'bg-secbg text-sectext border-line';
    }
  };

  const hasReasoningDetails =
    (recommendation.factsUsed && recommendation.factsUsed.length > 0) ||
    (recommendation.risks && recommendation.risks.length > 0);

  return (
    <div
      className={`rounded-xl border border-line bg-surface transition-all shadow-subtle hover:border-brand/40 ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      }`}
    >
      {/* Top context strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-line">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-ai-tint text-ai border border-ai/20">
            <Sparkles className="w-3 h-3" />
            <span>AI suggestion</span>
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${getPriorityBadge(
              recommendation.priority
            )}`}
          >
            {recommendation.priority} priority
          </span>
        </div>

        {recommendation.serviceCategoryName && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-brand bg-status-infotint px-2.5 py-0.5 rounded-md">
            <Tag className="w-3 h-3" />
            <span>{recommendation.serviceCategoryName}</span>
          </span>
        )}
      </div>

      {/* Main structured blocks */}
      <div className="space-y-3">
        <div>
          <span className="text-xs font-medium text-sectext block mb-0.5">What to focus on</span>
          <h3 className="text-base sm:text-lg font-semibold text-bodytext leading-snug">
            {recommendation.title}
          </h3>
        </div>

        <div>
          <span className="text-xs font-medium text-sectext block mb-0.5">Why it matters</span>
          <p className="text-sm text-sectext leading-relaxed">{recommendation.reason}</p>
        </div>

        {recommendation.nextStep && (
          <div className="p-3 bg-page rounded-lg border border-line flex items-start gap-2 text-sm">
            <ArrowRight className="w-4 h-4 text-brand shrink-0 mt-0.5" />
            <div>
              <span className="font-medium text-bodytext">Next step: </span>
              <span className="text-sectext">{recommendation.nextStep}</span>
            </div>
          </div>
        )}
      </div>

      {/* Progressive disclosure for facts & considerations */}
      {hasReasoningDetails && (
        <div className="mt-3.5">
          <button
            type="button"
            onClick={() => setShowReasoning(!showReasoning)}
            className="text-xs font-medium text-sectext hover:text-bodytext flex items-center gap-1 py-1 transition-colors"
          >
            <span>{showReasoning ? 'Hide details' : 'See why this was suggested'}</span>
            {showReasoning ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showReasoning && (
            <div className="mt-2 p-3.5 bg-page rounded-lg border border-line space-y-3 text-xs">
              {recommendation.factsUsed && recommendation.factsUsed.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-medium text-bodytext flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-brand" />
                    Based on your business profile
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {recommendation.factsUsed.map((fact, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center text-xs bg-surface text-sectext px-2.5 py-0.5 rounded border border-line"
                      >
                        {fact}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {recommendation.risks && recommendation.risks.length > 0 && (
                <div className="p-2.5 bg-status-warningtint/70 rounded-lg border border-status-warning/20 text-xs text-bodytext flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-status-warning shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong className="font-semibold text-status-warning block mb-0.5">
                      Keep in mind
                    </strong>
                    {recommendation.risks.join(' • ')}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Actions footer */}
      <div className="mt-4 pt-3.5 border-t border-line flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {onSnooze && (
            <button
              type="button"
              onClick={() => onSnooze(recommendation.id)}
              className="px-2.5 py-1.5 text-xs font-medium text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors flex items-center gap-1"
              title="Remind me later"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Later</span>
            </button>
          )}

          {onDismiss && (
            <button
              type="button"
              onClick={() => onDismiss(recommendation.id)}
              className="px-2.5 py-1.5 text-xs font-medium text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors flex items-center gap-1"
              title="Dismiss suggestion"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Dismiss</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recommendation.serviceCategoryId && onFindProfessionals && (
            <button
              type="button"
              onClick={() => onFindProfessionals(recommendation.serviceCategoryId)}
              className="px-3.5 py-2 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line rounded-lg transition-colors"
            >
              Find a professional
            </button>
          )}

          <button
            type="button"
            onClick={handleAccept}
            disabled={isAccepted}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              isAccepted
                ? 'bg-status-successtint text-status-success border border-status-success/20 cursor-default'
                : 'bg-brand hover:bg-brand-hover active:bg-brand-active text-white shadow-subtle'
            }`}
          >
            {isAccepted ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>In your Growth Plan</span>
              </>
            ) : (
              <>
                <span>Add to Growth Plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
