import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  ShieldAlert,
  ArrowRight,
  Edit3,
  Building2,
  History,
  HelpCircle,
  Compass,
  ShoppingBag,
  Info,
} from 'lucide-react';
import type {
  AdvisorGuidanceResponse,
  AIRecommendation,
  BusinessProfile,
} from '../types';
import { RecommendationCard } from '../components/RecommendationCard';
import { LockedFeaturePanel } from '../components/LockedFeaturePanel';
import { ModalShell } from '../components/ui';

const resolveMobileTab = (
  subView?: string,
  recId?: string
): 'advisor' | 'recommendations' | 'context' | 'history' => {
  if (
    subView === 'advisor-recommendations' ||
    subView === 'advisor-recommendation-detail' ||
    recId
  ) {
    return 'recommendations';
  }
  if (subView === 'advisor-context') return 'context';
  if (subView === 'advisor-history') return 'history';
  return 'advisor';
};

interface Props {
  profile: BusinessProfile;
  recommendations: AIRecommendation[];
  guidance?: AdvisorGuidanceResponse | null;
  activeSubView?: string;
  selectedRecommendationId?: string;
  onAcceptRecommendation: (rec: AIRecommendation) => void;
  onFindProfessionals: (serviceCategoryId?: string) => void;
  onNavigate: (view: string, extra?: any) => void;
  onSaveProfile?: (profile: BusinessProfile) => void;
  aiUsageCount?: number;
  aiUsageLimit?: number;
}

