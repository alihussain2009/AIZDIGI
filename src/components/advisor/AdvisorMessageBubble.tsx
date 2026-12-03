import React, { useState } from 'react';
import {
  Sparkles,
  Check,
  ArrowRight,
  Compass,
  ShoppingBag,
  HelpCircle,
  AlertCircle,
  Building2,
  Calculator,
  Info,
  ClipboardCheck,
} from 'lucide-react';
import type { AdvisorActionItem, AdvisorMessage } from '../../advisor/types';

interface Props {
  message: AdvisorMessage;
  isLatestAssistant?: boolean;
  onSelectFollowUp: (question: string) => void;
  onSaveToGrowthPlan: (action: AdvisorActionItem) => Promise<void>;
  onFindProfessionals: (serviceCategoryId?: string) => void;
  onNavigate: (view: string) => void;
}

function renderInlineEmphasis(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-bodytext">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const AdvisorMessageBubble: React.FC<Props> = ({
  message,
  isLatestAssistant = false,
  onSelectFollowUp,
  onSaveToGrowthPlan,
  onFindProfessionals,
  onNavigate,
}) => {
  const [savedActionIds, setSavedActionIds] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] sm:max-w-[74%] rounded-2xl rounded-br-sm bg-brand-dark text-white px-4 py-2.5 text-sm leading-relaxed shadow-subtle whitespace-pre-wrap break-words">
          {message.content}
        </div>
      </div>
    );
  }

  const handleActionClick = async (action: AdvisorActionItem) => {
    if (savingId === action.id) return;
    setActionError('');

    if (action.kind === 'growth-plan') {
      if (savedActionIds[action.id]) {
        onNavigate('growth-plan');
        return;
      }
      setSavingId(action.id);
      try {
        await onSaveToGrowthPlan(action);
        setSavedActionIds((prev) => ({ ...prev, [action.id]: true }));
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Unable to save step to Growth Plan.');
      } finally {
        setSavingId(null);
      }
      return;
    }

    if (action.kind === 'marketplace') {
      onFindProfessionals(action.serviceCategoryId || action.serviceCategoryName);
      return;
    }

    if (action.kind === 'plans') {
      onNavigate('plans');
      return;
    }

    if (action.kind === 'support') {
      onNavigate('support');
    }
  };

  return (
    <div className="flex items-start gap-3 sm:gap-3.5">
      {/* Subtle Assistant Identity Avatar */}
      <div
        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-subtle ${
          message.isError
            ? 'bg-status-errortint border border-status-error/25 text-status-error'
            : message.isUnsupported
              ? 'bg-status-warningtint border border-status-warning/25 text-status-warning'
              : 'bg-brand-dark text-white border border-brand-dark'
        }`}
      >
        {message.isError ? (
          <AlertCircle className="w-4 h-4" />
        ) : (
          <Sparkles className="w-4 h-4 text-indigo-200" />
        )}
      </div>

      <div className="flex-1 min-w-0 space-y-3.5">
        {/* Identity Caption & Lead Response */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sectext">
              AIZDIGI AI Advisor
            </span>
          </div>
          <div
            className={`text-sm sm:text-[15px] leading-relaxed break-words ${
              message.isError ? 'text-status-error font-medium' : 'text-bodytext'
            }`}
          >
            {renderInlineEmphasis(message.content)}
          </div>
        </div>

        {/* Structured Content Blocks */}
        {message.sections && message.sections.length > 0 && (
          <div className="space-y-3">
            {message.sections.map((section, idx) => {
              const isProfile = section.kind === 'profile';
              const isEstimate = section.kind === 'estimate';
              const isCalc = section.kind === 'calculation';

              return (
                <div
                  key={`${section.title}_${idx}`}
                  className={`rounded-xl border p-4 sm:p-4.5 space-y-3 ${
                    isProfile
                      ? 'bg-page/90 border-line'
                      : isEstimate
                        ? 'bg-surface border-line shadow-subtle'
                        : isCalc
                          ? 'bg-surface border-brand/25 shadow-subtle'
                          : 'bg-surface border-line shadow-subtle'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap border-b border-line/70 pb-2.5">
                    <h4 className="text-xs font-semibold text-bodytext flex items-center gap-1.5">
                      {isProfile ? (
                        <Building2 className="w-3.5 h-3.5 text-brand shrink-0" />
                      ) : isCalc ? (
                        <Calculator className="w-3.5 h-3.5 text-brand shrink-0" />
                      ) : (
                        <ClipboardCheck className="w-3.5 h-3.5 text-ai shrink-0" />
                      )}
                      <span>{section.title}</span>
                    </h4>
                    {isProfile && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-status-infotint text-brand">
                        Saved Profile
                      </span>
                    )}
                    {isEstimate && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-status-warningtint text-status-warning">
                        Estimate / Assumption
                      </span>
                    )}
                    {isCalc && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-ai-tint text-ai">
                        Calculated Result
                      </span>
                    )}
                  </div>

                  {section.body && (
                    <p className="text-xs text-sectext leading-relaxed">
                      {renderInlineEmphasis(section.body)}
                    </p>
                  )}

                  {section.metrics && section.metrics.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {section.metrics.map((metric) => (
                        <div
                          key={metric.label}
                          className="p-3 rounded-lg bg-page border border-line/80"
                        >
                          <span className="text-[11px] font-medium text-sectext block">
                            {metric.label}
                          </span>
                          <strong
                            className={`text-base font-bold tabular-nums mt-0.5 block tracking-tight ${
                              metric.highlight === 'positive'
                                ? 'text-status-success'
                                : metric.highlight === 'negative'
                                  ? 'text-status-error'
                                  : 'text-bodytext'
                            }`}
                          >
                            {metric.value}
                          </strong>
                          {metric.note && (
                            <span className="text-[10px] text-sectext block mt-0.5">
                              {metric.note}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {section.items && section.items.length > 0 && (
                    <ul className="space-y-2 text-xs text-sectext">
                      {section.items.map((item, itemIdx) => (
                        <li key={itemIdx} className="flex items-start gap-2.5 leading-relaxed">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand/60 mt-1.5 shrink-0" />
                          <span className="min-w-0 break-words">{renderInlineEmphasis(item)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Assumptions / Transparency Footnote */}
        {message.assumptionsNote && (
          <div className="text-[11px] text-sectext flex items-start gap-2 bg-page/90 px-3.5 py-2.5 rounded-xl border border-line">
            <Info className="w-3.5 h-3.5 text-sectext shrink-0 mt-0.5" />
            <span className="leading-relaxed">{message.assumptionsNote}</span>
          </div>
        )}

        {/* Interactive Actions (Growth Plan / Marketplace / Support) */}
        {message.actions && message.actions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {message.actions.map((action) => {
              const isSaved = Boolean(savedActionIds[action.id]);
              const isBusy = savingId === action.id;
              return (
                <button
                  key={action.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleActionClick(action)}
                  className={`min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all border ${
                    action.kind === 'growth-plan'
                      ? isSaved
                        ? 'bg-status-successtint border-status-success/30 text-status-success'
                        : 'bg-status-infotint border-brand/25 text-brand hover:bg-brand hover:text-white'
                      : 'bg-surface border-line text-bodytext hover:border-brand/40 hover:bg-page'
                  }`}
                >
                  {action.kind === 'growth-plan' ? (
                    isSaved ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Compass className="w-3.5 h-3.5 shrink-0" />
                    )
                  ) : action.kind === 'marketplace' ? (
                    <ShoppingBag className="w-3.5 h-3.5 text-brand shrink-0" />
                  ) : (
                    <HelpCircle className="w-3.5 h-3.5 text-sectext shrink-0" />
                  )}
                  <span>
                    {isBusy
                      ? 'Saving...'
                      : action.kind === 'growth-plan' && isSaved
                        ? 'Saved to Growth Plan — Open'
                        : action.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {actionError && (
          <p className="text-xs text-status-error">{actionError}</p>
        )}

        {/* Suggested Follow-ups */}
        {isLatestAssistant && message.followUps && message.followUps.length > 0 && (
          <div className="pt-2 border-t border-line/70 space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sectext block">
              Continue exploring
            </span>
            <div className="flex flex-wrap gap-2">
              {message.followUps.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSelectFollowUp(q)}
                  className="min-h-[34px] px-3 py-1.5 rounded-full bg-surface hover:bg-ai-tint/70 border border-line hover:border-ai/40 text-xs font-medium text-bodytext hover:text-ai inline-flex items-center gap-1.5 transition-colors shadow-subtle"
                >
                  <span>{q}</span>
                  <ArrowRight className="w-3 h-3 opacity-60 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
