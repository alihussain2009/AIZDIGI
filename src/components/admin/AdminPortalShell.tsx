import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  UserCheck,
  Tag,
  ShieldAlert,
  Store,
  Scale,
  HelpCircle,
  Crown,
  CreditCard,
  Repeat,
  Wallet,
  BarChart3,
  Sparkles,
  ClipboardList,
  Bell,
  LogOut,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import type { NotificationItem, UserAccount } from '../../types';

interface AdminNavItem {
  view: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  matchViews?: string[];
}

interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

interface Props {
  activeView: string;
  currentAccount: UserAccount;
  notifications: NotificationItem[];
  pendingVerificationCount: number;
  onNavigate: (view: string, extra?: Record<string, unknown>) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const VIEW_METADATA: Record<string, { group: string; title: string }> = {
  'admin-dashboard': { group: 'Overview', title: 'Dashboard' },
  'admin-users': { group: 'People', title: 'Users' },
  'admin-user-detail': { group: 'People', title: 'User Detail' },
  'admin-verification': { group: 'People', title: 'Freelancer Verification' },
  'admin-verification-detail': { group: 'People', title: 'Applicant Review' },
  'admin-staff': { group: 'People', title: 'Staff Management' },
  'admin-categories': { group: 'Marketplace', title: 'Categories' },
  'admin-moderation': { group: 'Marketplace', title: 'Moderation' },
  'admin-marketplace': { group: 'Marketplace', title: 'Marketplace Activity' },
  'admin-disputes': { group: 'Operations', title: 'Reports & Disputes' },
  'admin-reports': { group: 'Operations', title: 'Reports & Disputes' },
  'admin-support': { group: 'Operations', title: 'Support' },
  'admin-master-plan': { group: 'Operations', title: 'Master Plan' },
  'admin-master-plan-detail': { group: 'Operations', title: 'Master Plan' },
  'admin-plans': { group: 'Business & Billing', title: 'Plans' },
  'admin-subscriptions': { group: 'Business & Billing', title: 'Subscriptions' },
  'admin-payments': { group: 'Business & Billing', title: 'Payments' },
  'admin-analytics': { group: 'Platform', title: 'Analytics' },
  'admin-ai': { group: 'Platform', title: 'AI Usage & Safety' },
  'admin-audit': { group: 'Platform', title: 'Audit Log' },
};

export const AdminPortalShell: React.FC<Props> = ({
  activeView,
  currentAccount,
  notifications,
  pendingVerificationCount,
  onNavigate,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onLogout,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const currentMeta = VIEW_METADATA[activeView] || {
    group: 'Admin',
    title: 'Platform Operations',
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const navGroups: AdminNavGroup[] = [
    {
      label: 'Overview',
      items: [
        {
          view: 'admin-dashboard',
          label: 'Dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
      ],
    },
    {
      label: 'People',
      items: [
        {
          view: 'admin-users',
          label: 'Users',
          icon: <Users className="w-4 h-4" />,
          matchViews: ['admin-user-detail'],
        },
        {
          view: 'admin-verification',
          label: 'Freelancer Verification',
          icon: <ShieldCheck className="w-4 h-4" />,
          badge: pendingVerificationCount,
          matchViews: ['admin-verification-detail'],
        },
        {
          view: 'admin-staff',
          label: 'Staff Management',
          icon: <UserCheck className="w-4 h-4" />,
        },
      ],
    },
    {
      label: 'Marketplace',
      items: [
        {
          view: 'admin-categories',
          label: 'Categories',
          icon: <Tag className="w-4 h-4" />,
        },
        {
          view: 'admin-moderation',
          label: 'Moderation',
          icon: <ShieldAlert className="w-4 h-4" />,
        },
        {
          view: 'admin-marketplace',
          label: 'Marketplace Activity',
          icon: <Store className="w-4 h-4" />,
        },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          view: 'admin-disputes',
          label: 'Reports & Disputes',
          icon: <Scale className="w-4 h-4" />,
          matchViews: ['admin-reports'],
        },
        {
          view: 'admin-support',
          label: 'Support',
          icon: <HelpCircle className="w-4 h-4" />,
        },
        {
          view: 'admin-master-plan',
          label: 'Master Plan',
          icon: <Crown className="w-4 h-4" />,
          matchViews: ['admin-master-plan-detail'],
        },
      ],
    },
    {
      label: 'Business & Billing',
      items: [
        {
          view: 'admin-plans',
          label: 'Plans',
          icon: <CreditCard className="w-4 h-4" />,
        },
        {
          view: 'admin-subscriptions',
          label: 'Subscriptions',
          icon: <Repeat className="w-4 h-4" />,
        },
        {
          view: 'admin-payments',
          label: 'Payments',
          icon: <Wallet className="w-4 h-4" />,
        },
      ],
    },
    {
      label: 'Platform',
      items: [
        {
          view: 'admin-analytics',
          label: 'Analytics',
          icon: <BarChart3 className="w-4 h-4" />,
        },
        {
          view: 'admin-ai',
          label: 'AI Usage & Safety',
          icon: <Sparkles className="w-4 h-4" />,
        },
        {
          view: 'admin-audit',
          label: 'Audit Log',
          icon: <ClipboardList className="w-4 h-4" />,
        },
      ],
    },
  ];

  const handleSelectNav = (view: string) => {
    onNavigate(view);
    setMobileDrawerOpen(false);
  };

  const initials = currentAccount.name
    ? currentAccount.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0])
        .join('')
        .toUpperCase()
    : 'AD';

  const renderSidebarLinks = (collapsed: boolean) => (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {navGroups.map((group) => (
        <div key={group.label}>
          {!collapsed ? (
            <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sectext/75">
              {group.label}
            </div>
          ) : (
            <div className="mx-3 mb-2 border-t border-line" />
          )}
          <nav className="space-y-0.5" aria-label={group.label}>
            {group.items.map((item) => {
              const isActive =
                activeView === item.view ||
                (item.matchViews ? item.matchViews.includes(activeView) : false);

              return (
                <button
                  key={item.view}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  onClick={() => handleSelectNav(item.view)}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-2' : 'justify-between px-3'
                  } py-2 rounded-lg text-[13px] transition-colors ${
                    isActive
                      ? 'bg-status-infotint text-brand font-semibold'
                      : 'text-sectext hover:text-bodytext hover:bg-secbg/70 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="shrink-0 relative">
                      {item.icon}
                      {collapsed && typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 w-2 h-2 rounded-full bg-brand" />
                      )}
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-brand text-white tabular-nums shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      ))}
    </div>
  );

  return (
    <div className="h-screen bg-page flex font-sans overflow-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-surface border-r border-line transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
        aria-label="Admin navigation"
      >
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-line flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelectNav('admin-dashboard')}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <img
              src="/logo.jpg"
              alt="AIZDIGI"
              className="h-8 w-8 rounded-lg object-cover border border-line shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold text-brand-dark tracking-tight leading-none">
                  AIZDIGI
                </div>
                <div className="text-[11px] font-medium text-sectext mt-1 truncate">
                  Admin Console
                </div>
              </div>
            )}
          </button>
        </div>

        {renderSidebarLinks(sidebarCollapsed)}

        {/* Sidebar Collapse Footer */}
        <div className="p-3 border-t border-line shrink-0">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className={`w-full flex items-center ${
              sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2 text-xs font-medium text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors`}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {!sidebarCollapsed && <span>Collapse sidebar</span>}
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" />
            ) : (
              <PanelLeftClose className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-brand-dark/45 backdrop-blur-[2px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-surface h-full shadow-elevated flex flex-col z-10 border-r border-line">
            <div className="h-16 px-4 border-b border-line flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.jpg"
                  alt="AIZDIGI"
                  className="h-8 w-8 rounded-lg object-cover border border-line"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <div>
                  <div className="text-sm font-bold text-brand-dark leading-none">AIZDIGI</div>
                  <div className="text-[11px] font-medium text-sectext mt-1">Admin Console</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks(false)}
          </aside>
        </div>
      )}

