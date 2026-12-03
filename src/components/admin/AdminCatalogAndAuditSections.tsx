import React, { useMemo, useState } from 'react';
import { ClipboardList, Plus, Search, Tag } from 'lucide-react';
import type { AdminAuditLog, ServiceCategory } from '../../types';
import { ModalShell, StatusBadge } from '../ui';

// =========================================================================
// CATEGORY MANAGEMENT (ADMIN-06)
// =========================================================================
interface CategoriesProps {
  categories: ServiceCategory[];
  busyId: string | null;
  onAddCategory: (category: { name: string; description: string }) => Promise<void> | void;
  onToggleCategory: (categoryId: string) => Promise<void>;
}

export const AdminCategoriesSection: React.FC<CategoriesProps> = ({
  categories,
  busyId,
  onAddCategory,
  onToggleCategory,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [modalError, setModalError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      const paused = Boolean(c.retired);
      if (statusFilter === 'ACTIVE' && paused) return false;
      if (statusFilter === 'PAUSED' && !paused) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [categories, search, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || description.trim().length < 5) {
      setModalError('Category name (min 2 chars) and description (min 5 chars) are required.');
      return;
    }
    setModalError('');
    try {
      await onAddCategory({ name: name.trim(), description: description.trim() });
      setShowAddModal(false);
      setName('');
      setDescription('');
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to add category.');
    }
  };

  return (
    <div data-screen-id="ADMIN-06" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Marketplace Catalog</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">
            Category Management
          </h1>
          <p className="text-sm text-sectext max-w-2xl">
            Manage official service categories visible to Businesses and Freelancers across the marketplace.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setModalError('');
            setShowAddModal(true);
          }}
          className="px-4 h-9 text-xs font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg inline-flex items-center gap-1.5 shadow-subtle shrink-0 self-start sm:self-end"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {/* Controls */}
      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search categories by name, slug, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          {(['ALL', 'ACTIVE', 'PAUSED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                statusFilter === tab
                  ? 'bg-status-infotint text-brand font-semibold'
                  : 'text-sectext hover:text-bodytext hover:bg-secbg'
              }`}
            >
              {tab === 'ALL' ? `All (${categories.length})` : tab === 'ACTIVE' ? 'Active' : 'Paused'}
            </button>
          ))}
        </div>
      </div>

      {/* Categories Table */}
      <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-1">
            <Tag className="w-6 h-6 text-sectext mx-auto" />
            <p className="text-sm font-semibold text-bodytext">No matching categories</p>
            <p className="text-xs text-sectext">Try adjusting your search or filter selection.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-secbg border-b border-line text-sectext font-semibold">
                <tr>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((cat) => {
                  const isPaused = Boolean(cat.retired);
                  const isBusy = busyId === cat.id;
                  return (
                    <tr key={cat.id} className="hover:bg-page/70 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-sm text-bodytext">
                        {cat.name}
                      </td>
                      <td className="py-3.5 px-4 text-sectext max-w-md">{cat.description}</td>
                      <td className="py-3.5 px-4 font-mono text-sectext">/{cat.slug}</td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          label={isPaused ? 'Paused' : 'Active'}
                          tone={isPaused ? 'neutral' : 'success'}
                        />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void onToggleCategory(cat.id)}
                          className="px-3 h-8 text-xs font-semibold rounded-lg border border-line bg-page hover:bg-secbg text-bodytext disabled:opacity-50"
                        >
                          {isBusy ? 'Saving...' : isPaused ? 'Activate' : 'Pause'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showAddModal && (
        <ModalShell
          title="Add Service Category"
          subtitle="Added categories become available immediately in MySQL and freelancer service selection."
          onClose={() => {
            setModalError('');
            setShowAddModal(false);
          }}
          maxWidth="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {modalError && (
              <div
                role="alert"
                className="p-3 bg-status-errortint text-status-error border border-status-error/25 rounded-lg font-medium"
              >
                {modalError}
              </div>
            )}
            <div>
              <label className="block font-semibold text-bodytext mb-1.5">
                Category Name <span className="text-status-error">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Email Marketing"
                className="w-full h-10 px-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-bodytext mb-1.5">
                Description <span className="text-status-error">*</span>
              </label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Newsletters, automated welcome emails, and customer lifecycle flows"
                className="w-full p-3 bg-page border border-lineinput/60 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 font-semibold text-sectext"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === 'add-category'}
                className="px-5 py-2 font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg disabled:opacity-50"
              >
                {busyId === 'add-category' ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

// =========================================================================
// AUDIT LOG (ADMIN-17)
// =========================================================================
interface AuditProps {
  logs: AdminAuditLog[];
}

export const AdminAuditLogSection: React.FC<AuditProps> = ({ logs }) => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null);

  const uniqueActions = useMemo(
    () => Array.from(new Set(logs.map((l) => l.action))).sort(),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (actionFilter !== 'ALL' && l.action !== actionFilter) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q) ||
        l.targetType.toLowerCase().includes(q) ||
        l.targetId.toLowerCase().includes(q) ||
        (l.details || l.reason || '').toLowerCase().includes(q)
      );
    });
  }, [logs, search, actionFilter]);

  return (
    <div data-screen-id="ADMIN-17" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sectext">Platform Compliance</p>
          <h1 className="text-2xl font-semibold text-bodytext tracking-tight">Audit Log</h1>
          <p className="text-sm text-sectext max-w-2xl">
            Immutable trace of authentication events, freelancer verification reviews, user moderation, and catalog updates.
          </p>
        </div>
        <span className="text-xs text-sectext tabular-nums">
          Showing <strong className="text-bodytext">{filtered.length}</strong> recorded event(s)
        </span>
      </div>

      {/* Filters */}
      <div className="bg-surface rounded-xl border border-line p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search actor, action, target ID, or details..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-xs bg-page border border-lineinput/60 rounded-lg focus:outline-none focus:border-brand"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          aria-label="Filter by audit action"
          className="h-10 px-3 text-xs bg-page border border-lineinput/60 rounded-lg"
        >
          <option value="ALL">All actions</option>
          {uniqueActions.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <section className="bg-surface rounded-xl border border-line shadow-subtle overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-1">
            <ClipboardList className="w-6 h-6 text-sectext mx-auto" />
            <p className="text-sm font-semibold text-bodytext">No audit events match your filter</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead className="bg-secbg border-b border-line text-sectext font-semibold">
                <tr>
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-4">Actor</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Target</th>
                  <th className="py-3.5 px-4">Details</th>
                  <th className="py-3.5 px-5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-page/70 transition-colors">
                    <td className="py-3.5 px-5 text-sectext whitespace-nowrap tabular-nums">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-bodytext">{log.actor}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded font-mono text-[11px] bg-page border border-line text-bodytext">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-sectext font-mono text-[11px]">
                      {log.targetType}:{log.targetId.slice(0, 12)}
                    </td>
                    <td className="py-3.5 px-4 text-sectext max-w-xs truncate">
                      {log.details || log.reason}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="px-2.5 h-7 text-xs font-medium text-brand bg-status-infotint hover:bg-brand/15 rounded-md"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedLog && (
        <ModalShell
          title={selectedLog.action}
          subtitle={`${selectedLog.actor} • ${new Date(selectedLog.timestamp).toLocaleString()}`}
          onClose={() => setSelectedLog(null)}
          maxWidth="md"
        >
          <div className="space-y-3 text-xs">
            <div className="p-3.5 bg-page rounded-lg border border-line space-y-1">
              <div>
                <span className="text-sectext">Target Entity:</span>{' '}
                <strong className="font-mono text-bodytext">
                  {selectedLog.targetType} / {selectedLog.targetId}
                </strong>
              </div>
              <div>
                <span className="text-sectext">Recorded Metadata:</span>
                <pre className="mt-1.5 p-2.5 bg-surface border border-line rounded text-[11px] font-mono text-bodytext overflow-x-auto whitespace-pre-wrap break-all">
                  {selectedLog.details || selectedLog.reason || 'None'}
                </pre>
              </div>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  );
};
