// AIZDIGI Stable Screen ID & Route Registry
// Aligned with AIZDIGI Website Structure & Navigation Specification v1.0 and Functional Specification v1.0

import type { UserRole } from '../types';

export interface RouteMatch {
  screenId: string;
  role: UserRole | 'any' | 'public';
  path: string;
  params: Record<string, string>;
  view: string;
}

export const SCREEN_MAP: Record<string, { route: string; role: UserRole | 'any' | 'public'; view: string }> = {
  // Public Website
  'PUB-01': { route: '/', role: 'public', view: 'landing' },
  'PUB-02': { route: '/services', role: 'public', view: 'services' },
  'PUB-03': { route: '/services/:slug', role: 'public', view: 'service-detail' },
  'PUB-04': { route: '/pricing', role: 'public', view: 'pricing' },
  'PUB-05': { route: '/for-professionals', role: 'public', view: 'for-professionals' },
  'MASTER-01': { route: '/master-plan', role: 'public', view: 'master-plan-public' },
  'PUB-06': { route: '/terms', role: 'public', view: 'legal' },

  // Auth & System Screens
  'AUTH-01': { route: '/register', role: 'public', view: 'register' },
  'AUTH-03': { route: '/login', role: 'public', view: 'login' },
  'AUTH-04': { route: '/forgot-password', role: 'public', view: 'forgot-password' },
  'AUTH-05': { route: '/reset-password', role: 'public', view: 'reset-password' },
  'AUTH-06': { route: '/auth/google', role: 'public', view: 'google-auth' },
  'AUTH-07': { route: '/invite/:token', role: 'public', view: 'staff-invite' },
  'AUTH-08': { route: '/account/status', role: 'any', view: 'account-status' },

  'SYS-01': { route: '/404', role: 'any', view: 'not-found' },
  'SYS-02': { route: '/403', role: 'any', view: 'access-denied' },
  'SYS-03': { route: '/503', role: 'any', view: 'service-unavailable' },

  // Business Surface (/app)
  'BUS-01': { route: '/app/onboarding', role: 'business', view: 'onboarding' },
  'BUS-02': { route: '/app/onboarding/complete', role: 'business', view: 'onboarding-complete' },
  'BUS-03': { route: '/app', role: 'business', view: 'dashboard' },
  'BUS-04': { route: '/app/business', role: 'business', view: 'business-profile' },
  'AI-01': { route: '/app/advisor', role: 'business', view: 'advisor' },
  'AI-02': { route: '/app/advisor/recommendations', role: 'business', view: 'advisor-recommendations' },
  'AI-03': { route: '/app/advisor/recommendations/:id', role: 'business', view: 'advisor-recommendation-detail' },
  'AI-04': { route: '/app/advisor/context', role: 'business', view: 'advisor-context' },
  'AI-05': { route: '/app/advisor/history', role: 'business', view: 'advisor-history' },
  'GROW-01': { route: '/app/growth-plan', role: 'business', view: 'growth-plan' },
  'GROW-02': { route: '/app/growth-plan/:id', role: 'business', view: 'growth-plan-detail' },
  'MARKET-01': { route: '/app/marketplace', role: 'business', view: 'marketplace' },
  'MARKET-02': { route: '/app/marketplace/:category', role: 'business', view: 'marketplace-category' },
  'MARKET-03': { route: '/app/professionals/:id', role: 'business', view: 'professional-profile' },
  'MARKET-04': { route: '/app/compare', role: 'business', view: 'compare' },
  'HIRE-01': { route: '/app/hiring/new', role: 'business', view: 'hiring-new' },
  'HIRE-02': { route: '/app/hiring', role: 'business', view: 'hiring' },
  'HIRE-03': { route: '/app/hiring/:id', role: 'business', view: 'hiring-detail' },
  'HIRE-04': { route: '/app/hiring/:id/agreement', role: 'business', view: 'hiring-agreement' },
  'HIRE-05': { route: '/app/hiring/:id/started', role: 'business', view: 'hiring-started' },
  'PROJ-01': { route: '/app/projects', role: 'business', view: 'projects' },
  'PROJ-02': { route: '/app/projects/:id', role: 'business', view: 'project' },
  'MSG-01': { route: '/app/messages', role: 'business', view: 'messaging' },
  'NOTIF-01': { route: '/app/notifications', role: 'business', view: 'notifications' },
  'ANL-01': { route: '/app/analytics', role: 'business', view: 'analytics' },
  'PLAN-01': { route: '/app/plans', role: 'business', view: 'plans' },
  'PLAN-02': { route: '/app/subscription', role: 'business', view: 'subscription' },
  'PLAN-03': { route: '/app/subscription/checkout', role: 'business', view: 'checkout' },
  'PLAN-04': { route: '/app/billing', role: 'business', view: 'billing' },
  'MASTER-02': { route: '/app/master-plan', role: 'business', view: 'master-plan' },
  'SET-01': { route: '/app/settings', role: 'business', view: 'settings' },
  'SUP-01': { route: '/app/support', role: 'business', view: 'support' },

  // Freelancer Surface (/pro)
  'FREE-01': { route: '/pro/onboarding', role: 'freelancer', view: 'pro-onboarding' },
  'FREE-02': { route: '/pro', role: 'freelancer', view: 'freelancer-dashboard' },
  'FREE-03': { route: '/pro/profile', role: 'freelancer', view: 'pro-profile' },
  'FREE-04': { route: '/pro/services', role: 'freelancer', view: 'pro-services' },
  'FREE-05': { route: '/pro/portfolio', role: 'freelancer', view: 'pro-portfolio' },
  'FREE-06': { route: '/pro/certifications', role: 'freelancer', view: 'pro-certifications' },
  'FREE-07': { route: '/pro/availability', role: 'freelancer', view: 'pro-availability' },
  'FREE-08': { route: '/pro/verification', role: 'freelancer', view: 'pro-verification' },
  'FREE-09': { route: '/pro/preview', role: 'freelancer', view: 'pro-preview' },
  'FREE-10': { route: '/pro/reviews', role: 'freelancer', view: 'pro-reviews' },
  'PRO-REQ': { route: '/pro/requests', role: 'freelancer', view: 'pro-requests' },
  'PRO-PROJ': { route: '/pro/projects', role: 'freelancer', view: 'pro-projects' },
  'PRO-MSG': { route: '/pro/messages', role: 'freelancer', view: 'pro-messages' },
  'PLAN-05': { route: '/pro/account', role: 'freelancer', view: 'pro-account' },
  'PRO-SET': { route: '/pro/settings', role: 'freelancer', view: 'pro-settings' },
  'PRO-SUP': { route: '/pro/support', role: 'freelancer', view: 'pro-support' },

  // Admin Surface (/admin)
  'ADMIN-01': { route: '/admin', role: 'admin', view: 'admin-dashboard' },
  'ADMIN-02': { route: '/admin/users', role: 'admin', view: 'admin-users' },
  'ADMIN-03': { route: '/admin/users/:id', role: 'admin', view: 'admin-user-detail' },
  'ADMIN-04': { route: '/admin/verification', role: 'admin', view: 'admin-verification' },
  'ADMIN-05': { route: '/admin/verification/:id', role: 'admin', view: 'admin-verification-detail' },
  'ADMIN-06': { route: '/admin/categories', role: 'admin', view: 'admin-categories' },
  'ADMIN-07': { route: '/admin/moderation', role: 'admin', view: 'admin-moderation' },
  'ADMIN-08': { route: '/admin/plans', role: 'admin', view: 'admin-plans' },
  'ADMIN-09': { route: '/admin/subscriptions', role: 'admin', view: 'admin-subscriptions' },
  'ADMIN-10': { route: '/admin/payments', role: 'admin', view: 'admin-payments' },
  'ADMIN-11': { route: '/admin/marketplace', role: 'admin', view: 'admin-marketplace' },
  'ADMIN-12': { route: '/admin/reports', role: 'admin', view: 'admin-reports' },
  'ADMIN-13': { route: '/admin/disputes', role: 'admin', view: 'admin-disputes' },
  'ADMIN-14': { route: '/admin/support', role: 'admin', view: 'admin-support' },
  'ADMIN-15': { route: '/admin/analytics', role: 'admin', view: 'admin-analytics' },
  'ADMIN-16': { route: '/admin/ai', role: 'admin', view: 'admin-ai' },
  'ADMIN-17': { route: '/admin/audit', role: 'admin', view: 'admin-audit' },
  'ADMIN-18': { route: '/admin/staff', role: 'admin', view: 'admin-staff' },
  'ADMIN-19': { route: '/admin/master-plan', role: 'admin', view: 'admin-master-plan' },
  'ADMIN-20': { route: '/admin/master-plan/:id', role: 'admin', view: 'admin-master-plan-detail' },

  // Expert Surface (/expert)
  'EXP-01': { route: '/expert', role: 'expert', view: 'expert-dashboard' },
  'EXP-02': { route: '/expert/clients/:id', role: 'expert', view: 'expert-client' },
  'EXP-03': { route: '/expert/clients/:id/reports', role: 'expert', view: 'expert-reports' },
  'EXP-04': { route: '/expert/clients/:id/changes', role: 'expert', view: 'expert-changes' },
  'EXP-MSG': { route: '/expert/messages', role: 'expert', view: 'expert-messages' },
  'EXP-SET': { route: '/expert/settings', role: 'expert', view: 'expert-settings' },
  'EXP-SUP': { route: '/expert/support', role: 'expert', view: 'expert-support' },
};