export const AdvisorView: React.FC<Props> = ({
  profile,
  recommendations,
  guidance,
  activeSubView,
  selectedRecommendationId,
  onAcceptRecommendation,
  onFindProfessionals,
  onNavigate,
  onSaveProfile,
  aiUsageCount = 0,
  aiUsageLimit = 10,
}) => {
  const providerConfigured = Boolean(guidance?.providerConfigured);
  const effectiveRecommendations = guidance?.recommendations?.length
    ? guidance.recommendations
    : recommendations;

  const [mobileTab, setMobileTab] = useState<
    'advisor' | 'recommendations' | 'context' | 'history'
  >(() => resolveMobileTab(activeSubView, selectedRecommendationId));

  const [prevSubViewKey, setPrevSubViewKey] = useState(
    `${activeSubView}_${selectedRecommendationId}`
  );
  const currentSubViewKey = `${activeSubView}_${selectedRecommendationId}`;
  if (prevSubViewKey !== currentSubViewKey) {
    setPrevSubViewKey(currentSubViewKey);
    setMobileTab(resolveMobileTab(activeSubView, selectedRecommendationId));
  }

  const [showHighStakesModal, setShowHighStakesModal] = useState(false);
  const [isEditingContext, setIsEditingContext] = useState(false);
  const [editChallenge, setEditChallenge] = useState(profile.primaryChallenges[0] || '');
  const [editBudget, setEditBudget] = useState(profile.monthlyBudget);

  const isAtFreeLimit = aiUsageCount >= aiUsageLimit;

  const handleSaveContextEdit = () => {
    if (onSaveProfile) {
      onSaveProfile({
        ...profile,
        monthlyBudget: editBudget,
        primaryChallenges: [editChallenge, ...profile.primaryChallenges.slice(1)],
      });
    }
    setIsEditingContext(false);
  };

  return (
    <div
      data-screen-id="AI-01"
      className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:h-[calc(100vh-4.5rem)] flex flex-col space-y-3"
    >
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-ai text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold text-bodytext leading-none">AI Advisor</h1>
              <span className="text-xs font-medium text-ai bg-ai-tint px-2.5 py-0.5 rounded-full tabular-nums">
                {aiUsageCount} of {aiUsageLimit} used
              </span>
            </div>
            <p className="text-xs text-sectext mt-1">
              Practical advice shaped around your business profile
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('growth-plan')}
            className="px-3 h-9 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg inline-flex items-center gap-1.5"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Growth Plan</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="px-3 h-9 text-xs font-semibold text-bodytext bg-surface hover:bg-secbg border border-line rounded-lg inline-flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-sectext" />
            <span>Find professionals</span>
          </button>
        </div>
      </div>

      {/* Provider configuration notice */}
      <div className="px-3.5 py-2.5 bg-page rounded-lg border border-line text-xs text-sectext flex items-start gap-2 shrink-0">
        <Info className="w-4 h-4 text-ai shrink-0 mt-0.5" />
        <span>
          {providerConfigured ? (
            <>Live AI provider connected ({guidance?.providerName}).</>
          ) : (
            <>
              <strong className="text-bodytext">External AI provider not configured:</strong>{' '}
              {guidance?.missingConfigurationNote ||
                'Add GEMINI_API_KEY or OPENAI_API_KEY in apps/api/.env to enable generative chat. Prioritized guidance below is rule-based from your saved Business profile.'}
            </>
          )}
        </span>
      </div>

      {/* Mobile Tabs */}
      <div className="lg:hidden grid grid-cols-3 bg-surface p-1 rounded-lg border border-line shrink-0 text-xs font-medium">
        <button
          type="button"
          onClick={() => setMobileTab('advisor')}
          className={`py-2 rounded-md transition-colors ${
            mobileTab === 'advisor' ? 'bg-ai-tint text-ai font-semibold' : 'text-sectext'
          }`}
        >
          Chat
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('recommendations')}
          className={`py-2 rounded-md transition-colors ${
            mobileTab === 'recommendations'
              ? 'bg-status-infotint text-brand font-semibold'
              : 'text-sectext'
          }`}
        >
          Suggestions ({recommendations.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('context')}
          className={`py-2 rounded-md transition-colors ${
            mobileTab === 'context' ? 'bg-secbg text-bodytext font-semibold' : 'text-sectext'
          }`}
        >
          Business info
        </button>
      </div>

      {/* 3-Region Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        {/* Left: Business Context */}
        <div
          className={`lg:col-span-3 bg-surface rounded-xl border border-line p-4 flex-col justify-between overflow-y-auto space-y-4 ${
            mobileTab === 'context' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-sectext flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-brand" />
                <span>Business info</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingContext(!isEditingContext)}
                className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
              >
                <Edit3 className="w-3 h-3" />
                <span>{isEditingContext ? 'Cancel' : 'Edit'}</span>
              </button>
            </div>

            {isEditingContext ? (
              <div className="space-y-3 text-xs bg-page p-3 rounded-lg border border-line">
                <div>
                  <label className="block font-semibold text-bodytext mb-1">
                    Main challenge
                  </label>
                  <input
                    type="text"
                    value={editChallenge}
                    onChange={(e) => setEditChallenge(e.target.value)}
                    className="w-full h-9 px-2.5 bg-surface border border-lineinput/60 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-bodytext mb-1">
                    Monthly budget
                  </label>
                  <input
                    type="text"
                    value={editBudget}
                    onChange={(e) => setEditBudget(e.target.value)}
                    className="w-full h-9 px-2.5 bg-surface border border-lineinput/60 rounded text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveContextEdit}
                  className="w-full h-9 bg-brand text-white rounded-lg font-semibold text-xs hover:bg-brand-hover"
                >
                  Save changes
                </button>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-sectext block">Business</span>
                  <strong className="text-bodytext font-semibold">{profile.name}</strong>
                </div>
                <div>
                  <span className="text-sectext block">Type</span>
                  <span className="text-bodytext font-medium">{profile.type || profile.industry}</span>
                </div>
                <div>
                  <span className="text-sectext block">Stage</span>
                  <span className="inline-block bg-page px-2 py-0.5 rounded font-medium text-bodytext mt-0.5 border border-line">
                    {profile.stage}
                  </span>
                </div>
                <div>
                  <span className="text-sectext block">Monthly budget</span>
                  <span className="text-bodytext font-medium tabular-nums">
                    {profile.monthlyBudget}
                  </span>
                </div>
                <div>
                  <span className="text-sectext block mb-1">Top challenge</span>
                  <p className="text-bodytext leading-relaxed bg-page p-2.5 rounded-lg border border-line">
                    {profile.primaryChallenges[0]}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-line space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-sectext font-medium flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" />
                <span>Guidance mode</span>
              </span>
              <span className="text-xs font-medium text-sectext">
                {providerConfigured ? guidance?.providerName : 'Deterministic'}
              </span>
            </div>
            <p className="text-xs text-sectext">
              Recommendations automatically update when you edit your business summary.
            </p>
          </div>
        </div>

        {/* Center: Profile-Grounded Guidance & Chat Status */}
        <div
          className={`lg:col-span-5 bg-surface rounded-xl border border-line flex-col min-h-[420px] lg:min-h-0 ${
            mobileTab === 'advisor' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            <div className="rounded-xl p-4 bg-ai-tint/50 border border-ai/20 space-y-3 text-sm leading-relaxed">
              <div className="flex items-center gap-1.5 text-xs text-ai font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Profile-Grounded Summary for {profile.name}</span>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-bodytext mb-0.5">Business context</h4>
                <p className="text-sectext">
                  Stage: <strong className="text-bodytext">{profile.stage}</strong> • Industry:{' '}
                  <strong className="text-bodytext">{profile.type || profile.industry}</strong> •
                  Monthly budget: <strong className="text-bodytext">{profile.monthlyBudget}</strong>
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-bodytext mb-0.5">Primary bottleneck</h4>
                <p className="text-bodytext">
                  {profile.primaryChallenges[0] ||
                    'Prioritize your top growth goal to generate matching recommendations.'}
                </p>
              </div>
              <div className="pt-2 border-t border-line/70 flex items-center justify-between text-xs">
                <span className="text-sectext">Need legal, tax, or compliance advice?</span>
                <button
                  type="button"
                  onClick={() => setShowHighStakesModal(true)}
                  className="font-semibold text-status-warning hover:underline inline-flex items-center gap-1"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>See specialist options</span>
                </button>
              </div>
            </div>

            {effectiveRecommendations[0] && (
              <RecommendationCard
                recommendation={effectiveRecommendations[0]}
                onAccept={onAcceptRecommendation}
                onFindProfessionals={onFindProfessionals}
                compact={true}
              />
            )}

            {!providerConfigured && (
              <div className="p-4 bg-page rounded-xl border border-dashed border-line text-xs text-sectext space-y-2">
                <strong className="text-bodytext block">
                  Freeform generative chat is disabled
                </strong>
                <p>
                  No live LLM API key is configured on the server (`GEMINI_API_KEY` or `OPENAI_API_KEY` not set). AIZDIGI does not simulate fake AI chat replies. Use the deterministic recommendations on the right to add real steps to your Growth Plan or browse verified freelancers.
                </p>
              </div>
            )}
          </div>

          {isAtFreeLimit ? (
            <div className="p-4 bg-page border-t border-line shrink-0">
              <LockedFeaturePanel
                compact={true}
                featureName={`Monthly allowance reached (${aiUsageCount}/${aiUsageLimit})`}
                requiredPlan="Growth Pro"
                onViewPlans={() => onNavigate('plans')}
              />
            </div>
          ) : (
            <div className="p-3 bg-surface border-t border-line flex items-center gap-2 shrink-0">
              <input
                type="text"
                disabled={!providerConfigured}
                placeholder={
                  providerConfigured
                    ? 'Ask a question about your business...'
                    : 'AI chat disabled — add GEMINI_API_KEY or OPENAI_API_KEY on server'
                }
                className="flex-1 min-w-0 h-10 px-3.5 text-sm bg-secbg/60 border border-line rounded-lg text-sectext cursor-not-allowed"
              />
              <button
                type="button"
                disabled={true}
                className="px-4 h-10 bg-brand text-white rounded-lg text-xs font-semibold opacity-40 cursor-not-allowed inline-flex items-center gap-1.5 shrink-0"
              >
                <span>Ask</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Recommendations Panel */}
        <div
          className={`lg:col-span-4 bg-surface rounded-xl border border-line p-4 flex-col min-h-0 space-y-4 overflow-y-auto ${
            mobileTab === 'recommendations' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-sectext flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-ai" />
                <span>Suggestions ({effectiveRecommendations.length})</span>
              </h2>
              <p className="text-xs text-sectext mt-0.5">Add items to your Growth Plan</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('growth-plan')}
              className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
            >
              <span>Growth Plan</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-4">
            {effectiveRecommendations.map((rec) => (
              <RecommendationCard
                key={rec.id}
                recommendation={rec}
                onAccept={onAcceptRecommendation}
                onFindProfessionals={onFindProfessionals}
                compact={true}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Human Support Modal */}
      {showHighStakesModal && (
        <ModalShell
          title="Talk to a qualified specialist"
          subtitle="For legal, tax, or compliance decisions"
          onClose={() => setShowHighStakesModal(false)}
          maxWidth="md"
        >
          <div className="space-y-3 text-sm">
            <button
              type="button"
              onClick={() => {
                setShowHighStakesModal(false);
                onNavigate('marketplace');
              }}
              className="w-full text-left p-4 bg-page rounded-xl border border-line hover:border-brand transition-colors"
            >
              <div className="flex items-center gap-2 font-semibold text-brand">
                <HelpCircle className="w-4 h-4" />
                <span>Browse Business Consultants</span>
              </div>
              <p className="text-xs text-sectext mt-1">
                Find verified professionals in the AIZDIGI marketplace.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowHighStakesModal(false);
                onNavigate('master-plan');
              }}
              className="w-full text-left p-4 bg-brand-dark text-white rounded-xl hover:bg-slate-900 transition-colors"
            >
              <div className="font-semibold text-amber-300">Ask about Master Plan</div>
              <p className="text-xs text-white/75 mt-1">
                Get coordinated support from a dedicated AIZDIGI Growth Expert.
              </p>
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
};
