import React, { useState } from 'react';
import { BarChart3, TrendingUp, Plus, Info, FolderKanban, CheckCircle2 } from 'lucide-react';
import type { BusinessAnalyticsSummary, KPIMetric } from '../types';
import { PageHeader, ModalShell, EmptyState } from '../components/ui';

interface Props {
  kpis: KPIMetric[];
  summary?: BusinessAnalyticsSummary | null;
  onAddMetric?: (payload: { label: string; value: string; source?: string }) => Promise<void>;
  onNavigate: (view: string, extra?: any) => void;
}

export const AnalyticsView: React.FC<Props> = ({
  kpis,
  summary,
  onAddMetric,
  onNavigate,
}) => {
  const [showAddMetricModal, setShowAddMetricModal] = useState(false);

  const [metricLabel, setMetricLabel] = useState('');
  const [metricValue, setMetricValue] = useState('');
  const [metricSource, setMetricSource] = useState('Manual store report');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleAddMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!metricLabel.trim() || !metricValue.trim()) return;
    setSaveError('');
    setIsSaving(true);
    try {
      if (onAddMetric) {
        await onAddMetric({
          label: metricLabel.trim(),
          value: metricValue.trim(),
          source: metricSource,
        });
      }
      setShowAddMetricModal(false);
      setMetricLabel('');
      setMetricValue('');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save figure.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div data-screen-id="ANL-01" className="max-w-7xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Business numbers"
        title="Analytics"
        subtitle="Track real workspace activity and record figures from your own sales or store reports."
        screenId="ANL-01"
        actions={
          <button
            type="button"
            onClick={() => setShowAddMetricModal(true)}
            className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add figure</span>
          </button>
        }
      />

      {/* Explicit Integration Status Notice */}
      <div className="p-3.5 bg-surface rounded-xl border border-line flex items-start gap-2.5 text-xs text-sectext">
        <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" />
        <span>
          <strong className="text-bodytext">Workspace telemetry & manual entries:</strong> Figures below come from your persisted projects, Growth Plan steps, and figures you add manually. External Shopify, Meta Ads, and Google Analytics connectors are not configured in this release.
        </span>
      </div>

      {/* KPI Strip */}
      {kpis.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="w-5 h-5" />}
          title="No tracked figures yet"
          description="Add a business figure manually or start a project to see workspace KPIs here."
          action={
            <button
              type="button"
              onClick={() => setShowAddMetricModal(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
            >
              Add first figure
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.id}
              className="bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-sectext">{kpi.label}</span>
                <span className="text-[11px] font-medium text-sectext bg-page px-2 py-0.5 rounded border border-line">
                  {kpi.change}
                </span>
              </div>
              <div className="text-2xl font-bold text-bodytext tabular-nums">{kpi.value}</div>
              <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-sectext">
                <span>{kpi.source}</span>
                <span>{kpi.updatedDate}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Workspace Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <h2 className="text-base font-semibold text-bodytext flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-brand" />
                <span>Execution progress</span>
              </h2>
              <p className="text-xs text-sectext mt-0.5">
                Live counts from your persisted projects and milestones
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 bg-page rounded-lg border border-line">
              <span className="text-sectext block">Active projects</span>
              <strong className="text-lg font-bold text-bodytext tabular-nums mt-0.5 block">
                {summary?.activeProjects ?? 0}
              </strong>
            </div>
            <div className="p-3.5 bg-page rounded-lg border border-line">
              <span className="text-sectext block">Completed projects</span>
              <strong className="text-lg font-bold text-bodytext tabular-nums mt-0.5 block">
                {summary?.completedProjects ?? 0}
              </strong>
            </div>
            <div className="p-3.5 bg-page rounded-lg border border-line">
              <span className="text-sectext block">Approved milestones</span>
              <strong className="text-lg font-bold text-status-success tabular-nums mt-0.5 block">
                {summary?.milestonesApproved ?? 0}
              </strong>
            </div>
            <div className="p-3.5 bg-page rounded-lg border border-line">
              <span className="text-sectext block">Hiring requests</span>
              <strong className="text-lg font-bold text-bodytext tabular-nums mt-0.5 block">
                {summary?.acceptedRequests ?? 0} / {summary?.totalRequests ?? 0}
              </strong>
            </div>
          </div>

          <div className="p-4 bg-ai-tint/60 rounded-xl border border-ai/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <strong className="text-ai block mb-0.5">Execution focus</strong>
              <p className="text-sectext">
                Review active project deliverables or add priorities to your Growth Plan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('project')}
              className="px-3.5 py-2 bg-ai hover:bg-indigo-700 text-white font-semibold rounded-lg shrink-0"
            >
              Open projects
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 bg-surface rounded-xl border border-line p-6 shadow-subtle space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-line pb-3">
              <h2 className="text-base font-semibold text-bodytext flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand" />
                <span>Growth Plan completion</span>
              </h2>
              <p className="text-xs text-sectext mt-0.5">
                Progress across saved business action items
              </p>
            </div>

            <div className="p-4 bg-page rounded-xl border border-line space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-bodytext flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-status-success" />
                  <span>Completed steps</span>
                </span>
                <span className="font-bold text-brand tabular-nums">
                  {summary?.growthDone ?? 0} / {summary?.growthTotal ?? 0}
                </span>
              </div>
              <div className="w-full h-2.5 bg-secbg rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full"
                  style={{
                    width: `${
                      summary && summary.growthTotal > 0
                        ? Math.round((summary.growthDone / summary.growthTotal) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-line flex items-center justify-between text-xs">
            <span className="text-sectext">Want tailored profile guidance?</span>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="font-semibold text-brand hover:underline"
            >
              Open Advisor
            </button>
          </div>
        </section>
      </div>

      {/* Add Metric Modal (ANL-02) */}
      {showAddMetricModal && (
        <ModalShell
          title="Add a business figure"
          subtitle="Record a number from your store or reports"
          onClose={() => setShowAddMetricModal(false)}
          maxWidth="md"
        >
          <form onSubmit={handleAddMetric} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                What are you measuring? <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                value={metricLabel}
                onChange={(e) => setMetricLabel(e.target.value)}
                placeholder="e.g. Monthly Repeat Orders"
                className="w-full h-11 px-3.5 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Current number <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                value={metricValue}
                onChange={(e) => setMetricValue(e.target.value)}
                placeholder="e.g. 24%"
                className="w-full h-11 px-3.5 bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Where did this number come from?
              </label>
              <select
                value={metricSource}
                onChange={(e) => setMetricSource(e.target.value)}
                className="w-full h-11 px-3 bg-page border border-lineinput/60 rounded-lg"
              >
                <option value="Manual store report">Online store report</option>
                <option value="Ad account summary">Ad account summary</option>
                <option value="Monthly sales sheet">Monthly sales sheet</option>
                <option value="Customer feedback">Customer survey</option>
              </select>
            </div>

            {saveError && (
              <div className="p-3 bg-status-errortint text-status-error text-xs rounded-lg border border-status-error/25">
                {saveError}
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => setShowAddMetricModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save figure'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
