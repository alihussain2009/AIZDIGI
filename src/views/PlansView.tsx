import React, { useState } from 'react';
import { Check, Crown, Sparkles, CreditCard, CheckCircle2, Info } from 'lucide-react';
import type { BusinessBillingSummary } from '../types';
import { PageHeader, ModalShell, StatusBadge } from '../components/ui';

interface Props {
  onNavigate: (view: string) => void;
  currentPlan?: 'free' | 'growth' | 'enterprise';
  onUpgradePlan?: (plan: 'free' | 'growth' | 'enterprise') => Promise<void> | void;
  aiUsageCount?: number;
  aiUsageLimit?: number;
  billingSummary?: BusinessBillingSummary | null;
  activeSubView?: 'plans' | 'subscription' | 'checkout' | 'billing';
}

export const PlansView: React.FC<Props> = ({
  onNavigate,
  currentPlan = 'free',
  onUpgradePlan,
  aiUsageCount = 0,
  aiUsageLimit = 10,
  billingSummary,
  activeSubView = 'plans',
}) => {
  const [activeTab, setActiveTab] = useState<'plans' | 'subscription' | 'billing'>(
    activeSubView === 'subscription'
      ? 'subscription'
      : activeSubView === 'billing'
      ? 'billing'
      : 'plans'
  );
  const [upgradingToPlan, setUpgradingToPlan] = useState<'growth' | null>(
    activeSubView === 'checkout' ? 'growth' : null
  );
  const [paymentStep, setPaymentStep] = useState<'review' | 'success'>('review');
  const [activePlan, setActivePlan] = useState<'free' | 'growth' | 'enterprise'>(currentPlan);
  const [selectedPlan, setSelectedPlan] = useState<'free' | 'growth'>(
    currentPlan === 'growth' ? 'growth' : 'free'
  );
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);
  const [planError, setPlanError] = useState('');

  const [prevSubView, setPrevSubView] = useState(activeSubView);
  if (prevSubView !== activeSubView) {
    setPrevSubView(activeSubView);
    setActiveTab(
      activeSubView === 'subscription'
        ? 'subscription'
        : activeSubView === 'billing'
        ? 'billing'
        : 'plans'
    );
    setUpgradingToPlan(activeSubView === 'checkout' ? 'growth' : null);
  }

  const [prevCurrentPlan, setPrevCurrentPlan] = useState(currentPlan);
  if (prevCurrentPlan !== currentPlan) {
    setPrevCurrentPlan(currentPlan);
    setActivePlan(currentPlan);
    setSelectedPlan(currentPlan === 'growth' ? 'growth' : 'free');
  }

  const handleConfirmUpgrade = async () => {
    setPlanError('');
    setIsUpdatingPlan(true);
    try {
      if (onUpgradePlan) {
        await onUpgradePlan('growth');
      }
      setPaymentStep('success');
      setActivePlan('growth');
      setSelectedPlan('growth');
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Unable to switch plan.');
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const handleSelectFreePlan = async () => {
    setSelectedPlan('free');
    if (activePlan !== 'free') {
      setPlanError('');
      setIsUpdatingPlan(true);
      try {
        if (onUpgradePlan) {
          await onUpgradePlan('free');
        }
        setActivePlan('free');
      } catch (err) {
        setPlanError(err instanceof Error ? err.message : 'Unable to switch plan.');
      } finally {
        setIsUpdatingPlan(false);
      }
    }
  };

  const closeUpgradeModal = () => {
    setUpgradingToPlan(null);
    setPaymentStep('review');
  };

  const remainingQueries = Math.max(0, aiUsageLimit - aiUsageCount);
  const usagePercent = Math.min(100, Math.round((aiUsageCount / aiUsageLimit) * 100));

  return (
    <div data-screen-id="PLAN-01" className="max-w-5xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Plans & AI allowance"
        title="Plans"
        subtitle="Start with the Free Plan and switch to Growth Pro whenever your business needs higher limits."
        screenId="PLAN-01"
        actions={
          <div className="flex items-center gap-1.5 bg-surface border border-line p-1 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeTab === 'plans'
                  ? 'bg-status-infotint text-brand font-semibold'
                  : 'text-sectext hover:text-bodytext'
              }`}
            >
              Plans
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('subscription')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeTab === 'subscription'
                  ? 'bg-status-infotint text-brand font-semibold'
                  : 'text-sectext hover:text-bodytext'
              }`}
            >
              My usage
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('billing')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeTab === 'billing'
                  ? 'bg-status-infotint text-brand font-semibold'
                  : 'text-sectext hover:text-bodytext'
              }`}
            >
              History
            </button>
          </div>
        }
      />

      {/* Billing mode notice */}
      <div className="p-3.5 bg-surface rounded-xl border border-line flex items-start gap-2.5 text-xs text-sectext">
        <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" />
        <span>
          <strong className="text-bodytext">
            {billingSummary?.subscription.paymentGatewayConfigured
              ? 'Live billing connected:'
              : 'Payment gateway not configured:'}
          </strong>{' '}
          Subscription selection persists in your workspace database, while automated card/UPI checkout remains disabled until Razorpay or Stripe credentials are configured.
        </span>
      </div>

      {/* MY SUBSCRIPTION & AI USAGE METER (PLAN-02) */}
      {activeTab === 'subscription' && (
        <section
          data-screen-id="PLAN-02"
          className="bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-5">
            <div>
              <span className="text-xs font-semibold text-brand uppercase tracking-wider">
                Current plan
              </span>
              <h2 className="text-xl font-bold text-bodytext mt-0.5">
                {activePlan === 'free' ? 'Free Plan' : 'Growth Pro'}
              </h2>
              <p className="text-xs text-sectext mt-0.5">
                {activePlan === 'free'
                  ? 'Includes 10 AI Advisor questions each month and full marketplace browsing.'
                  : 'Includes expanded AI Advisor allowance and full analytics views.'}
              </p>
            </div>

            {activePlan === 'free' ? (
              <button
                type="button"
                onClick={() => {
                  setUpgradingToPlan('growth');
                  setPaymentStep('review');
                }}
                className="px-4 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5 self-start sm:self-center"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Try Growth Pro (Demo)</span>
              </button>
            ) : (
              <StatusBadge label="Active (Demo)" tone="success" size="md" />
            )}
          </div>

          <div className="p-5 bg-page rounded-xl border border-line space-y-3">
            <div className="flex items-center justify-between text-xs">
              <strong className="text-bodytext font-semibold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-ai" />
                <span>AI Advisor monthly allowance</span>
              </strong>
              <span className="font-bold text-brand tabular-nums">
                {aiUsageCount} / {aiUsageLimit} used ({usagePercent}%)
              </span>
            </div>

            <div className="w-full h-2.5 bg-secbg rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  usagePercent >= 100
                    ? 'bg-status-error'
                    : usagePercent >= 80
                    ? 'bg-amber-500'
                    : 'bg-ai'
                }`}
                style={{ width: `${usagePercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-sectext">
              <span className="tabular-nums">{remainingQueries} questions remaining</span>
              <span>Resets monthly</span>
            </div>
          </div>
        </section>
      )}

      {/* BILLING HISTORY (PLAN-04) */}
      {activeTab === 'billing' && (
        <section
          data-screen-id="PLAN-04"
          className="bg-surface rounded-xl border border-line overflow-hidden shadow-subtle"
        >
          <div className="px-5 py-4 border-b border-line">
            <h2 className="text-base font-semibold text-bodytext">Billing & plan history</h2>
            <p className="text-xs text-sectext mt-0.5">
              Recorded plan events and manual billing entries from the workspace ledger.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[560px]">
              <thead className="bg-secbg border-b border-line text-sectext font-semibold">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {billingSummary?.records && billingSummary.records.length > 0 ? (
                  billingSummary.records.map((rec) => (
                    <tr key={rec.id}>
                      <td className="py-3.5 px-4 text-sectext">
                        {new Date(rec.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-bodytext">{rec.description}</td>
                      <td className="py-3.5 px-4 text-sectext">{rec.paymentMode}</td>
                      <td className="py-3.5 px-4 font-semibold tabular-nums">
                        {rec.amountInr > 0
                          ? `₹${rec.amountInr.toLocaleString('en-IN')}`
                          : '₹0'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          label={rec.statusLabel}
                          tone={
                            rec.statusLabel.toLowerCase().includes('paid')
                              ? 'success'
                              : rec.statusLabel.toLowerCase().includes('record')
                                ? 'info'
                                : 'warning'
                          }
                        />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-3.5 px-4 text-sectext">—</td>
                    <td className="py-3.5 px-4 font-medium text-bodytext">
                      {activePlan === 'free' ? 'Free Plan active' : 'Growth Pro active'}
                    </td>
                    <td className="py-3.5 px-4 text-sectext">PROVISIONAL_UNBILLED</td>
                    <td className="py-3.5 px-4 font-semibold tabular-nums">₹0</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge label="Active" tone="success" />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* PLANS COMPARISON GRID (V1: Free + 1 Paid Plan + Master Plan callout) */}
      {activeTab === 'plans' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Free Plan */}
            <div
              role="button"
              tabIndex={0}
              aria-pressed={selectedPlan === 'free'}
              onClick={() => setSelectedPlan('free')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedPlan('free');
                }
              }}
              className={`bg-surface rounded-xl border-2 p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-6 outline-none ${
                selectedPlan === 'free'
                  ? 'border-brand ring-2 ring-brand/15 shadow-card'
                  : 'border-line hover:border-brand/40 shadow-subtle'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sectext uppercase tracking-wider">
                    Free Plan
                  </span>
                  {activePlan === 'free' ? (
                    <StatusBadge label="Current plan" tone="info" />
                  ) : (
                    selectedPlan === 'free' && <StatusBadge label="Selected" tone="info" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-bodytext">Free</h3>
                  <p className="text-xs text-sectext mt-1">
                    Everything you need to start organizing your business priorities.
                  </p>
                </div>
                <div className="pt-3 border-t border-line">
                  <span className="text-3xl font-bold text-bodytext tabular-nums">₹0</span>
                  <span className="text-xs text-sectext ml-2">Free to use</span>
                </div>
                <ul className="space-y-2.5 text-sm text-bodytext pt-3 border-t border-line">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-status-success shrink-0" />
                    <span>10 AI Advisor questions per month</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-status-success shrink-0" />
                    <span>Browse all 12 service categories</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-status-success shrink-0" />
                    <span>Send hiring requests and negotiate terms</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-status-success shrink-0" />
                    <span>Track project milestones and files</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectFreePlan();
                }}
                className={`w-full h-10 text-xs font-semibold rounded-lg transition-all duration-150 active:scale-[0.98] ${
                  selectedPlan === 'free' && activePlan === 'free'
                    ? 'bg-status-infotint text-brand border border-brand/20'
                    : 'bg-page hover:bg-secbg text-bodytext border border-line'
                }`}
              >
                {activePlan === 'free'
                  ? selectedPlan === 'free'
                    ? 'Active on your account'
                    : 'Select Free Plan'
                  : 'Switch to Free Plan (Demo)'}
              </button>
            </div>

            {/* Growth Pro (Single Paid Plan for V1) */}
            <div
              role="button"
              tabIndex={0}
              aria-pressed={selectedPlan === 'growth'}
              onClick={() => setSelectedPlan('growth')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedPlan('growth');
                }
              }}
              className={`bg-surface rounded-xl border-2 p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-6 outline-none ${
                selectedPlan === 'growth'
                  ? 'border-brand ring-2 ring-brand/15 shadow-card'
                  : 'border-line hover:border-brand/40 shadow-subtle'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-brand uppercase tracking-wider">
                    Paid Plan
                  </span>
                  {activePlan === 'growth' ? (
                    <StatusBadge label="Active" tone="success" />
                  ) : selectedPlan === 'growth' ? (
                    <StatusBadge label="Selected" tone="info" />
                  ) : (
                    <StatusBadge label="Provisional" tone="neutral" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-bodytext">Growth Pro</h3>
                  <p className="text-xs text-sectext mt-1">
                    More AI Advisor access and full business analytics tools.
                  </p>
                </div>
                <div className="pt-3 border-t border-line">
                  <span className="text-2xl font-bold text-bodytext tabular-nums">
                    ₹1,499
                    <span className="text-xs font-normal text-sectext"> / month (provisional)</span>
                  </span>
                  <p className="text-xs text-sectext mt-0.5">
                    Final pricing & billing cycle configurable before launch.
                  </p>
                </div>
                <ul className="space-y-2.5 text-sm text-bodytext pt-3 border-t border-line">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-brand shrink-0" />
                    <span>100 AI Advisor questions per month (provisional)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-brand shrink-0" />
                    <span>Full Growth Plan progress views</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-brand shrink-0" />
                    <span>Expanded business analytics views</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-brand shrink-0" />
                    <span>Priority support for active projects</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={activePlan === 'growth'}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPlan('growth');
                  setUpgradingToPlan('growth');
                }}
                className={`w-full h-10 text-xs font-semibold rounded-lg transition-all duration-150 active:scale-[0.98] ${
                  activePlan === 'growth'
                    ? 'bg-status-successtint text-status-success cursor-default'
                    : 'bg-brand hover:bg-brand-hover text-white shadow-subtle'
                }`}
              >
                {activePlan === 'growth' ? 'Growth Pro active (Demo)' : 'Switch to Growth Pro (Demo)'}
              </button>
            </div>
          </div>

          {/* Master Plan Managed Service Callout */}
          <div className="bg-brand-dark text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Crown className="w-4 h-4" />
                <span>Managed Service</span>
              </div>
              <h3 className="text-xl font-bold">Looking for hands-on expert coordination?</h3>
              <p className="text-sm text-white/75 max-w-2xl leading-relaxed">
                AIZDIGI Master Plan is a managed service tailored to your business needs by consultation, rather than a self-serve subscription.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('master-plan')}
              className="px-5 py-2.5 text-xs font-semibold text-brand-dark bg-amber-300 hover:bg-amber-200 rounded-lg shrink-0 transition-colors"
            >
              Explore Master Plan
            </button>
          </div>
        </div>
      )}

      {/* Checkout Preview Modal (PLAN-03) */}
      {upgradingToPlan && (
        <ModalShell
          title="Growth Pro preview"
          subtitle="Frontend demo switch (no live charge)"
          onClose={closeUpgradeModal}
          maxWidth="md"
        >
          {paymentStep === 'review' ? (
            <div data-screen-id="PLAN-03" className="space-y-4 text-sm">
              <div className="p-4 bg-page rounded-xl border border-line space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-sectext">Plan</span>
                  <strong className="text-bodytext">Growth Pro (Provisional V1)</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-sectext">Monthly AI allowance</span>
                  <strong className="text-bodytext tabular-nums">100 questions</strong>
                </div>
                <div className="flex justify-between pt-2 border-t border-line">
                  <span className="text-sectext">Automated checkout</span>
                  <strong className="text-sectext">
                    {billingSummary?.subscription.paymentGatewayConfigured
                      ? 'Enabled'
                      : 'Not configured (saved provisionally)'}
                  </strong>
                </div>
              </div>

              {planError && (
                <div className="p-3 bg-status-errortint text-status-error text-xs rounded-lg border border-status-error/25">
                  {planError}
                </div>
              )}

              <button
                type="button"
                disabled={isUpdatingPlan}
                onClick={handleConfirmUpgrade}
                className="w-full h-11 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4" />
                <span>{isUpdatingPlan ? 'Saving plan...' : 'Switch workspace to Growth Pro'}</span>
              </button>
            </div>
          ) : (
            <div className="text-center space-y-4 py-4">
              <div className="w-12 h-12 rounded-full bg-status-successtint text-status-success flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-bodytext">Growth Pro saved to your workspace</h3>
              <p className="text-xs text-sectext">
                Your persisted subscription is now Growth Pro (100 monthly allowance, provisional billing without live payment charge).
              </p>
              <button
                type="button"
                onClick={() => {
                  closeUpgradeModal();
                  onNavigate('advisor');
                }}
                className="w-full h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
              >
                Go to AI Advisor
              </button>
            </div>
          )}
        </ModalShell>
      )}
    </div>
  );
};
