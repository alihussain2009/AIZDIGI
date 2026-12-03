import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Compass,
  ShoppingBag,
  FileCheck,
  FolderKanban,
  MessageSquare,
  BarChart3,
  CreditCard,
  Crown,
  Settings,
  HelpCircle,
  X,
  Users,
  ShieldCheck,
  Tag,
  AlertTriangle,
  ClipboardList,
  User,
  Briefcase,
  Award,
  Calendar,
  Star,
  Wallet,
  Scale,
  FileText,
} from 'lucide-react';
import type { UserRole } from '../types';

interface Props {
  currentRole: UserRole;
  activeView: string;
  onNavigate: (view: string) => void;
  growthActionCount: number;
  hiringRequestCount: number;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavItemConfig {
  view: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  tone?: 'brand' | 'ai' | 'verify';
  matchViews?: string[];
}

export const Sidebar: React.FC<Props> = ({
  currentRole,
  activeView,
  onNavigate,
  growthActionCount,
  hiringRequestCount,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const isBusiness = currentRole === 'business';
  const isFreelancer = currentRole === 'freelancer';
  const isAdmin = currentRole === 'admin';
  const isExpert = currentRole === 'expert';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileOpen && onCloseMobile) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileOpen]);

  const handleNavClick = (view: string) => {
    onNavigate(view);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const renderNavItem = (item: NavItemConfig) => {
    const isActive =
      activeView === item.view ||
      (item.matchViews ? item.matchViews.includes(activeView) : false);

    const activeStyle =
      item.tone === 'ai'
        ? 'bg-ai-tint text-ai font-semibold ring-1 ring-ai/20 shadow-subtle'
        : item.tone === 'verify'
        ? 'bg-verify-tint text-verify font-semibold ring-1 ring-verify/20 shadow-subtle'
        : 'bg-status-infotint text-brand font-semibold ring-1 ring-brand/20 shadow-subtle';

    return (
      <button
        key={item.view + item.label}
        type="button"
        onClick={() => handleNavClick(item.view)}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all duration-150 active:scale-[0.99] ${
          isActive
            ? activeStyle
            : 'text-sectext hover:bg-secbg hover:text-bodytext font-medium'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className="shrink-0">{item.icon}</span>
          <span className="truncate">{item.label}</span>
        </span>
        {typeof item.badge === 'number' && item.badge > 0 && (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-brand text-white tabular-nums shrink-0">
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const renderGroup = (label: string, items: NavItemConfig[], topBorder = false) => (
    <div className={topBorder ? 'pt-4 border-t border-line' : ''}>
      <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-sectext/75">
        {label}
      </div>
      <nav className="space-y-1">{items.map(renderNavItem)}</nav>
    </div>
  );

  const navContent = (
    <div className="flex flex-col h-full py-5 px-3.5 space-y-6 overflow-y-auto">
      {isBusiness && (
        <>
          <div className="px-0.5">
            <button
              type="button"
              onClick={() => handleNavClick('advisor')}
              className="w-full py-2.5 px-3.5 bg-ai hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-subtle flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98]"
              id="sidebar-ask-advisor-btn"
            >
              <Sparkles className="w-4 h-4" />
              <span>Ask Advisor</span>
            </button>
          </div>

          {renderGroup('Workspace', [
            {
              view: 'dashboard',
              label: 'Home',
              icon: <LayoutDashboard className="w-4 h-4" />,
              matchViews: ['business-profile'],
            },
            {
              view: 'advisor',
              label: 'AI Advisor',
              icon: <Sparkles className="w-4 h-4 text-ai" />,
              tone: 'ai',
              matchViews: [
                'advisor-recommendations',
                'advisor-recommendation-detail',
                'advisor-context',
                'advisor-history',
              ],
            },
            {
              view: 'growth-plan',
              label: 'Growth Plan',
              icon: <Compass className="w-4 h-4" />,
              badge: growthActionCount,
              matchViews: ['growth-plan-detail'],
            },
            {
              view: 'marketplace',
              label: 'Find professionals',
              icon: <ShoppingBag className="w-4 h-4" />,
              matchViews: ['marketplace-category', 'professional-profile', 'compare'],
            },
          ])}

          {renderGroup('Work & Progress', [
            {
              view: 'hiring',
              label: 'Hiring',
              icon: <FileCheck className="w-4 h-4" />,
              badge: hiringRequestCount,
              matchViews: ['hiring-new', 'hiring-detail', 'hiring-agreement', 'hiring-started'],
            },
            {
              view: 'project',
              label: 'Projects',
              icon: <FolderKanban className="w-4 h-4" />,
              matchViews: ['projects'],
            },
            {
              view: 'messaging',
              label: 'Messages',
              icon: <MessageSquare className="w-4 h-4" />,
            },
            {
              view: 'analytics',
              label: 'Analytics',
              icon: <BarChart3 className="w-4 h-4" />,
            },
          ])}

          {renderGroup(
            'Account',
            [
              {
                view: 'plans',
                label: 'Plans',
                icon: <CreditCard className="w-4 h-4" />,
                matchViews: ['subscription', 'checkout', 'billing'],
              },
              {
                view: 'master-plan',
                label: 'Master Plan',
                icon: <Crown className="w-4 h-4 text-amber-600" />,
              },
              {
                view: 'settings',
                label: 'Settings',
                icon: <Settings className="w-4 h-4" />,
              },
              {
                view: 'help-support',
                label: 'Help & support',
                icon: <HelpCircle className="w-4 h-4" />,
                matchViews: ['support'],
              },
            ],
            true
          )}
        </>
      )}

      {isFreelancer && (
        <>
          {renderGroup('Work', [
            {
              view: 'freelancer-dashboard',
              label: 'Home',
              icon: <LayoutDashboard className="w-4 h-4" />,
              tone: 'verify',
            },
            {
              view: 'hiring',
              label: 'Requests',
              icon: <FileCheck className="w-4 h-4" />,
              badge: hiringRequestCount,
              tone: 'verify',
              matchViews: ['pro-requests', 'hiring-detail', 'hiring-agreement'],
            },
            {
              view: 'pro-projects',
              label: 'Projects',
              icon: <FolderKanban className="w-4 h-4" />,
              tone: 'verify',
              matchViews: ['project', 'projects'],
            },
            {
              view: 'messaging',
              label: 'Messages',
              icon: <MessageSquare className="w-4 h-4" />,
              tone: 'verify',
              matchViews: ['pro-messages'],
            },
          ])}

          {renderGroup('Your Profile', [
            {
              view: 'pro-profile',
              label: 'Profile details',
              icon: <User className="w-4 h-4" />,
              tone: 'verify',
              matchViews: ['pro-onboarding', 'pro-preview'],
            },
            {
              view: 'pro-services',
              label: 'Services & pricing',
              icon: <Briefcase className="w-4 h-4" />,
              tone: 'verify',
            },
            {
              view: 'pro-portfolio',
              label: 'Portfolio',
              icon: <FolderKanban className="w-4 h-4" />,
              tone: 'verify',
            },
            {
              view: 'pro-certifications',
              label: 'Certifications',
              icon: <Award className="w-4 h-4" />,
              tone: 'verify',
            },
            {
              view: 'pro-availability',
              label: 'Availability',
              icon: <Calendar className="w-4 h-4" />,
              tone: 'verify',
            },
            {
              view: 'pro-verification',
              label: 'Verification',
              icon: <ShieldCheck className="w-4 h-4" />,
              tone: 'verify',
            },
            {
              view: 'pro-reviews',
              label: 'Client reviews',
              icon: <Star className="w-4 h-4" />,
              tone: 'verify',
            },
          ])}

          {renderGroup(
            'Account',
            [
              {
                view: 'pro-account',
                label: 'Account & fees',
                icon: <Wallet className="w-4 h-4" />,
                tone: 'verify',
              },
              {
                view: 'settings',
                label: 'Settings',
                icon: <Settings className="w-4 h-4" />,
                tone: 'verify',
                matchViews: ['pro-settings'],
              },
              {
                view: 'help-support',
                label: 'Help & support',
                icon: <HelpCircle className="w-4 h-4" />,
                tone: 'verify',
                matchViews: ['pro-support', 'support'],
              },
            ],
            true
          )}
        </>
      )}

      {isAdmin && (
        <>
          {renderGroup('Operations', [
            {
              view: 'admin-dashboard',
              label: 'Overview',
              icon: <LayoutDashboard className="w-4 h-4" />,
            },
            {
              view: 'admin-users',
              label: 'Users',
              icon: <Users className="w-4 h-4" />,
              matchViews: ['admin-user-detail'],
            },
            {
              view: 'admin-verification',
              label: 'Verification queue',
              icon: <ShieldCheck className="w-4 h-4" />,
              matchViews: ['admin-verification-detail'],
            },
          ])}

          {renderGroup('Marketplace & Commerce', [
            {
              view: 'admin-categories',
              label: 'Categories',
              icon: <Tag className="w-4 h-4" />,
            },
            {
              view: 'admin-moderation',
              label: 'Moderation',
              icon: <AlertTriangle className="w-4 h-4" />,
              matchViews: ['admin-marketplace'],
            },
            {
              view: 'admin-plans',
              label: 'Plans & billing',
              icon: <CreditCard className="w-4 h-4" />,
              matchViews: ['admin-subscriptions', 'admin-payments'],
            },
            {
              view: 'admin-master-plan',
              label: 'Master Plan leads',
              icon: <Crown className="w-4 h-4" />,
              matchViews: ['admin-master-plan-detail'],
            },
          ])}

          {renderGroup('Trust & Insights', [
            {
              view: 'admin-disputes',
              label: 'Disputes & reports',
              icon: <Scale className="w-4 h-4" />,
              matchViews: ['admin-reports'],
            },
            {
              view: 'admin-support',
              label: 'Support tickets',
              icon: <HelpCircle className="w-4 h-4" />,
            },
            {
              view: 'admin-ai',
              label: 'AI usage & safety',
              icon: <Sparkles className="w-4 h-4" />,
              matchViews: ['admin-analytics'],
            },
            {
              view: 'admin-audit',
              label: 'Audit log',
              icon: <ClipboardList className="w-4 h-4" />,
              matchViews: ['admin-staff'],
            },
          ])}
        </>
      )}

      {isExpert && (
        <>
          {renderGroup('Assigned Clients', [
            {
              view: 'expert-dashboard',
              label: 'My clients',
              icon: <Users className="w-4 h-4" />,
              matchViews: ['expert-client'],
            },
            {
              view: 'expert-messages',
              label: 'Client messages',
              icon: <MessageSquare className="w-4 h-4" />,
            },
            {
              view: 'expert-reports',
              label: 'Meetings & reports',
              icon: <FileText className="w-4 h-4" />,
              matchViews: ['expert-changes'],
            },
          ])}

          {renderGroup(
            'Account',
            [
              {
                view: 'settings',
                label: 'Settings',
                icon: <Settings className="w-4 h-4" />,
                matchViews: ['expert-settings'],
              },
              {
                view: 'help-support',
                label: 'Help & support',
                icon: <HelpCircle className="w-4 h-4" />,
                matchViews: ['expert-support'],
              },
            ],
            true
          )}
        </>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-62 shrink-0 bg-surface border-r border-line flex-col h-full overflow-hidden">
        {navContent}
      </aside>

      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-50 bg-brand-dark/50 lg:hidden"
          aria-hidden="true"
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-surface border-r border-line shadow-elevated flex flex-col lg:hidden transform transition-transform duration-200 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        <div className="h-14 px-4 border-b border-line flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="AIZDIGI"
              className="h-7 w-auto object-contain rounded"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <span className="text-base font-bold text-brand-dark tracking-tight">
              AIZDIGI
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-2 text-sectext hover:text-bodytext hover:bg-secbg rounded-lg transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">{navContent}</div>
      </div>
    </>
  );
};
