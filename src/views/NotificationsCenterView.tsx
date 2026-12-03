import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Sparkles,
  FileCheck,
  FolderKanban,
  ShieldCheck,
  Info,
  ArrowRight,
} from 'lucide-react';
import type { NotificationItem } from '../types';
import { PageHeader, EmptyState } from '../components/ui';

interface Props {
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onNavigate: (view: string, extra?: any) => void;
}

export const NotificationsCenterView: React.FC<Props> = ({
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onNavigate,
}) => {
  const [filterType, setFilterType] = useState<string>('all');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = notifications.filter((n) => {
    if (filterType === 'all') return true;
    if (filterType === 'unread') return !n.read;
    return n.type === filterType;
  });

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'ai':
        return <Sparkles className="w-4 h-4 text-ai" />;
      case 'hiring':
        return <FileCheck className="w-4 h-4 text-brand" />;
      case 'project':
        return <FolderKanban className="w-4 h-4 text-verify" />;
      case 'verification':
        return <ShieldCheck className="w-4 h-4 text-status-warning" />;
      default:
        return <Info className="w-4 h-4 text-sectext" />;
    }
  };

  const markAllRead = () => {
    if (onMarkAllNotificationsRead) {
      onMarkAllNotificationsRead();
    } else {
      notifications.forEach((n) => onMarkNotificationRead(n.id));
    }
  };

  return (
    <div data-screen-id="NOTIF-01" className="max-w-4xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        subtitle="Stay up to date on AI suggestions, hiring agreements, and project files."
        screenId="NOTIF-01"
        actions={
          unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              id="mark-all-read-btn"
              className="px-4 h-9 text-xs font-semibold text-brand bg-status-infotint hover:bg-brand/15 rounded-lg inline-flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark all read ({unreadCount})</span>
            </button>
          )
        }
      />

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {[
          { id: 'all', label: `All (${notifications.length})` },
          { id: 'unread', label: `Unread (${unreadCount})` },
          { id: 'ai', label: 'AI Advisor' },
          { id: 'hiring', label: 'Hiring' },
          { id: 'project', label: 'Projects' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterType(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
              filterType === tab.id
                ? 'bg-brand text-white'
                : 'bg-surface border border-line text-sectext hover:text-bodytext'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Stream */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title="You’re all caught up"
          description="There are no notifications in this category right now."
        />
      ) : (
        <div className="bg-surface rounded-xl border border-line divide-y divide-line overflow-hidden shadow-subtle">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onMarkNotificationRead(item.id);
                if (item.link) onNavigate(item.link);
              }}
              className={`w-full text-left p-4 sm:px-5 transition-colors flex items-start justify-between gap-4 ${
                item.read ? 'bg-surface hover:bg-page' : 'bg-status-infotint/35 hover:bg-status-infotint/60'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="p-2 rounded-lg bg-page border border-line shrink-0 mt-0.5">
                  {getNotificationIcon(item.type)}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-sm font-semibold text-bodytext">{item.title}</strong>
                    {!item.read && <span className="w-2 h-2 rounded-full bg-brand shrink-0" />}
                  </div>
                  <p className="text-xs text-sectext leading-relaxed">{item.message}</p>
                  <span className="text-[11px] text-sectext block">{item.timestamp}</span>
                </div>
              </div>

              {item.link && (
                <span className="text-xs font-semibold text-brand inline-flex items-center gap-1 shrink-0 self-center">
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
