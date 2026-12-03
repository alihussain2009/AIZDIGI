import React, { useEffect } from 'react';
import {
  Plus,
  MessageSquare,
  PanelLeftClose,
  Trash2,
  Compass,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import type { AdvisorConversationSession } from '../../advisor/types';

interface Props {
  sessions: AdvisorConversationSession[];
  activeSessionId: string;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  aiUsageCount: number;
  aiUsageLimit: number;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onNavigate: (view: string) => void;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export const AdvisorSidebar: React.FC<Props> = ({
  sessions,
  activeSessionId,
  isCollapsed,
  isMobileOpen,
  aiUsageCount,
  aiUsageLimit,
  onToggleCollapse,
  onCloseMobile,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onNavigate,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileOpen) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const usagePercent =
    aiUsageLimit > 0 ? Math.min(100, Math.round((aiUsageCount / aiUsageLimit) * 100)) : 0;

  const sidebarBody = (mobile: boolean) => (
    <div className="flex flex-col h-full bg-page/80">
      {/* Top Action Header */}
      <div className="p-3.5 border-b border-line bg-surface/90 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            if (mobile) onCloseMobile();
          }}
          className="flex-1 h-9 px-3 bg-brand-dark hover:bg-slate-900 active:scale-[0.98] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 shadow-subtle transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>

        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close conversation sidebar"
            className="w-9 h-9 rounded-lg border border-line bg-surface text-sectext hover:text-bodytext hover:bg-secbg inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse Advisor sidebar"
            className="w-9 h-9 rounded-lg border border-line bg-surface text-sectext hover:text-bodytext hover:bg-secbg inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Recent Conversations */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-3.5 space-y-1.5">
        <div className="px-2 pb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-sectext">
          <span>Recent Conversations</span>
          {sessions.some((s) => s.messages.length > 0) && (
            <span className="text-[10px] font-medium text-sectext/80 tabular-nums">
              {sessions.filter((s) => s.messages.length > 0).length}
            </span>
          )}
        </div>

        {sessions.length === 0 ? (
          <div className="px-3 py-6 text-center rounded-xl border border-dashed border-line bg-surface/60">
            <p className="text-xs font-medium text-bodytext">No conversations yet</p>
            <p className="text-[11px] text-sectext mt-1 leading-relaxed">
              Select a topic or type a question to start.
            </p>
          </div>
        ) : (
          sessions.map((session) => {
            const isActive = session.id === activeSessionId;
            return (
              <div
                key={session.id}
                className={`group relative flex items-center gap-1 rounded-xl transition-all ${
                  isActive
                    ? 'bg-surface border border-brand/25 shadow-subtle text-bodytext'
                    : 'border border-transparent text-sectext hover:bg-surface/80 hover:text-bodytext'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2.5 bottom-2.5 w-0.5 rounded-r bg-brand"
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    onSelectSession(session.id);
                    if (mobile) onCloseMobile();
                  }}
                  className="flex-1 min-w-0 px-3 py-2.5 text-left flex items-start gap-2.5"
                >
                  <MessageSquare
                    className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                      isActive ? 'text-brand' : 'text-sectext/75'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <span
                      className={`block text-xs truncate ${
                        isActive ? 'font-semibold text-bodytext' : 'font-medium'
                      }`}
                    >
                      {session.title}
                    </span>
                    <span className="block text-[10px] text-sectext/85 mt-0.5 tabular-nums">
                      {session.messages.length === 0
                        ? 'Draft chat'
                        : `${session.messages.length} msgs • ${formatRelativeTime(session.updatedAt)}`}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                  aria-label={`Delete ${session.title}`}
                  title="Remove conversation"
                  className="w-7 h-7 mr-1.5 rounded-lg text-sectext/60 hover:text-status-error hover:bg-status-errortint opacity-75 lg:opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center justify-center transition-all shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer: Usage & Quick Workspace Links */}
      <div className="p-3 border-t border-line bg-surface/90 space-y-2.5 shrink-0">
        <div className="p-2.5 rounded-xl bg-page border border-line space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-sectext flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-ai" />
              <span>Monthly Allowance</span>
            </span>
            <span className="font-semibold text-bodytext tabular-nums">
              {aiUsageCount} of {aiUsageLimit}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-secbg overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                usagePercent >= 100
                  ? 'bg-status-error'
                  : usagePercent >= 80
                    ? 'bg-status-warning'
                    : 'bg-brand'
              }`}
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => {
              onNavigate('growth-plan');
              if (mobile) onCloseMobile();
            }}
            className="h-8 px-2 rounded-lg bg-surface border border-line hover:border-brand/40 text-bodytext font-medium inline-flex items-center justify-center gap-1 transition-colors"
          >
            <Compass className="w-3.5 h-3.5 text-brand shrink-0" />
            <span className="truncate">Growth Plan</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('marketplace');
              if (mobile) onCloseMobile();
            }}
            className="h-8 px-2 rounded-lg bg-surface border border-line hover:border-brand/40 text-bodytext font-medium inline-flex items-center justify-center gap-1 transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-brand shrink-0" />
            <span className="truncate">Specialists</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      {!isCollapsed && (
        <aside className="hidden lg:flex w-68 shrink-0 border-r border-line flex-col overflow-hidden">
          {sidebarBody(false)}
        </aside>
      )}

      {/* Mobile & Tablet Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-brand-dark/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-elevated flex flex-col bg-surface">
            {sidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};