      {/* Right Column: Top Header + Main Scrollable Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-surface border-b border-line px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0 z-30">
          {/* Left: Mobile Menu Toggle + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 -ml-1.5 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
              <button
                type="button"
                onClick={() => onNavigate('admin-dashboard')}
                className="text-sectext hover:text-bodytext font-medium hidden sm:inline truncate transition-colors"
              >
                Admin
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-sectext/60 hidden sm:inline shrink-0" />
              <span className="text-sectext hidden md:inline truncate">{currentMeta.group}</span>
              <ChevronRight className="w-3.5 h-3.5 text-sectext/60 hidden md:inline shrink-0" />
              <span className="font-semibold text-bodytext truncate">{currentMeta.title}</span>
            </nav>
          </div>

          {/* Right: Notifications & Admin Account */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Notifications Popover */}
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => {
                  setShowNotifications((prev) => !prev);
                  setShowProfileMenu(false);
                }}
                className="p-2 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors relative active:scale-[0.97]"
                aria-label="Notifications"
                aria-expanded={showNotifications}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-status-error text-white text-[10px] font-semibold rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-surface rounded-xl border border-line shadow-elevated z-50 overflow-hidden animate-popover-in">
                  <div className="px-4 py-3 border-b border-line flex items-center justify-between bg-page">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-bodytext">Notifications</h4>
                      {unreadCount > 0 && (
                        <span className="text-xs font-medium text-brand bg-status-infotint px-2 py-0.5 rounded-full tabular-nums">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllNotificationsRead}
                        className="text-xs text-brand hover:underline font-medium"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-line max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-sectext py-8 text-center">
                        No operational notifications right now.
                      </p>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            onMarkNotificationRead(n.id);
                            setShowNotifications(false);
                          }}
                          className={`w-full text-left px-4 py-3 text-xs transition-colors block ${
                            n.read ? 'bg-surface hover:bg-secbg/60' : 'bg-status-infotint/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="font-semibold text-bodytext truncate">{n.title}</span>
                            <span className="text-[11px] text-sectext shrink-0">{n.timestamp}</span>
                          </div>
                          <p className="text-sectext line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Admin Account Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu((prev) => !prev);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-lg hover:bg-secbg border border-transparent hover:border-line transition-colors active:scale-[0.98]"
                aria-label="Admin account menu"
                aria-expanded={showProfileMenu}
              >
                <div className="w-8 h-8 rounded-full bg-brand-dark text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold text-bodytext max-w-[130px] truncate">
                    {currentAccount.name}
                  </div>
                  <div className="text-[11px] text-sectext">Operations Admin</div>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-sectext hidden sm:block transition-transform duration-150 ${
                    showProfileMenu ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 top-full mt-2 w-60 bg-surface rounded-xl border border-line shadow-elevated py-1.5 z-50 text-xs animate-popover-in">
                  <div className="px-4 py-3 border-b border-line bg-page">
                    <p className="font-semibold text-bodytext truncate">{currentAccount.name}</p>
                    <p className="text-sectext truncate mt-0.5">{currentAccount.email}</p>
                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-status-infotint text-brand">
                      Admin Role
                    </span>
                  </div>
                  <div className="py-1 border-b border-line">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('admin-staff');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-bodytext hover:bg-secbg flex items-center gap-2.5"
                    >
                      <UserCheck className="w-4 h-4 text-sectext" />
                      <span>Staff management</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('admin-audit');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-bodytext hover:bg-secbg flex items-center gap-2.5"
                    >
                      <ClipboardList className="w-4 h-4 text-sectext" />
                      <span>Audit log</span>
                    </button>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        onLogout();
                      }}
                      className="w-full text-left px-4 py-2 text-status-error hover:bg-status-errortint flex items-center gap-2.5 font-medium"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div key={activeView} className="max-w-7xl mx-auto animate-fade-slide-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
