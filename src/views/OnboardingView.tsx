import React, { useState } from 'react';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Building2,
  Target,
  Wallet,
  Globe,
  Users,
  AlertCircle,
  Save,
  Sparkles,
  Edit2,
} from 'lucide-react';
import type { BusinessProfile } from '../types';

interface Props {
  profile: BusinessProfile;
  onSaveProfile: (updated: BusinessProfile) => void;
  onPersistStep?: (
    updated: BusinessProfile,
    nextStep: number,
    completed: boolean
  ) => Promise<BusinessProfile>;
  onComplete: () => void;
  initialStep?: number;
  initialCompleted?: boolean;
}

export const OnboardingView: React.FC<Props> = ({
  profile,
  onSaveProfile,
  onPersistStep,
  onComplete,
  initialStep = 1,
  initialCompleted = false,
}) => {
  const [currentStep, setCurrentStep] = useState(initialStep);
  const [formData, setFormData] = useState<BusinessProfile>(profile);
  const [savedMessage, setSavedMessage] = useState('');
  const [customGoal, setCustomGoal] = useState('');
  const [customChallenge, setCustomChallenge] = useState('');
  const [stepError, setStepError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isCompletedState, setIsCompletedState] = useState(initialCompleted);

  const [prevProfileId, setPrevProfileId] = useState(profile.id);
  if (prevProfileId !== profile.id) {
    setPrevProfileId(profile.id);
    setFormData(profile);
  }

  const [prevStepProp, setPrevStepProp] = useState(initialStep);
  if (prevStepProp !== initialStep) {
    setPrevStepProp(initialStep);
    setCurrentStep(initialStep);
  }

  const [prevCompletedProp, setPrevCompletedProp] = useState(initialCompleted);
  if (prevCompletedProp !== initialCompleted) {
    setPrevCompletedProp(initialCompleted);
    setIsCompletedState(initialCompleted);
  }

  const updateField = (field: keyof BusinessProfile, value: any) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);
    onSaveProfile(updated);
    setStepError('');
  };

  const validateStep = (step: number): boolean => {
    setStepError('');
    if (step === 1) {
      if (!formData.name.trim()) {
        setStepError('Please enter your business name.');
        return false;
      }
      if (!formData.industry || !formData.stage) {
        setStepError('Please select your industry and stage.');
        return false;
      }
    }
    if (step === 2 && formData.goals.length === 0) {
      setStepError('Please choose at least one goal.');
      return false;
    }
    if (step === 3 && !formData.monthlyBudget) {
      setStepError('Please select a monthly budget range.');
      return false;
    }
    if (step === 6 && formData.primaryChallenges.length === 0) {
      setStepError('Please choose at least one challenge.');
      return false;
    }
    return true;
  };

  const handleNext = async () => {
    if (!validateStep(currentStep) || isSaving) return;
    const isFinalStep = currentStep >= 7;
    const nextStep = isFinalStep ? 7 : currentStep + 1;

    if (onPersistStep) {
      setIsSaving(true);
      setStepError('');
      try {
        const persisted = await onPersistStep(formData, nextStep, isFinalStep);
        setFormData(persisted);
        onSaveProfile(persisted);
        if (isFinalStep) {
          setIsCompletedState(true);
        } else {
          setCurrentStep(nextStep);
          setSavedMessage('Saved to workspace');
          setTimeout(() => setSavedMessage(''), 2200);
        }
      } catch (err) {
        setStepError(
          err instanceof Error
            ? err.message
            : 'Unable to save your onboarding details. Please check your connection and retry.'
        );
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (!isFinalStep) {
      setCurrentStep(nextStep);
      setSavedMessage('Saved');
      setTimeout(() => setSavedMessage(''), 2000);
    } else {
      setIsCompletedState(true);
    }
  };

  const addCustomGoal = () => {
    if (!customGoal.trim()) return;
    if (!formData.goals.includes(customGoal.trim())) {
      updateField('goals', [...formData.goals, customGoal.trim()]);
    }
    setCustomGoal('');
  };

  const addCustomChallenge = () => {
    if (!customChallenge.trim()) return;
    if (!formData.primaryChallenges.includes(customChallenge.trim())) {
      updateField('primaryChallenges', [...formData.primaryChallenges, customChallenge.trim()]);
    }
    setCustomChallenge('');
  };

  const steps = [
    { num: 1, title: 'Business', icon: Building2 },
    { num: 2, title: 'Goals', icon: Target },
    { num: 3, title: 'Budget', icon: Wallet },
    { num: 4, title: 'Online', icon: Globe },
    { num: 5, title: 'Team', icon: Users },
    { num: 6, title: 'Challenges', icon: AlertCircle },
    { num: 7, title: 'Review', icon: Check },
  ];

  // BUS-02: Setup Complete
  if (isCompletedState) {
    return (
      <div data-screen-id="BUS-02" className="max-w-xl mx-auto py-16 px-4 text-center space-y-6">
        <div className="w-14 h-14 rounded-xl bg-ai-tint text-ai flex items-center justify-center mx-auto border border-ai/20">
          <Sparkles className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <span className="inline-block text-xs font-medium text-ai bg-ai-tint px-3 py-1 rounded-full">
            Profile ready
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-bodytext">
            We’ve saved your details for {formData.name}
          </h1>
          <p className="text-sm text-sectext leading-relaxed max-w-md mx-auto">
            Your AI Advisor uses this summary to give tailored recommendations and match you with the right services.
          </p>
        </div>

        <div className="p-5 bg-surface rounded-xl border border-line text-left text-sm space-y-2.5 max-w-md mx-auto shadow-subtle">
          <div className="flex justify-between gap-4">
            <span className="text-sectext">Stage</span>
            <strong className="text-bodytext font-semibold">{formData.stage}</strong>
          </div>
          <div className="flex justify-between gap-4 border-t border-line pt-2.5">
            <span className="text-sectext">Monthly budget</span>
            <strong className="text-bodytext font-semibold tabular-nums">{formData.monthlyBudget}</strong>
          </div>
          <div className="flex justify-between gap-4 border-t border-line pt-2.5">
            <span className="text-sectext">Top challenge</span>
            <strong className="text-bodytext font-semibold text-right truncate max-w-[220px]">
              {formData.primaryChallenges[0]}
            </strong>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onComplete}
            className="px-6 py-3 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-lg shadow-subtle transition-colors inline-flex items-center gap-2"
          >
            <span>Go to my dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-screen-id="BUS-01" className="max-w-4xl mx-auto py-6 sm:py-8 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-brand">Step {currentStep} of {steps.length}</p>
          <h1 className="text-2xl sm:text-[1.75rem] font-semibold text-bodytext tracking-tight">
            Tell us about your business
          </h1>
          <p className="text-sm text-sectext">
            This takes a few minutes and helps the AI Advisor give relevant, practical suggestions.
          </p>
        </div>

        {savedMessage && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-status-success bg-status-successtint px-3 py-1.5 rounded-lg border border-status-success/20 shrink-0">
            <Save className="w-3.5 h-3.5" />
            <span>{savedMessage}</span>
          </span>
        )}
      </div>

      {/* Responsive Progress Stepper */}
      <div className="space-y-2">
        <div className="w-full h-1.5 bg-secbg rounded-full overflow-hidden sm:hidden">
          <div
            className="h-full bg-brand rounded-full transition-all duration-300"
            style={{ width: `${Math.round((currentStep / steps.length) * 100)}%` }}
          />
        </div>
        <div className="hidden sm:grid grid-cols-7 gap-2 border-b border-line pb-3">
          {steps.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num < currentStep || validateStep(currentStep)) {
                  setCurrentStep(s.num);
                }
              }}
              className={`flex flex-col items-center text-center p-2 rounded-lg transition-colors ${
                currentStep === s.num
                  ? 'bg-status-infotint text-brand font-semibold'
                  : currentStep > s.num
                  ? 'text-status-success hover:bg-secbg font-medium'
                  : 'text-sectext hover:bg-secbg'
              }`}
            >
              <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs mb-1 bg-surface border border-current font-semibold tabular-nums">
                {currentStep > s.num ? '✓' : s.num}
              </span>
              <span className="text-xs truncate max-w-full">{s.title}</span>
            </button>
          ))}
        </div>
      </div>

      {stepError && (
        <div className="p-3.5 bg-status-errortint text-status-error text-sm rounded-lg border border-status-error/25 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{stepError}</span>
        </div>
      )}

      {/* Main Guided Form Card */}
      <div className="bg-surface rounded-xl border border-line p-6 sm:p-8 shadow-subtle space-y-6">
        {currentStep === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-bodytext">Your business basics</h2>
              <p className="text-sm text-sectext">Start with your name, what you sell, and how long you’ve been running.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Business name <span className="text-status-error">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g. AuraCraft Organics"
                  className="w-full h-11 px-3.5 text-sm bg-surface border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  What does your business do?
                </label>
                <input
                  type="text"
                  value={formData.type}
                  onChange={(e) => updateField('type', e.target.value)}
                  placeholder="e.g. Natural Skincare Online Store"
                  className="w-full h-11 px-3.5 text-sm bg-surface border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Industry <span className="text-status-error">*</span>
                </label>
                <select
                  value={formData.industry}
                  onChange={(e) => updateField('industry', e.target.value)}
                  className="w-full h-11 px-3 text-sm bg-surface border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
                >
                  <option value="E-commerce & Retail">Online Store & Retail</option>
                  <option value="Technology & SaaS">Software & Technology</option>
                  <option value="Local Service Business">Local Service Business</option>
                  <option value="Education & EdTech">Education & Training</option>
                  <option value="Healthcare & Wellness">Health & Wellness</option>
                  <option value="Food & Beverage">Food & Beverage</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-bodytext mb-1.5">
                  Business stage <span className="text-status-error">*</span>
                </label>
                <select
                  value={formData.stage}
                  onChange={(e) => updateField('stage', e.target.value as any)}
                  className="w-full h-11 px-3 text-sm bg-surface border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
                >
                  <option value="Idea">Just starting (Idea stage)</option>
                  <option value="Early Stage">Early stage (0–2 years)</option>
                  <option value="Growing">Growing steadily</option>
                  <option value="Established">Established business</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-bodytext mb-1.5">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="e.g. Bengaluru, India"
                  className="w-full h-11 px-3.5 text-sm bg-surface border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-bodytext">Your customers and goals</h2>
              <p className="text-sm text-sectext">Tell us who buys from you and what you want to achieve next.</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Who are your typical customers?</label>
              <textarea
                value={formData.targetAudience}
                onChange={(e) => updateField('targetAudience', e.target.value)}
                rows={2}
                placeholder="e.g. Urban shoppers looking for natural skincare"
                className="w-full p-3.5 text-sm bg-surface border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
              />
            </div>
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-bodytext">
                Main goals <span className="text-status-error">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  'Grow online store sales',
                  'Create a consistent look for brand and packaging',
                  'Bring in steady website visitors through search',
                  'Start focused online ad campaigns',
                  'Improve product photos and short videos',
                  'Set up clearer sales and visitor tracking',
                ].map((goal) => {
                  const checked = formData.goals.includes(goal);
                  return (
                    <label
                      key={goal}
                      className={`p-3 rounded-lg border text-sm flex items-start gap-2.5 cursor-pointer transition-colors ${
                        checked ? 'border-brand bg-status-infotint/50 text-bodytext' : 'border-line bg-page text-sectext'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            updateField('goals', [...formData.goals, goal]);
                          } else {
                            updateField('goals', formData.goals.filter((g) => g !== goal));
                          }
                        }}
                        className="mt-0.5 rounded border-lineinput text-brand"
                      />
                      <span>{goal}</span>
                    </label>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Add another goal..."
                  value={customGoal}
                  onChange={(e) => setCustomGoal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomGoal();
                    }
                  }}
                  className="flex-1 h-10 px-3 text-sm bg-surface border border-lineinput/60 rounded-lg"
                />
                <button
                  type="button"
                  onClick={addCustomGoal}
                  className="px-4 h-10 bg-secbg hover:bg-line text-bodytext text-xs font-semibold rounded-lg"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-bodytext">Monthly growth budget</h2>
              <p className="text-sm text-sectext">An approximate range helps suggest realistic projects and specialists.</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Budget range <span className="text-status-error">*</span>
              </label>
              <select
                value={formData.monthlyBudget}
                onChange={(e) => updateField('monthlyBudget', e.target.value)}
                className="w-full h-11 px-3 text-sm bg-surface border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand text-bodytext"
              >
                <option value="Under ₹25,000">Under ₹25,000 per month</option>
                <option value="₹25,000 - ₹50,000">₹25,000 – ₹50,000 per month</option>
                <option value="₹50,000 - ₹1,50,000">₹50,000 – ₹1,50,000 per month</option>
                <option value="₹1,50,000 - ₹5,00,000">₹1,50,000 – ₹5,00,000 per month</option>
              </select>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-bodytext">Your online presence</h2>
              <p className="text-sm text-sectext">Share where customers currently find you online.</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Current online setup</label>
              <select
                value={formData.currentPresence}
                onChange={(e) => updateField('currentPresence', e.target.value as any)}
                className="w-full h-11 px-3 text-sm bg-surface border border-lineinput/60 rounded-lg"
              >
                <option value="None">Just starting — no website yet</option>
                <option value="Basic">Basic website or social page</option>
                <option value="Established">Active website with regular orders</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Website link (optional)</label>
              <input
                type="url"
                value={formData.websiteUrl || ''}
                onChange={(e) => updateField('websiteUrl', e.target.value)}
                placeholder="https://yourbusiness.com"
                className="w-full h-11 px-3.5 text-sm bg-surface border border-lineinput/60 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Social media accounts (optional)</label>
              <input
                type="text"
                value={formData.socialMediaStatus || ''}
                onChange={(e) => updateField('socialMediaStatus', e.target.value)}
                placeholder="e.g. Instagram page with 2,400 followers"
                className="w-full h-11 px-3.5 text-sm bg-surface border border-lineinput/60 rounded-lg"
              />
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-bodytext">Your team & current marketing</h2>
              <p className="text-sm text-sectext">How many people currently help run the business?</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Team size</label>
              <select
                value={formData.teamSize}
                onChange={(e) => updateField('teamSize', e.target.value)}
                className="w-full h-11 px-3 text-sm bg-surface border border-lineinput/60 rounded-lg"
              >
                <option value="1 (Solo founder)">Just me</option>
                <option value="3 employees">2–5 people</option>
                <option value="6-20 employees">6–20 people</option>
                <option value="20+ employees">More than 20 people</option>
              </select>
            </div>
          </div>
        )}

        {currentStep === 6 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-bodytext">Main challenges right now</h2>
              <p className="text-sm text-sectext">Pick the problems that are slowing your business down most.</p>
            </div>
            <div className="space-y-2.5">
              {[
                'Visitors browse products but leave before buying',
                'Packaging and store visuals do not feel consistent',
                'No dedicated help for online ads',
                'Not enough people find us on Google',
                'Hard to manage multiple freelancers at once',
              ].map((challenge) => {
                const checked = formData.primaryChallenges.includes(challenge);
                return (
                  <label
                    key={challenge}
                    className={`p-3 rounded-lg border text-sm flex items-center gap-2.5 cursor-pointer transition-colors ${
                      checked ? 'border-brand bg-status-infotint/50 text-bodytext' : 'border-line bg-page text-sectext'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          updateField('primaryChallenges', [...formData.primaryChallenges, challenge]);
                        } else {
                          updateField(
                            'primaryChallenges',
                            formData.primaryChallenges.filter((c) => c !== challenge)
                          );
                        }
                      }}
                      className="rounded border-lineinput text-brand"
                    />
                    <span>{challenge}</span>
                  </label>
                );
              })}

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Describe another challenge..."
                  value={customChallenge}
                  onChange={(e) => setCustomChallenge(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomChallenge();
                    }
                  }}
                  className="flex-1 h-10 px-3 text-sm bg-surface border border-lineinput/60 rounded-lg"
                />
                <button
                  type="button"
                  onClick={addCustomChallenge}
                  className="px-4 h-10 bg-secbg hover:bg-line text-bodytext text-xs font-semibold rounded-lg"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        )}

        {currentStep === 7 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-bodytext">Review your business summary</h2>
              <p className="text-sm text-sectext">Make sure everything looks right before saving.</p>
            </div>

            <div className="divide-y divide-line bg-page rounded-xl border border-line text-sm">
              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-sectext block">Business</span>
                  <strong className="text-bodytext font-semibold">
                    {formData.name} ({formData.type || formData.industry})
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
              </div>
              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-sectext block">Goals</span>
                  <strong className="text-bodytext font-medium">{formData.goals.join(', ')}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
              </div>
              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-sectext block">Monthly budget</span>
                  <strong className="text-bodytext font-semibold tabular-nums">
                    {formData.monthlyBudget}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
              </div>
              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-sectext block">Main challenges</span>
                  <strong className="text-bodytext font-medium">
                    {formData.primaryChallenges.join(', ')}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(6)}
                  className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
          disabled={currentStep === 1}
          className="px-4 h-11 text-sm font-semibold text-sectext hover:text-bodytext disabled:opacity-40 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={isSaving}
          className="px-6 h-11 text-sm font-semibold text-white bg-brand hover:bg-brand-hover disabled:opacity-60 rounded-lg transition-colors inline-flex items-center gap-2 shadow-subtle"
        >
          <span>
            {isSaving ? 'Saving...' : currentStep === 7 ? 'Save and continue' : 'Continue'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
