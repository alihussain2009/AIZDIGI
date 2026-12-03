import React, { useState } from 'react';
import { Building2, Edit3, Sparkles, ArrowRight, Check } from 'lucide-react';
import type { AIRecommendation, BusinessProfile } from '../../types';
import { ModalShell } from '../ui';
import { RecommendationCard } from '../RecommendationCard';

interface ContextModalProps {
  profile: BusinessProfile;
  onClose: () => void;
  onSaveProfile?: (profile: BusinessProfile) => void;
  onOpenOnboarding: () => void;
}

export const AdvisorContextModal: React.FC<ContextModalProps> = ({
  profile,
  onClose,
  onSaveProfile,
  onOpenOnboarding,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [challenge, setChallenge] = useState(profile.primaryChallenges[0] || '');
  const [budget, setBudget] = useState(profile.monthlyBudget || '');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSaveProfile) {
      onSaveProfile({
        ...profile,
        monthlyBudget: budget.trim(),
        primaryChallenges: challenge.trim()
          ? [challenge.trim(), ...profile.primaryChallenges.slice(1)]
          : profile.primaryChallenges,
      });
    }
    setIsEditing(false);
    setSavedNotice(true);
  };

  return (
    <ModalShell
      title="Business Profile Context"
      subtitle="AIZDIGI AI Advisor reads your saved profile details to tailor plans, budgets, and priorities"
      onClose={onClose}
      maxWidth="lg"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenOnboarding();
            }}
            className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
          >
            <span>Edit full onboarding profile</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-9 text-xs font-semibold text-white bg-brand-dark hover:bg-slate-900 rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-status-infotint text-brand flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="font-semibold text-sm text-bodytext block truncate">
                {profile.name || 'Workspace Business Profile'}
              </span>
              <span className="text-[11px] text-sectext tabular-nums">
                Profile completeness: {profile.completeness}%
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-status-successtint text-status-success font-semibold">
                <Check className="w-3 h-3" />
                <span>Updated</span>
              </span>
            )}
            {onSaveProfile && (
              <button
                type="button"
                onClick={() => {
                  setSavedNotice(false);
                  setIsEditing((prev) => !prev);
                }}
                className="h-8 px-2.5 rounded-lg border border-line bg-surface hover:bg-secbg font-semibold text-brand inline-flex items-center gap-1 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditing ? 'Cancel' : 'Quick edit'}</span>
              </button>
            )}
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-3 bg-page p-4 rounded-xl border border-line">
            <div>
              <label className="block font-semibold text-bodytext mb-1">
                Primary challenge / focus
              </label>
              <input
                type="text"
                value={challenge}
                onChange={(e) => setChallenge(e.target.value)}
                placeholder="e.g., Increase online checkout conversion"
                className="w-full h-9 px-3 bg-surface border border-line rounded-lg text-xs text-bodytext"
              />
            </div>
            <div>
              <label className="block font-semibold text-bodytext mb-1">
                Monthly working budget
              </label>
              <input
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g., 25000"
                className="w-full h-9 px-3 bg-surface border border-line rounded-lg text-xs text-bodytext"
              />
            </div>
            <button
              type="submit"
              className="px-4 h-9 bg-brand hover:bg-brand-hover text-white font-semibold rounded-lg transition-colors"
            >
              Save context updates
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-page rounded-xl border border-line">
              <span className="text-sectext block">Industry &amp; Type</span>
              <strong className="text-bodytext font-semibold mt-0.5 block">
                {[profile.type, profile.industry].filter(Boolean).join(' • ') || 'Not specified'}
              </strong>
            </div>
            <div className="p-3 bg-page rounded-xl border border-line">
              <span className="text-sectext block">Stage &amp; Location</span>
              <strong className="text-bodytext font-semibold mt-0.5 block">
                {profile.stage}
                {profile.location ? ` • ${profile.location}` : ''}
              </strong>
            </div>
            <div className="p-3 bg-page rounded-xl border border-line">
              <span className="text-sectext block">Monthly Budget</span>
              <strong className="text-bodytext font-semibold mt-0.5 block tabular-nums">
                {profile.monthlyBudget || 'Not specified'}
              </strong>
            </div>
            <div className="p-3 bg-page rounded-xl border border-line">
              <span className="text-sectext block">Target Audience</span>
              <strong className="text-bodytext font-semibold mt-0.5 block">
                {profile.targetAudience || 'Not specified'}
              </strong>
            </div>
            <div className="sm:col-span-2 p-3 bg-page rounded-xl border border-line">
              <span className="text-sectext block">Primary Challenge</span>
              <strong className="text-bodytext font-semibold mt-0.5 block">
                {profile.primaryChallenges[0] || 'Not specified yet'}
              </strong>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};

interface SuggestionsModalProps {
  recommendations: AIRecommendation[];
  onAcceptRecommendation: (rec: AIRecommendation) => void;
  onFindProfessionals: (serviceCategoryId?: string) => void;
  onClose: () => void;
  onNavigateGrowthPlan: () => void;
}

export const AdvisorSuggestionsModal: React.FC<SuggestionsModalProps> = ({
  recommendations,
  onAcceptRecommendation,
  onFindProfessionals,
  onClose,
  onNavigateGrowthPlan,
}) => {
  return (
    <ModalShell
      title="Profile-Derived Recommendations"
      subtitle="Actionable next steps synthesized from your saved business profile"
      onClose={onClose}
      maxWidth="2xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateGrowthPlan();
            }}
            className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
          >
            <span>Open Growth Plan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-9 text-xs font-semibold text-white bg-brand-dark hover:bg-slate-900 rounded-lg transition-colors"
          >
            Back to Chat
          </button>
        </div>
      }
    >
      {recommendations.length === 0 ? (
        <div className="py-10 text-center text-xs text-sectext space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-ai-tint text-ai flex items-center justify-center mx-auto">
            <Sparkles className="w-5 h-5" />
          </div>
          <p className="font-medium text-bodytext">No recommendations generated yet</p>
          <p className="max-w-sm mx-auto">
            Complete your business onboarding profile to generate tailored Growth Plan suggestions.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {recommendations.map((rec) => (
            <RecommendationCard
              key={rec.id}
              recommendation={rec}
              onAccept={onAcceptRecommendation}
              onFindProfessionals={(catId) => {
                onClose();
                onFindProfessionals(catId);
              }}
              compact={true}
            />
          ))}
        </div>
      )}
    </ModalShell>
  );
};