export interface ResolvedRoute {
  view: string;
  screenId: string;
  role: UserRole | 'any' | 'public';
  params: Record<string, string>;
}

export function getPathForView(view: string, params?: Record<string, string>, currentRole?: UserRole): string {
  if (view === 'help-support' || view === 'support') {
    if (currentRole === 'freelancer') return '/pro/support';
    if (currentRole === 'admin') return '/admin/support';
    if (currentRole === 'expert') return '/expert/support';
    return '/app/support';
  }
  if (view === 'settings') {
    if (currentRole === 'freelancer') return '/pro/settings';
    if (currentRole === 'expert') return '/expert/settings';
    return '/app/settings';
  }
  if (view === 'messaging') {
    if (currentRole === 'freelancer') return '/pro/messages';
    if (currentRole === 'expert') return '/expert/messages';
    return '/app/messages';
  }
  if (view === 'hiring') {
    if (currentRole === 'freelancer') return '/pro/requests';
    return '/app/hiring';
  }
  if (view === 'project' || view === 'projects') {
    if (currentRole === 'freelancer') return '/pro/projects';
    if (params?.id) {
      return `/app/projects/${encodeURIComponent(params.id)}`;
    }
    return '/app/projects';
  }

  for (const item of Object.values(SCREEN_MAP)) {
    if (item.view === view) {
      let p = item.route;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          p = p.replace(`:${k}`, encodeURIComponent(v));
        }
      }
      p = p.replace(/:[a-zA-Z0-9_]+/g, '');
      return p;
    }
  }
  return '/';
}

