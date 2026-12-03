import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Bell,
  Search,
  Settings,
  HelpCircle,
  Building2,
  LogOut,
  ChevronDown,
  Menu,
  X,
  CreditCard,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import type { UserRole, NotificationItem, UserAccount, SubscriptionPlanId } from '../types';
import { PLAN_ENTITLEMENTS } from '../data/mockData';

interface Props {
  currentRole: UserRole;
  currentAccount?: UserAccount;
  subscriptionPlan?: SubscriptionPlanId;
  aiUsageCount?: number;
  aiUsageLimit?: number;
  activeView: string;
  onNavigate: (view: string, extra?: any) => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onLogout?: () => void;
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
}

export const Header: React.FC<Props> = ({
  currentRole,
  currentAccount,
  subscriptionPlan = 'free',
  aiUsageCount = 4,
  aiUsageLimit = 10,
  activeView,
  onNavigate,
  notifications,
  onMarkNotificationRead,
  onLogout,
  onToggleMobileMenu,
  isMobileMenuOpen = false,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('marketplace', { query: searchQuery.trim() });
      setShowMobileSearch(false);
    }
  };

  const getHomeView = () => {
    switch (currentRole) {
      case 'freelancer':
        return 'freelancer-dashboard';
      case 'admin':
        return 'admin-dashboard';
      case 'expert':
        return 'expert-dashboard';
      default:
        return 'dashboard';
    }
  };

  const getUserName = () => {
    if (currentAccount?.name) return currentAccount.name;
    switch (currentRole) {
      case 'business':
        return 'Ali Hussain';
      case 'freelancer':
        return 'Priya Sharma';
      case 'admin':
        return 'Platform Operations';
      case 'expert':
        return 'Dr. Ramesh Nair';
      default:
        return 'Account';
    }
  };

  const getRoleLabel = () => {
    if (currentAccount?.title) return currentAccount.title;
    switch (currentRole) {
      case 'business':
        return 'Business Owner';
      case 'freelancer':
        return 'Verified Freelancer';
      case 'admin':
        return 'Operations Admin';
      case 'expert':
        return 'Growth Expert';
      default:
        return 'Member';
    }
  };

  const getAccountSubLabel = () => {
    if (currentRole === 'business') return currentAccount?.businessName || 'New Business Workspace';
    if (currentRole === 'freelancer') return currentAccount?.headline || 'Freelancer Workspace';
    if (currentRole === 'expert') return 'Assigned Client Advisor';
    return 'Staff Operations';
  };

  const getUserInitials = () => {
    const name = getUserName();
    const parts = name.trim().split(/\s+/);
    return parts.length > 1
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  };

  return (
    <header className="shrink-0 z-40 bg-surface border-b border-line px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-5 relative">
      {/* Left: Mobile Menu & Brand */}
      <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 -ml-1 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          id="mobile-nav-toggle-btn"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate(getHomeView())}
          className="flex items-center gap-2.5 text-left group"
          id="global-brand-logo-btn"
        >
          <img
            src="/logo.jpg"
            alt="AIZDIGI"
            className="h-7 sm:h-8 w-auto object-contain rounded"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <div className="flex flex-col">
            <span className="text-base sm:text-lg font-bold text-brand-dark tracking-tight leading-none group-hover:text-brand transition-colors">
              AIZDIGI
            </span>
            <span className="hidden sm:inline text-[11px] text-sectext font-medium mt-0.5">
              {currentRole === 'freelancer'
                ? 'Freelancer Workspace'
                : currentRole === 'admin'
                ? 'Operations'
                : currentRole === 'expert'
                ? 'Expert Workspace'
                : 'Business Workspace'}
            </span>
          </div>
        </button>
      </div>

      {/* Center: Context-Scoped Global Search (Business Discovery) */}
      {currentRole === 'business' ? (
        <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-sm lg:max-w-md relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext pointer-events-none" />
          <input
            type="search"
            placeholder="Search freelancers, skills, or services..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 text-sm bg-page border border-lineinput/50 rounded-lg focus:outline-none focus:border-brand text-bodytext placeholder:text-sectext/80 transition-colors"
            id="global-search-input"
          />
        </form>
      ) : (
        <div className="hidden md:block flex-1" />
      )}

      {/* Right: Primary Controls & Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {currentRole === 'business' && (
          <button
            type="button"
            onClick={() => setShowMobileSearch((prev) => !prev)}
            className="md:hidden p-2 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="Search marketplace"
          >
            <Search className="w-4 h-4" />
          </button>
        )}

        {currentRole === 'business' && (
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-semibold rounded-lg transition-colors ${
              activeView.startsWith('advisor')
                ? 'bg-ai text-white'
                : 'bg-brand hover:bg-brand-hover active:bg-brand-active text-white'
            }`}
            id="header-ask-advisor-btn"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask AI Advisor</span>
          </button>
        )}

        {currentRole === 'business' && (
          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="hidden xl:inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium text-brand bg-status-infotint hover:bg-brand/15 rounded-lg border border-brand/20 transition-colors tabular-nums"
            title="View your plan and monthly AI allowance"
            id="header-plan-chip-btn"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>
              {PLAN_ENTITLEMENTS[subscriptionPlan]?.name || 'Free Plan'} ({aiUsageCount}/{aiUsageLimit})
            </span>
          </button>
        )}

        {(currentRole === 'business' || currentRole === 'freelancer' || currentRole === 'expert') && (
          <button
            type="button"
            onClick={() => onNavigate('messaging')}
            className="lg:hidden p-2 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="Messages"
            id="header-mobile-messages-btn"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate('help-support')}
          className="hidden sm:flex p-2 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors min-w-[40px] min-h-[40px] items-center justify-center"
          title="Help & Support"
          aria-label="Help & Support"
          id="header-help-shortcut-btn"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Notifications Popover */}
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowProfileMenu(false);
            }}
            className="p-2 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors relative min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="Notifications"
            id="header-notifications-btn"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-status-error text-white text-[10px] font-semibold rounded-full flex items-center justify-center tabular-nums">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <div
            aria-hidden={!showNotifications}
            className={`absolute right-0 top-full mt-2 w-80 sm:w-96 bg-surface rounded-xl border border-line shadow-elevated z-50 overflow-hidden transition-all duration-150 origin-top-right ${
              showNotifications
                ? 'opacity-100 translate-y-0 scale-100 visible pointer-events-auto'
                : 'opacity-0 -translate-y-1 scale-[0.98] invisible pointer-events-none'
            }`}
          >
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
                    onClick={() => notifications.forEach((n) => onMarkNotificationRead(n.id))}
                    className="text-xs text-brand hover:underline font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="divide-y divide-line max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-sm text-sectext py-8 text-center">You have no notifications.</p>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <button
                      type="button"
                      key={n.id}
                      onClick={() => {
                        onMarkNotificationRead(n.id);
                        if (n.link) onNavigate(n.link);
                        setShowNotifications(false);
                      }}
                      className={`w-full text-left px-4 py-3 text-xs transition-colors block ${
                        n.read ? 'bg-surface hover:bg-secbg/60' : 'bg-status-infotint/40 hover:bg-status-infotint/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-semibold text-bodytext truncate">{n.title}</span>
                        <span className="text-xs text-sectext shrink-0">{n.timestamp}</span>
                      </div>
                      <p className="text-sectext leading-relaxed line-clamp-2">{n.message}</p>
                    </button>
                  ))
                )}
              </div>

              <div className="px-4 py-2.5 border-t border-line bg-page text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    onNavigate('notifications');
                  }}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  View all notifications
                </button>
              </div>
            </div>
        </div>

        {/* Account Menu (No public role switcher) */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu((prev) => !prev);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 p-1 rounded-lg hover:bg-secbg transition-colors min-h-[40px]"
            aria-label="Account menu"
            id="header-profile-menu-btn"
          >
            <div className="w-8 h-8 rounded-full bg-brand-dark text-white font-semibold text-xs flex items-center justify-center shrink-0">
              {getUserInitials()}
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-sectext hidden sm:block" />
          </button>

          <div
            aria-hidden={!showProfileMenu}
            className={`absolute right-0 top-full mt-2 w-64 bg-surface rounded-xl border border-line shadow-elevated py-1.5 z-50 text-sm transition-all duration-150 origin-top-right ${
              showProfileMenu
                ? 'opacity-100 translate-y-0 scale-100 visible pointer-events-auto'
                : 'opacity-0 -translate-y-1 scale-[0.98] invisible pointer-events-none'
            }`}
          >
              <div className="px-4 py-3 border-b border-line bg-page">
                <p className="font-semibold text-bodytext truncate">{getUserName()}</p>
                <p className="text-xs font-medium text-brand mt-0.5">{getRoleLabel()}</p>
                <p className="text-xs text-sectext truncate mt-0.5">{getAccountSubLabel()}</p>
              </div>

              <div className="py-1 border-b border-line">
                {currentRole === 'business' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('onboarding');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-bodytext hover:bg-secbg flex items-center gap-2.5"
                    >
                      <Building2 className="w-4 h-4 text-sectext" />
                      <span>Business profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('plans');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-bodytext hover:bg-secbg flex items-center gap-2.5"
                    >
                      <CreditCard className="w-4 h-4 text-sectext" />
                      <span>Plans & billing</span>
                    </button>
                  </>
                )}

                {currentRole === 'freelancer' && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('pro-profile');
                      setShowProfileMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-bodytext hover:bg-secbg flex items-center gap-2.5"
                  >
                    <UserCheck className="w-4 h-4 text-sectext" />
                    <span>My freelancer profile</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings');
                    setShowProfileMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-bodytext hover:bg-secbg flex items-center gap-2.5"
                >
                  <Settings className="w-4 h-4 text-sectext" />
                  <span>Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('help-support');
                    setShowProfileMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-bodytext hover:bg-secbg flex items-center gap-2.5"
                >
                  <HelpCircle className="w-4 h-4 text-sectext" />
                  <span>Help & support</span>
                </button>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    if (onLogout) {
                      onLogout();
                    } else {
                      onNavigate('landing');
                    }
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-status-error hover:bg-status-errortint flex items-center gap-2.5 font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
        </div>
      </div>

      {/* Expandable Mobile Search Strip */}
      {showMobileSearch && currentRole === 'business' && (
        <form
          onSubmit={handleSearchSubmit}
          className="absolute inset-x-0 top-full bg-surface border-b border-line p-3 flex items-center gap-2 md:hidden shadow-card z-30"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sectext" />
            <input
              type="search"
              autoFocus
              placeholder="Search freelancers or services..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3 text-sm bg-page border border-lineinput/50 rounded-lg focus:outline-none focus:border-brand"
            />
          </div>
          <button
            type="submit"
            className="px-4 h-10 text-xs font-semibold text-white bg-brand rounded-lg shrink-0"
          >
            Search
          </button>
        </form>
      )}
    </header>
  );
};
