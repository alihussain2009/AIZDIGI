import React, { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  ShoppingBag,
  FolderKanban,
  Tag,
  Filter,
  ArrowRight,
  Compass,
} from 'lucide-react';
import type { GrowthAction } from '../types';
import { PageHeader, StatusBadge, EmptyState, ModalShell } from '../components/ui';

const generateGrowthActionId = () => `act_${Date.now()}`;

interface Props {
  actions: GrowthAction[];
  selectedActionId?: string;
  onUpdateStatus: (id: string, newStatus: GrowthAction['status']) => void;
  onAddAction?: (action: GrowthAction) => void;
  onFindProfessionals: (serviceCategoryId?: string) => void;
  onNavigate: (view: string) => void;
}

export const GrowthPlanView: React.FC<Props> = ({
  actions,
  selectedActionId,
  onUpdateStatus,
  onAddAction,
  onFindProfessionals,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'roadmap' | 'list'>('roadmap');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionReason, setNewActionReason] = useState('');
  const [newActionPriority, setNewActionPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [showAddModal, setShowAddModal] = useState(false);

  const completedCount = actions.filter((a) => a.status === 'Completed').length;
  const progressPercent =
    actions.length > 0 ? Math.round((completedCount / actions.length) * 100) : 0;

  const filteredActions =
    filterStatus === 'All' ? actions : actions.filter((a) => a.status === filterStatus);

  const doNowActions = filteredActions.filter(
    (a) => a.priority === 'High' && a.status !== 'Completed' && a.status !== 'Dismissed'
  );
  const doNextActions = filteredActions.filter(
    (a) => a.priority !== 'High' && a.status !== 'Completed' && a.status !== 'Dismissed'
  );
  const completedActions = filteredActions.filter((a) => a.status === 'Completed');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActionTitle.trim()) return;
    if (onAddAction) {
      onAddAction({
        id: generateGrowthActionId(),
        title: newActionTitle.trim(),
        reason: newActionReason.trim() || 'Added manually to your Growth Plan.',
        priority: newActionPriority,
        status: 'To do',
        origin: 'Added by owner',
      });
    }
    setShowAddModal(false);
    setNewActionTitle('');
    setNewActionReason('');
    setNewActionPriority('High');
  };

  return (
    <div data-screen-id="GROW-01" className="max-w-6xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Step-by-step priorities"
        title="Growth Plan"
        subtitle="Your organized list of business actions, ordered by what matters most right now."
        screenId="GROW-01"
        actions={
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-4 h-10 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-subtle"
          >
            <Plus className="w-4 h-4" />
            <span>Add step</span>
          </button>
        }
      />

      {/* Overall Progress */}
      <section className="bg-surface rounded-xl border border-line p-5 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-bodytext">Overall progress</h2>
          <p className="text-xs text-sectext mt-0.5 tabular-nums">
            {completedCount} of {actions.length} steps completed
          </p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="flex-1 md:w-64 h-2.5 bg-secbg rounded-full overflow-hidden">
            <div
              className="h-full bg-brand rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-sm font-bold text-brand tabular-nums shrink-0">
            {progressPercent}%
          </span>
        </div>
      </section>

      {/* Tabs & Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-1.5 bg-surface p-1 rounded-lg border border-line w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'roadmap'
                ? 'bg-status-infotint text-brand'
                : 'text-sectext hover:text-bodytext'
            }`}
          >
            By priority
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'list'
                ? 'bg-status-infotint text-brand'
                : 'text-sectext hover:text-bodytext'
            }`}
          >
            Table view
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-sectext" />
          <label htmlFor="growth-status-filter" className="text-xs text-sectext font-medium">
            Filter:
          </label>
          <select
            id="growth-status-filter"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-9 px-3 text-xs bg-surface border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand font-medium text-bodytext"
          >
            <option value="All">All steps</option>
            <option value="To do">To do</option>
            <option value="In progress">In progress</option>
            <option value="Snoozed">Later</option>
            <option value="Completed">Done</option>
          </select>
        </div>
      </div>

      {filteredActions.length === 0 ? (
        <EmptyState
          icon={<Compass className="w-5 h-5" />}
          title="No steps match this filter"
          description="Try viewing all steps or ask the AI Advisor for new suggestions."
          action={
            <button
              type="button"
              onClick={() => setFilterStatus('All')}
              className="px-4 py-2 text-xs font-semibold text-white bg-brand rounded-lg"
            >
              Show all steps
            </button>
          }
        />
      ) : activeTab === 'roadmap' ? (
        <div className="space-y-8">
          {/* Group 1: Start Here */}
          {doNowActions.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-bodytext flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-status-error" />
                  <span>Start here (High priority)</span>
                </h3>
                <span className="text-xs text-sectext tabular-nums">{doNowActions.length}</span>
              </div>

              <div className="space-y-4">
                {doNowActions.map((act) => (
                  <div
                    key={act.id}
                    className={`bg-surface rounded-xl border ${
                      act.id === selectedActionId ? 'border-brand ring-2 ring-brand/20' : 'border-line'
                    } p-5 shadow-subtle space-y-4`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge label={`${act.priority} priority`} tone="error" />
                        {act.serviceCategoryName && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-status-infotint text-brand">
                            <Tag className="w-3 h-3" />
                            <span>{act.serviceCategoryName}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-sectext">Status:</span>
                        <select
                          value={act.status}
                          onChange={(e) => onUpdateStatus(act.id, e.target.value as any)}
                          className="h-8 px-2.5 text-xs font-medium rounded-lg bg-page border border-lineinput/60 text-bodytext"
                        >
                          <option value="To do">To do</option>
                          <option value="In progress">In progress</option>
                          <option value="Snoozed">Later</option>
                          <option value="Completed">Completed</option>
                          <option value="Dismissed">Dismissed</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-base font-semibold text-bodytext">{act.title}</h4>
                      <p className="text-sm text-sectext leading-relaxed">{act.reason}</p>
                    </div>

                    <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="text-sectext">{act.origin}</span>
                      <div className="flex flex-wrap items-center gap-2">
                        {act.linkedProjectId ? (
                          <button
                            type="button"
                            onClick={() => onNavigate('project')}
                            className="px-3.5 h-9 text-xs font-semibold text-status-success bg-status-successtint hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1.5"
                          >
                            <FolderKanban className="w-3.5 h-3.5" />
                            <span>Open linked project</span>
                          </button>
                        ) : act.serviceCategoryId ? (
                          <button
                            type="button"
                            onClick={() => onFindProfessionals(act.serviceCategoryId)}
                            className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Find a professional</span>
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => onUpdateStatus(act.id, 'Completed')}
                          className="px-3.5 h-9 text-xs font-semibold text-bodytext bg-page hover:bg-secbg border border-line rounded-lg transition-colors"
                        >
                          Mark done
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Group 2: Up Next */}
          {doNextActions.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-bodytext flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-status-warning" />
                  <span>Up next</span>
                </h3>
                <span className="text-xs text-sectext tabular-nums">{doNextActions.length}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {doNextActions.map((act) => (
                  <div
                    key={act.id}
                    className="bg-surface rounded-xl border border-line p-5 shadow-subtle space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge label={`${act.priority} priority`} tone="warning" />
                        <select
                          value={act.status}
                          onChange={(e) => onUpdateStatus(act.id, e.target.value as any)}
                          className="h-8 px-2 text-xs font-medium rounded-lg bg-page border border-lineinput/60 text-bodytext"
                        >
                          <option value="To do">To do</option>
                          <option value="In progress">In progress</option>
                          <option value="Snoozed">Later</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                      <h4 className="text-base font-semibold text-bodytext">{act.title}</h4>
                      <p className="text-sm text-sectext leading-relaxed">{act.reason}</p>
                    </div>

                    <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                      <span className="text-sectext">{act.serviceCategoryName || 'General'}</span>
                      {act.serviceCategoryId && (
                        <button
                          type="button"
                          onClick={() => onFindProfessionals(act.serviceCategoryId)}
                          className="font-semibold text-brand hover:underline inline-flex items-center gap-1"
                        >
                          <span>Find talent</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Group 3: Completed */}
          {completedActions.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-bodytext flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-status-success" />
                <span>Completed ({completedActions.length})</span>
              </h3>

              <div className="bg-surface rounded-xl border border-line divide-y divide-line">
                {completedActions.map((act) => (
                  <div
                    key={act.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-sectext line-through">{act.title}</span>
                    <StatusBadge label="Done" tone="success" />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Table View */
        <div className="bg-surface rounded-xl border border-line overflow-x-auto shadow-subtle">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead className="bg-secbg border-b border-line text-xs text-sectext font-semibold">
              <tr>
                <th className="py-3 px-4">Step</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredActions.map((act) => (
                <tr key={act.id} className="hover:bg-page transition-colors">
                  <td className="py-3.5 px-4 font-medium text-bodytext">{act.title}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge
                      label={act.priority}
                      tone={act.priority === 'High' ? 'error' : 'warning'}
                    />
                  </td>
                  <td className="py-3.5 px-4 text-xs text-sectext">
                    {act.serviceCategoryName || 'General'}
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={act.status}
                      onChange={(e) => onUpdateStatus(act.id, e.target.value as any)}
                      className="h-8 px-2 text-xs font-medium rounded-lg bg-page border border-lineinput/60 text-bodytext"
                    >
                      <option value="To do">To do</option>
                      <option value="In progress">In progress</option>
                      <option value="Snoozed">Later</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {act.serviceCategoryId && (
                      <button
                        type="button"
                        onClick={() => onFindProfessionals(act.serviceCategoryId)}
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        Find talent
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Custom Step Modal */}
      {showAddModal && (
        <ModalShell
          title="Add a step to your Growth Plan"
          onClose={() => setShowAddModal(false)}
          maxWidth="md"
        >
          <form onSubmit={handleAddSubmit} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                What do you want to do? <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Update product photos on top 5 skincare items"
                value={newActionTitle}
                onChange={(e) => setNewActionTitle(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">
                Why is this important?
              </label>
              <input
                type="text"
                placeholder="e.g. Helps visitors trust the product quality"
                value={newActionReason}
                onChange={(e) => setNewActionReason(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bodytext mb-1.5">Priority</label>
              <select
                value={newActionPriority}
                onChange={(e) => setNewActionPriority(e.target.value as any)}
                className="w-full h-11 px-3 text-sm bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
              >
                <option value="High">High priority (Start here)</option>
                <option value="Medium">Medium priority (Up next)</option>
                <option value="Low">Low priority (Later)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-semibold text-sectext hover:text-bodytext"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg"
              >
                Save step
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