export function getViewForPath(path: string): ResolvedRoute {
  const cleanPath = path.split('?')[0].replace(/\/+$/, '') || '/';

  for (const [screenId, item] of Object.entries(SCREEN_MAP)) {
    const routePattern = item.route.replace(/:([a-zA-Z0-9_]+)/g, '(?<$1>[^/]+)');
    const regex = new RegExp(`^${routePattern}$`);
    const match = cleanPath.match(regex);
    if (match) {
      return {
        view: item.view,
        screenId,
        role: item.role,
        params: match.groups || {},
      };
    }
  }

  if (cleanPath === '/expert') {
    return { view: 'expert-dashboard', screenId: 'EXP-01', role: 'expert', params: {} };
  }
  if (cleanPath === '/admin') {
    return { view: 'admin-dashboard', screenId: 'ADMIN-01', role: 'admin', params: {} };
  }
  if (cleanPath === '/pro') {
    return { view: 'freelancer-dashboard', screenId: 'FREE-02', role: 'freelancer', params: {} };
  }
  if (cleanPath === '/app') {
    return { view: 'dashboard', screenId: 'BUS-03', role: 'business', params: {} };
  }
  if (cleanPath === '/') {
    return { view: 'landing', screenId: 'PUB-01', role: 'public', params: {} };
  }

  return { view: 'not-found', screenId: 'SYS-01', role: 'any', params: {} };
}
