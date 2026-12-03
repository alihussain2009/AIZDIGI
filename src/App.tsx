import { Suspense, lazy, useState, useEffect } from 'react';
import type {
  AdminAuditLog,
  AdminBillingOverview,
  AdminMasterPlanOverview,
  AdminStats,
  AdminUserSummary,
  AdvisorGuidanceResponse,
  BusinessAnalyticsSummary,
  BusinessBillingSummary,
  BusinessMasterPlanData,
  BusinessProfile,
  AIRecommendation,
  ConversationSummary,
  DisputeCase,
  ExpertAssignedClient,
  ExpertMeetingReport,
  ExpertScopeChange,
  GrowthAction,
  FreelancerProfile,
  HiringRequest,
  KPIMetric,
  ModerationFlagItem,
  NotificationPreferences,
  Project,
  Message,
  NotificationItem,
  ServiceCategory,
  HiringProposalVersion,
  SupportTicket,
  UserAccount,
  SubscriptionPlanId,
} from './types';
import {
  serviceCategories as initialCategories,
  PLAN_ENTITLEMENTS,
} from './data/mockData';
import { apiClient, type AuthSessionResponse } from './services/apiClient';
import { getViewForPath, getPathForView, type ResolvedRoute } from './utils/router';

import {
  LayoutDashboard,
  Sparkles,
  Compass,
  ShoppingBag,
  Menu,
  FileCheck,
  FolderKanban,
  BarChart3,
  CreditCard,
  Crown,
  Settings,
  HelpCircle,
  MessageSquare,
  Inbox,
  User,
  Wallet,
  X,
} from 'lucide-react';

import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { PublicLayout } from './components/PublicLayout';
import { AdminPortalShell } from './components/admin/AdminPortalShell';

import { PublicLandingView } from './views/PublicLandingView';
import { PublicPagesView } from './views/PublicPagesView';
import { OnboardingView } from './views/OnboardingView';
import { DashboardView } from './views/DashboardView';
const AdvisorView = lazy(() =>
  import('./views/AdvisorView').then((m) => ({ default: m.AdvisorView }))
);
import { GrowthPlanView } from './views/GrowthPlanView';
import { MarketplaceView } from './views/MarketplaceView';
import { HiringView } from './views/HiringView';
import { ProjectView } from './views/ProjectView';
import { MessagingView } from './views/MessagingView';
import { AnalyticsView } from './views/AnalyticsView';
import { PlansView } from './views/PlansView';
import { MasterPlanView } from './views/MasterPlanView';
import { FreelancerDashboardView } from './views/FreelancerDashboardView';
import { AdminDashboardView } from './views/AdminDashboardView';
import { ExpertWorkspaceView } from './views/ExpertWorkspaceView';
import { SettingsView } from './views/SettingsView';
import { HelpSupportView } from './views/HelpSupportView';
import { AuthSystemModal } from './views/AuthSystemModal';
import { AccessDeniedView } from './views/AccessDeniedView';
import { NotFoundView } from './views/NotFoundView';
import { NotificationsCenterView } from './views/NotificationsCenterView';
import { SystemStatusView } from './views/SystemStatusView';

type AuthScreenMode =
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'google-auth'
  | 'staff-invite';

const isAuthScreen = (view: string): view is AuthScreenMode =>
  view === 'login' ||
  view === 'register' ||
  view === 'forgot-password' ||
  view === 'reset-password' ||
  view === 'google-auth' ||
  view === 'staff-invite';

const isPublicPage = (
  view: string
): view is
  | 'services'
  | 'service-detail'
  | 'pricing'
  | 'for-professionals'
  | 'master-plan-public'
  | 'legal' =>
  view === 'services' ||
  view === 'service-detail' ||
  view === 'pricing' ||
  view === 'for-professionals' ||
  view === 'master-plan-public' ||
  view === 'legal';

const GUEST_ACCOUNT: UserAccount = {
  id: '',
  name: 'Guest',
  email: '',
  role: 'guest',
  title: 'Visitor',
};

const EMPTY_BUSINESS_PROFILE: BusinessProfile = {
  id: '',
  name: '',
  industry: '',
  type: '',
  stage: 'Early Stage',
  location: '',
  targetAudience: '',
  goals: [],
  monthlyBudget: '',
  currentPresence: 'None',
  websiteUrl: '',
  socialMediaStatus: '',
  marketingActivities: [],
  teamSize: '',
  primaryChallenges: [],
  completeness: 0,
  onboardingStep: 1,
  onboardingCompleted: false,
  onboardingCompletedAt: null,
};

const EMPTY_FREELANCER_PROFILE: FreelancerProfile = {
  id: '',
  name: 'Freelancer',
  headline: '',
  avatar:
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
  categories: [],
  skills: [],
  experienceYears: 0,
  location: '',
  availability: 'Available now',
  pricingModel: 'Project',
  startingPrice: 0,
  verificationStatus: 'Pending',
  verifiedBadges: { identity: false, workSamples: false, certifications: false },
  certifications: [],
  portfolio: [],
  rating: 0,
  reviewCount: 0,
  bio: '',
};

const ADVISOR_STORAGE_PREFIX = 'aizdigi_advisor_sessions_';

function clearAdvisorSessionStorage(keepAccountId?: string) {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(ADVISOR_STORAGE_PREFIX)) {
        if (!keepAccountId || !k.includes(`_${keepAccountId}_`)) {
          keysToRemove.push(k);
        }
      }
    }
    for (const key of keysToRemove) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore restricted storage environments safely
  }
}

export function App() {
  // Real authenticated session restored from /api/v1/auth/me (never auto-authenticated from mocks)
  const [currentAccount, setCurrentAccount] = useState<UserAccount>(GUEST_ACCOUNT);
  const [isAuthInitializing, setIsAuthInitializing] = useState<boolean>(true);
  const currentRole = currentAccount.role;

  // Authoritative route state
  const [routeState, setRouteState] = useState<ResolvedRoute>(() => {
    return getViewForPath(window.location.pathname);
  });
  const activeView = routeState.view;

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(undefined);
  const [marketplaceSearchQuery, setMarketplaceSearchQuery] = useState<string>('');
  const [selectedFreelancerForHiring, setSelectedFreelancerForHiring] =
    useState<FreelancerProfile | null>(null);

  // Subscription plan & AI allowance state
  const [subscriptionPlan, setSubscriptionPlan] = useState<SubscriptionPlanId>('free');
  const [aiUsageCount, setAiUsageCount] = useState<number>(0);
  const [aiUsageLimit, setAiUsageLimit] = useState<number>(
    PLAN_ENTITLEMENTS[subscriptionPlan]?.aiUsageLimit || 10
  );

  // Overlay auth modal state when opened from inside app (e.g. AccessDenied)
  const [authModalMode, setAuthModalMode] = useState<AuthScreenMode | null>(null);

  // Workspace Master State (synced from MySQL APIs)
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile>(EMPTY_BUSINESS_PROFILE);
  const [categories, setCategories] = useState<ServiceCategory[]>(initialCategories);
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [advisorGuidance, setAdvisorGuidance] = useState<AdvisorGuidanceResponse | null>(null);
  const [growthActions, setGrowthActions] = useState<GrowthAction[]>([]);
  const [freelancers, setFreelancers] = useState<FreelancerProfile[]>([]);
  const [myFreelancerProfile, setMyFreelancerProfile] = useState<FreelancerProfile>(
    EMPTY_FREELANCER_PROFILE
  );
  const [hiringRequests, setHiringRequests] = useState<HiringRequest[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [kpis, setKpis] = useState<KPIMetric[]>([]);
  const [analyticsSummary, setAnalyticsSummary] = useState<BusinessAnalyticsSummary | null>(null);
  const [businessBilling, setBusinessBilling] = useState<BusinessBillingSummary | null>(null);
  const [businessMasterPlan, setBusinessMasterPlan] = useState<BusinessMasterPlanData | null>(null);
  const [mySupportTickets, setMySupportTickets] = useState<SupportTicket[]>([]);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>({
    emailRecs: true,
    emailHiring: true,
    emailMilestones: true,
    emailMarketing: false,
  });
  const [expertClients, setExpertClients] = useState<ExpertAssignedClient[]>([]);
  const [expertMeetings, setExpertMeetings] = useState<ExpertMeetingReport[]>([]);
  const [expertScopeChanges, setExpertScopeChanges] = useState<ExpertScopeChange[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AdminAuditLog[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [adminSupportTickets, setAdminSupportTickets] = useState<SupportTicket[]>([]);
  const [adminDisputes, setAdminDisputes] = useState<DisputeCase[]>([]);
  const [adminModerationFlags, setAdminModerationFlags] = useState<ModerationFlagItem[]>([]);
  const [adminMasterPlan, setAdminMasterPlan] = useState<AdminMasterPlanOverview | null>(null);
  const [adminBillingOverview, setAdminBillingOverview] = useState<AdminBillingOverview | null>(
    null
  );

  const currentFreelancer: FreelancerProfile =
    currentRole === 'freelancer'
      ? { ...myFreelancerProfile, name: myFreelancerProfile.name || currentAccount.name }
      : freelancers[0] || EMPTY_FREELANCER_PROFILE;

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Sync browser Back/Forward history
  useEffect(() => {
    const handlePopState = () => {
      setRouteState(getViewForPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Load seeded public categories & restore authenticated session from backend on startup
  useEffect(() => {
    let active = true;

    apiClient
      .getServices()
      .then((apiCategories) => {
        if (!active || apiCategories.length === 0) return;
        const countBySlug = new Map(initialCategories.map((c) => [c.slug, c.count]));
        setCategories(
          apiCategories.map((cat) => ({
            ...cat,
            count: countBySlug.get(cat.slug) ?? cat.count,
          }))
        );
      })
      .catch(() => {
        // Keep bundled category metadata cleanly if backend is offline
      });

    apiClient
      .getCurrentSession()
      .then((session) => {
        if (!active) return;
        setCurrentAccount(session.user);
        if (session.business) {
          setBusinessProfile(session.business);
        }
      })
      .catch(() => {
        if (!active) return;
        setCurrentAccount(GUEST_ACCOUNT);
        setBusinessProfile(EMPTY_BUSINESS_PROFILE);
      })
      .finally(() => {
        if (active) {
          setIsAuthInitializing(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Load role-scoped backend workspace data whenever an authenticated account becomes active
  useEffect(() => {
    if (!currentAccount.id || currentAccount.role === 'guest') {
      return;
    }

    let active = true;

    apiClient
      .listNotifications()
      .then((res) => {
        if (active) setNotifications(res.notifications);
      })
      .catch(() => undefined);

    apiClient
      .getNotificationPreferences()
      .then((res) => {
        if (active && res.preferences) setNotificationPrefs(res.preferences);
      })
      .catch(() => undefined);

    apiClient
      .listMySupportTickets()
      .then((res) => {
        if (active) setMySupportTickets(res.tickets);
      })
      .catch(() => undefined);

    if (currentAccount.role === 'business') {
      Promise.all([
        apiClient.searchMarketplace({ limit: 50 }).catch(() => ({ freelancers: [] })),
        apiClient.listHiringRequests().catch(() => ({ requests: [] })),
        apiClient.listProjects().catch(() => ({ projects: [] })),
        apiClient.listConversations().catch(() => ({ conversations: [] })),
        apiClient.listGrowthActions().catch(() => ({ actions: [] })),
        apiClient.getBusinessAnalytics().catch(() => null),
        apiClient.getAdvisorGuidance().catch(() => null),
        apiClient.getMyBilling().catch(() => null),
        apiClient.getMyMasterPlan().catch(() => null),
      ]).then(([mkt, hir, prj, conv, grp, anl, adv, bil, mp]) => {
        if (!active) return;
        setFreelancers(mkt.freelancers);
        setHiringRequests(hir.requests);
        setProjects(prj.projects);
        setConversations(conv.conversations);
        if (conv.conversations[0]?.id) {
          setActiveConversationId((prev) => prev || conv.conversations[0].id);
        }
        setGrowthActions(grp.actions);
        if (anl) {
          setKpis(anl.kpis);
          setAnalyticsSummary(anl.summary);
        }
        if (adv) {
          setAdvisorGuidance(adv);
          setRecommendations(adv.recommendations);
          setSubscriptionPlan(adv.planId);
          setAiUsageCount(adv.aiUsageCount);
          setAiUsageLimit(adv.aiUsageLimit);
        }
        if (bil) {
          setBusinessBilling(bil);
          setSubscriptionPlan(bil.subscription.planId);
          setAiUsageCount(bil.subscription.aiUsageCount);
          setAiUsageLimit(bil.subscription.aiUsageLimit);
        }
        if (mp) {
          setBusinessMasterPlan(mp);
        }
      });
    } else if (currentAccount.role === 'freelancer') {
      Promise.all([
        apiClient.getMyFreelancerProfile().catch(() => null),
        apiClient.listHiringRequests().catch(() => ({ requests: [] })),
        apiClient.listProjects().catch(() => ({ projects: [] })),
        apiClient.listConversations().catch(() => ({ conversations: [] })),
      ]).then(([meRes, hir, prj, conv]) => {
        if (!active) return;
        if (meRes?.freelancer) {
          setMyFreelancerProfile(meRes.freelancer);
        }
        setHiringRequests(hir.requests);
        setProjects(prj.projects);
        setConversations(conv.conversations);
        if (conv.conversations[0]?.id) {
          setActiveConversationId((prev) => prev || conv.conversations[0].id);
        }
      });
    } else if (currentAccount.role === 'expert') {
      Promise.all([
        apiClient.listExpertClients().catch(() => ({ clients: [], meetings: [], scopeChanges: [] })),
        apiClient.listConversations().catch(() => ({ conversations: [] })),
      ]).then(([expRes, conv]) => {
        if (!active) return;
        setExpertClients(expRes.clients);
        setExpertMeetings(expRes.meetings);
        setExpertScopeChanges(expRes.scopeChanges);
        setConversations(conv.conversations);
        if (conv.conversations[0]?.id) {
          setActiveConversationId((prev) => prev || conv.conversations[0].id);
        }
      });
    } else if (currentAccount.role === 'admin') {
      Promise.all([
        apiClient.listAdminVerifications('ALL').catch(() => ({ verifications: [] })),
        apiClient.listAdminAuditLogs(50).catch(() => ({ logs: [] })),
        apiClient.listAdminUsers().catch(() => ({ users: [] })),
        apiClient.getAdminStats().catch(() => ({ stats: null })),
        apiClient.listAdminCategories().catch(() => ({ categories: [] })),
        apiClient.listAdminSupportTickets().catch(() => ({ tickets: [] })),
        apiClient.listAdminDisputes().catch(() => ({ disputes: [] })),
        apiClient.listAdminModerationFlags().catch(() => ({ flags: [] })),
        apiClient.getAdminMasterPlan().catch(() => null),
        apiClient.getAdminBilling().catch(() => null),
      ]).then(([verRes, logRes, usrRes, statsRes, catRes, tktRes, disRes, modRes, mpRes, bilRes]) => {
        if (!active) return;
        setFreelancers(verRes.verifications);
        setAdminAuditLogs(logRes.logs);
        setAdminUsers(usrRes.users);
        if (statsRes.stats) {
          setAdminStats(statsRes.stats);
        }
        if (catRes.categories.length > 0) {
          setCategories(
            catRes.categories.map((c) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              description: c.description,
              iconName: c.iconName,
              count: 0,
              retired: !c.isActive || c.isRetired,
            }))
          );
        }
        setAdminSupportTickets(tktRes.tickets);
        setAdminDisputes(disRes.disputes);
        setAdminModerationFlags(modRes.flags);
        if (mpRes) setAdminMasterPlan(mpRes);
        if (bilRes) setAdminBillingOverview(bilRes);
      });
    }

    return () => {
      active = false;
    };
  }, [currentAccount.id, currentAccount.role]);

  // Load persisted messages when active conversation changes
  useEffect(() => {
    if (!activeConversationId || currentAccount.role === 'guest') return;
    let active = true;
    apiClient
      .getConversationMessages(activeConversationId)
      .then((res) => {
        if (active) setMessages(res.messages);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [activeConversationId, currentAccount.role]);

  // Navigation Helper with role-aware URL resolution
  const handleNavigate = (view: string, extra?: Record<string, any>) => {
    setIsMobileMenuOpen(false);
    if (extra?.categoryId) {
      setSelectedCategoryId(extra.categoryId);
      setMarketplaceSearchQuery('');
    }
    if (extra?.query !== undefined) {
      setSelectedCategoryId(undefined);
      setMarketplaceSearchQuery(String(extra.query));
    } else if (view === 'marketplace' && !extra?.categoryId) {
      setMarketplaceSearchQuery('');
    }

    const targetPath = getPathForView(view, extra?.params, currentRole);
    const resolved = getViewForPath(targetPath);
    setRouteState(resolved);

    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getRoleHomeView = (role = currentRole) => {
    if (role === 'freelancer') return 'freelancer-dashboard';
    if (role === 'admin') return 'admin-dashboard';
    if (role === 'expert') return 'expert-dashboard';
    return 'dashboard';
  };

  // Action Handlers
  const handleAcceptRecommendation = async (rec: AIRecommendation) => {
    try {
      const res = await apiClient.createGrowthAction({
        title: rec.title,
        reason: rec.reason,
        priority: rec.priority,
        serviceCategoryId: rec.serviceCategoryId,
        serviceCategoryName: rec.serviceCategoryName,
        origin: 'AI Advisor Recommendation',
        recommendationKey: rec.id,
      });
      setRecommendations((prev) =>
        prev.map((r) => (r.id === rec.id ? { ...r, status: 'Accepted' } : r))
      );
      setGrowthActions((prev) => [res.action, ...prev]);
      const adv = await apiClient.getAdvisorGuidance().catch(() => null);
      if (adv) {
        setAdvisorGuidance(adv);
        setRecommendations(adv.recommendations);
      }
      apiClient
        .listNotifications()
        .then((n) => setNotifications(n.notifications))
        .catch(() => undefined);
    } catch {
      // Keep UI state honest if backend request fails
    }
  };

  const handleUpdateGrowthStatus = async (id: string, newStatus: GrowthAction['status']) => {
    setGrowthActions((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
    );
    try {
      const res = await apiClient.updateGrowthActionStatus(id, newStatus);
      setGrowthActions((prev) => prev.map((a) => (a.id === id ? res.action : a)));
      const anl = await apiClient.getBusinessAnalytics().catch(() => null);
      if (anl) {
        setKpis(anl.kpis);
        setAnalyticsSummary(anl.summary);
      }
    } catch {
      const grp = await apiClient.listGrowthActions().catch(() => null);
      if (grp) setGrowthActions(grp.actions);
    }
  };

  const handleAddGrowthAction = async (action: GrowthAction) => {
    const res = await apiClient.createGrowthAction({
      title: action.title,
      reason: action.reason,
      priority: action.priority,
      serviceCategoryId: action.serviceCategoryId,
      serviceCategoryName: action.serviceCategoryName,
      origin: action.origin,
    });
    setGrowthActions((prev) => [res.action, ...prev]);
    const anl = await apiClient.getBusinessAnalytics().catch(() => null);
    if (anl) {
      setKpis(anl.kpis);
      setAnalyticsSummary(anl.summary);
    }
  };

  const handleCreateAdvisorGrowthAction = async (payload: {
    title: string;
    reason: string;
    priority: 'High' | 'Medium' | 'Low';
    serviceCategoryName?: string;
  }) => {
    const matchedCategory = payload.serviceCategoryName
      ? categories.find(
          (c) =>
            c.name.toLowerCase() === payload.serviceCategoryName?.toLowerCase() ||
            c.slug.toLowerCase() === payload.serviceCategoryName?.toLowerCase()
        )
      : undefined;

    const res = await apiClient.createGrowthAction({
      title: payload.title,
      reason: payload.reason,
      priority: payload.priority,
      serviceCategoryId: matchedCategory?.id,
      serviceCategoryName: matchedCategory?.name || payload.serviceCategoryName,
      origin: 'AI Advisor Chat',
    });
    setGrowthActions((prev) => [res.action, ...prev]);
    const anl = await apiClient.getBusinessAnalytics().catch(() => null);
    if (anl) {
      setKpis(anl.kpis);
      setAnalyticsSummary(anl.summary);
    }
  };

  const handleConsumeAdvisorUsage = async (): Promise<{
    aiUsageCount: number;
    aiUsageLimit: number;
  }> => {
    const usage = await apiClient.consumeAdvisorUsage();
    setAiUsageCount(usage.aiUsageCount);
    setAiUsageLimit(usage.aiUsageLimit);
    setAdvisorGuidance((prev) =>
      prev
        ? {
            ...prev,
            aiUsageCount: usage.aiUsageCount,
            aiUsageLimit: usage.aiUsageLimit,
            planId: usage.planId,
          }
        : prev
    );
    return { aiUsageCount: usage.aiUsageCount, aiUsageLimit: usage.aiUsageLimit };
  };

  const handleFindProfessionals = (catId?: string) => {
    if (!catId) {
      setSelectedCategoryId(undefined);
      handleNavigate('marketplace');
      return;
    }
    const resolved = categories.find(
      (c) =>
        c.id === catId ||
        c.slug.toLowerCase() === catId.toLowerCase() ||
        c.name.toLowerCase() === catId.toLowerCase()
    );
    setSelectedCategoryId(resolved?.id || catId);
    handleNavigate('marketplace');
  };

  const handleInitiateHiring = (freelancer: FreelancerProfile) => {
    setSelectedFreelancerForHiring(freelancer);
    handleNavigate('hiring-new');
  };

  const handleSendHiringRequest = async (req: HiringRequest) => {
    const res = await apiClient.createHiringRequest({
      freelancerId: req.freelancerId,
      serviceCategory: req.serviceCategory,
      projectTitle: req.projectTitle,
      scopeRequirements: req.scopeRequirements,
      budget: req.budget,
      pricingModel: req.pricingModel,
      timeline: req.timeline,
    });
    setHiringRequests((prev) => [res.request, ...prev]);
    apiClient.listNotifications().then((n) => setNotifications(n.notifications)).catch(() => undefined);
  };

  const handleWithdrawRequest = async (requestId: string) => {
    const res = await apiClient.withdrawHiringRequest(requestId);
    setHiringRequests((prev) => prev.map((r) => (r.id === requestId ? res.request : r)));
  };

  const handleDeclineRequest = async (requestId: string, reason: string) => {
    const res = await apiClient.declineHiringRequest(requestId, reason);
    setHiringRequests((prev) => prev.map((r) => (r.id === requestId ? res.request : r)));
  };

  // Counter-Proposal Handler (Authoritative Versioning, FS-AC-17)
  const handleCounterProposal = async (
    requestId: string,
    newTerms: HiringProposalVersion | Record<string, any>
  ) => {
    const res = await apiClient.createCounterProposal(requestId, {
      budget: Number(newTerms.budget),
      pricingModel: newTerms.pricingModel,
      timeline: newTerms.timeline,
      scopeRequirements: newTerms.scopeRequirements,
      notes: ('changeSummary' in newTerms ? newTerms.changeSummary : undefined) || newTerms.notes,
    });
    setHiringRequests((prev) => prev.map((r) => (r.id === requestId ? res.request : r)));
    apiClient.listNotifications().then((n) => setNotifications(n.notifications)).catch(() => undefined);
  };

  // Proposal Acceptance Handler with Dual Acceptance Gate (FS-AC-18, FS-AC-19)
  const handleAcceptProposal = async (
    requestId: string,
    versionNumber: number,
    _party: 'business' | 'freelancer' = 'business'
  ) => {
    const res = await apiClient.acceptProposal(requestId, versionNumber);
    setHiringRequests((prev) => prev.map((r) => (r.id === requestId ? res.request : r)));
    if (res.request.status === 'Accepted') {
      const [prj, conv, notif] = await Promise.all([
        apiClient.listProjects(),
        apiClient.listConversations(),
        apiClient.listNotifications(),
      ]);
      setProjects(prj.projects);
      setConversations(conv.conversations);
      if (conv.conversations[0]?.id) {
        setActiveConversationId((prev) => prev || conv.conversations[0].id);
      }
      setNotifications(notif.notifications);
    }
  };

  // Milestone Approval Handler (FS-AC-21)
  const handleApproveMilestone = async (projectId: string, milestoneId: string) => {
    const res = await apiClient.approveMilestone(projectId, milestoneId);
    setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
    apiClient.listNotifications().then((n) => setNotifications(n.notifications)).catch(() => undefined);
  };

  // Request Changes Handler (FS-AC-22)
  const handleRequestChanges = async (projectId: string, milestoneId: string, feedback: string) => {
    const res = await apiClient.requestMilestoneChanges(projectId, milestoneId, feedback);
    setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
    if (res.project.conversationId) {
      apiClient
        .getConversationMessages(res.project.conversationId)
        .then((m) => setMessages(m.messages))
        .catch(() => undefined);
    }
    apiClient.listNotifications().then((n) => setNotifications(n.notifications)).catch(() => undefined);
  };

  // Upload Deliverable Handler (FS-AC-20)
  const handleUploadDeliverable = async (
    projectId: string,
    milestoneId: string,
    fileName: string,
    fileBlob?: Blob,
    notes?: string
  ) => {
    let fileId: string | undefined;
    if (fileBlob instanceof File) {
      const uploaded = await apiClient.uploadFile(fileBlob, 'PROJECT_DELIVERABLE');
      fileId = uploaded.file.id;
    }
    const res = await apiClient.submitDeliverable(projectId, milestoneId, {
      fileName,
      fileId,
      notes,
    });
    setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
    apiClient.listNotifications().then((n) => setNotifications(n.notifications)).catch(() => undefined);
  };

  // Formal Completion Confirmation Gate (FS-AC-23)
  const handleConfirmProjectCompletion = async (projectId: string) => {
    const res = await apiClient.completeProject(projectId);
    setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
    apiClient.listNotifications().then((n) => setNotifications(n.notifications)).catch(() => undefined);
  };

  // Message Handler
  const handleSendMessage = async (
    text: string,
    _targetProjectId?: string,
    conversationId?: string,
    attachmentFile?: File
  ) => {
    const convId = conversationId || activeConversationId || conversations[0]?.id;
    if (!convId) return;

    let attachmentFileId: string | undefined;
    if (attachmentFile) {
      const uploaded = await apiClient.uploadFile(attachmentFile, 'MESSAGE_ATTACHMENT');
      attachmentFileId = uploaded.file.id;
    }

    const res = await apiClient.sendConversationMessage(convId, {
      body: text,
      attachmentFileId,
    });
    setMessages((prev) => [...prev, res.message]);
    apiClient
      .listConversations()
      .then((c) => setConversations(c.conversations))
      .catch(() => undefined);
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void apiClient.markNotificationRead(id).catch(() => undefined);
  };

  const refreshAdminSnapshot = () => {
    void Promise.all([
      apiClient.listAdminAuditLogs(50).then((l) => setAdminAuditLogs(l.logs)).catch(() => undefined),
      apiClient.getAdminStats().then((s) => setAdminStats(s.stats)).catch(() => undefined),
      apiClient.listAdminUsers().then((u) => setAdminUsers(u.users)).catch(() => undefined),
      apiClient
        .listAdminSupportTickets()
        .then((t) => setAdminSupportTickets(t.tickets))
        .catch(() => undefined),
      apiClient
        .listAdminDisputes()
        .then((d) => setAdminDisputes(d.disputes))
        .catch(() => undefined),
      apiClient
        .listAdminModerationFlags()
        .then((m) => setAdminModerationFlags(m.flags))
        .catch(() => undefined),
      apiClient
        .getAdminMasterPlan()
        .then((mp) => setAdminMasterPlan(mp))
        .catch(() => undefined),
      apiClient
        .getAdminBilling()
        .then((bil) => setAdminBillingOverview(bil))
        .catch(() => undefined),
    ]);
  };

  const handleApproveFreelancer = async (
    id: string,
    payload?: {
      reason?: string;
      identityVerified?: boolean;
      workSamplesVerified?: boolean;
      certificationsVerified?: boolean;
    }
  ) => {
    const res = await apiClient.approveVerification(id, payload);
    setFreelancers((prev) => prev.map((f) => (f.id === id ? res.verification : f)));
    refreshAdminSnapshot();
  };

  const handleMarkVerificationUnderReview = async (id: string) => {
    const res = await apiClient.markVerificationUnderReview(id);
    setFreelancers((prev) => prev.map((f) => (f.id === id ? res.verification : f)));
    refreshAdminSnapshot();
  };

  const handleRequestFreelancerChanges = async (id: string, reason: string) => {
    const res = await apiClient.requestVerificationChanges(id, reason);
    setFreelancers((prev) => prev.map((f) => (f.id === id ? res.verification : f)));
    refreshAdminSnapshot();
  };

  const handleRejectFreelancerVerification = async (id: string, reason: string) => {
    const res = await apiClient.rejectVerification(id, reason);
    setFreelancers((prev) => prev.map((f) => (f.id === id ? res.verification : f)));
    refreshAdminSnapshot();
  };

  const handleSuspendFreelancerVerification = async (id: string, reason: string) => {
    const res = await apiClient.suspendVerification(id, reason);
    setFreelancers((prev) => prev.map((f) => (f.id === id ? res.verification : f)));
    refreshAdminSnapshot();
  };

  const handleSuspendAdminUser = async (userId: string, reason: string) => {
    await apiClient.suspendAdminUser(userId, reason);
    const verRes = await apiClient.listAdminVerifications('ALL').catch(() => null);
    if (verRes) setFreelancers(verRes.verifications);
    refreshAdminSnapshot();
  };

  const handleReactivateAdminUser = async (userId: string) => {
    await apiClient.reactivateAdminUser(userId);
    refreshAdminSnapshot();
  };

  const handleAddCategory = async (newCat: { name: string; description: string }) => {
    const res = await apiClient.createAdminCategory({
      name: newCat.name,
      description: newCat.description,
    });
    const created: ServiceCategory = {
      id: res.category.id,
      name: res.category.name,
      slug: res.category.slug,
      description: res.category.description,
      iconName: res.category.iconName,
      count: 0,
      retired: !res.category.isActive || res.category.isRetired,
    };
    setCategories((prev) => [...prev, created]);
    refreshAdminSnapshot();
  };

  const handleToggleCategory = async (categoryId: string) => {
    const res = await apiClient.toggleAdminCategory(categoryId);
    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, retired: !res.category.isActive } : c))
    );
    refreshAdminSnapshot();
  };

  const handleInviteStaff = async (payload: {
    email: string;
    fullName?: string;
    role: 'ADMIN' | 'EXPERT';
  }) => {
    const res = await apiClient.inviteAdminStaff(payload);
    refreshAdminSnapshot();
    return res.invite;
  };

  const handleUpgradePlan = async (plan: SubscriptionPlanId) => {
    const updated = await apiClient.selectMyPlan(plan);
    setBusinessBilling(updated);
    setSubscriptionPlan(updated.subscription.planId);
    setAiUsageCount(updated.subscription.aiUsageCount);
    setAiUsageLimit(updated.subscription.aiUsageLimit);
    const adv = await apiClient.getAdvisorGuidance().catch(() => null);
    if (adv) {
      setAdvisorGuidance(adv);
      setRecommendations(adv.recommendations);
    }
    apiClient
      .listNotifications()
      .then((n) => setNotifications(n.notifications))
      .catch(() => undefined);
  };

  const handleAddBusinessMetric = async (payload: {
    label: string;
    value: string;
    source?: string;
  }) => {
    const res = await apiClient.addBusinessMetric(payload);
    setKpis(res.kpis);
    setAnalyticsSummary(res.summary);
  };

  const handleSubmitMasterPlanInquiry = async (payload: {
    focusOption: 'sprint' | 'ongoing' | 'custom';
    businessGoal: string;
    preferredStart: string;
    message: string;
  }) => {
    const mp = await apiClient.submitMasterPlanInquiry(payload);
    setBusinessMasterPlan(mp);
  };

  const handleDecideBusinessMasterPlanScopeChange = async (
    changeId: string,
    payload: { decision: 'APPROVED' | 'DECLINED'; decisionNote?: string }
  ) => {
    const mp = await apiClient.decideBusinessMasterPlanScopeChange(changeId, payload);
    setBusinessMasterPlan(mp);
  };

  const handleCreateSupportTicket = async (payload: {
    subject: string;
    category: string;
    message: string;
  }) => {
    const res = await apiClient.createSupportTicket(payload);
    setMySupportTickets((prev) => [res.ticket, ...prev]);
  };

  const handleReplySupportTicket = async (ticketId: string, body: string) => {
    const res = await apiClient.replySupportTicket(ticketId, body);
    setMySupportTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
  };

  const handleUpdateAccountSettings = async (payload: {
    fullName?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => {
    const res = await apiClient.updateAccount(payload);
    setCurrentAccount(res.user);
  };

  const handleUpdateNotificationPrefs = async (prefs: NotificationPreferences) => {
    const res = await apiClient.updateNotificationPreferences(prefs);
    setNotificationPrefs(res.preferences);
  };

  const handleCloseAccount = async (confirmation: string) => {
    await apiClient.closeAccount(confirmation);
    await handleLogout();
  };

  const handleCreateProjectChangeRequest = async (
    projectId: string,
    payload: { title: string; reason: string; impact?: string }
  ) => {
    const res = await apiClient.createProjectChangeRequest(projectId, payload);
    setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
  };

  const handleDecideProjectChangeRequest = async (
    projectId: string,
    crId: string,
    payload: { decision: 'APPROVED' | 'DECLINED'; decisionNote?: string }
  ) => {
    const res = await apiClient.decideProjectChangeRequest(projectId, crId, payload);
    setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
  };

  const handleReportDispute = async (payload: {
    projectId: string;
    title: string;
    reason: string;
    amountInr?: number;
  }) => {
    await apiClient.createDispute(payload);
    apiClient
      .listNotifications()
      .then((n) => setNotifications(n.notifications))
      .catch(() => undefined);
  };

  const handleReportListing = async (payload: {
    targetId: string;
    targetLabel: string;
    reason: string;
  }) => {
    await apiClient.createModerationFlag({
      targetType: 'FREELANCER_PROFILE',
      targetId: payload.targetId,
      targetLabel: payload.targetLabel,
      reason: payload.reason,
    });
  };

  const handleCreateExpertReport = async (
    engagementId: string,
    payload: {
      title: string;
      mode: ExpertMeetingReport['mode'];
      summary: string;
      nextStep?: string;
    }
  ) => {
    const res = await apiClient.createExpertReport(engagementId, payload);
    setExpertClients(res.clients);
    setExpertMeetings(res.meetings);
    setExpertScopeChanges(res.scopeChanges);
  };

  const handleCreateExpertScopeChange = async (
    engagementId: string,
    payload: { title: string; reason: string; impact?: string }
  ) => {
    const res = await apiClient.createExpertScopeChange(engagementId, payload);
    setExpertClients(res.clients);
    setExpertMeetings(res.meetings);
    setExpertScopeChanges(res.scopeChanges);
  };

  const handleDecideExpertScopeChange = async (
    changeId: string,
    decision: 'APPROVED' | 'DECLINED'
  ) => {
    const res = await apiClient.decideExpertScopeChange(changeId, { decision });
    setExpertClients(res.clients);
    setExpertMeetings(res.meetings);
    setExpertScopeChanges(res.scopeChanges);
  };

  const handleAdminReplySupportTicket = async (
    ticketId: string,
    body: string,
    status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  ) => {
    const res = await apiClient.adminReplySupportTicket(ticketId, { body, status });
    setAdminSupportTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
    refreshAdminSnapshot();
  };

  const handleAdminUpdateSupportTicketStatus = async (
    ticketId: string,
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  ) => {
    const res = await apiClient.adminUpdateSupportTicketStatus(ticketId, status);
    setAdminSupportTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
    refreshAdminSnapshot();
  };

  const handleAdminDecideDispute = async (
    disputeId: string,
    status: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED',
    resolutionNote: string
  ) => {
    const res = await apiClient.adminDecideDispute(disputeId, { status, resolutionNote });
    setAdminDisputes((prev) => prev.map((d) => (d.id === disputeId ? res.dispute : d)));
    refreshAdminSnapshot();
  };

  const handleAdminDecideModerationFlag = async (
    flagId: string,
    decision: 'DISMISSED' | 'ACTION_TAKEN',
    decisionNote: string
  ) => {
    const res = await apiClient.adminDecideModerationFlag(flagId, { decision, decisionNote });
    setAdminModerationFlags((prev) => prev.map((f) => (f.id === flagId ? res.flag : f)));
    const verRes = await apiClient.listAdminVerifications('ALL').catch(() => null);
    if (verRes) setFreelancers(verRes.verifications);
    refreshAdminSnapshot();
  };

  const handleAdminAssignMasterPlanExpert = async (
    inquiryId: string,
    payload: {
      expertUserId: string;
      serviceFocus?: string;
      nextDueItem?: string;
      nextDueDate?: string;
    }
  ) => {
    await apiClient.assignAdminMasterPlanExpert(inquiryId, payload);
    refreshAdminSnapshot();
  };

  const handleAdminCreateBillingRecord = async (payload: {
    businessId: string;
    planId: 'free' | 'growth' | 'enterprise';
    description: string;
    amountInr: number;
    referenceCode?: string;
    notes?: string;
  }) => {
    await apiClient.createAdminBillingRecord(payload);
    refreshAdminSnapshot();
  };

  const completeAuthSignIn = (session: AuthSessionResponse) => {
    clearAdvisorSessionStorage(session.user.id);
    setCurrentAccount(session.user);
    if (session.business) {
      setBusinessProfile(session.business);
    } else {
      setBusinessProfile(EMPTY_BUSINESS_PROFILE);
    }
    setAuthModalMode(null);

    const role = session.user.role;
    if (role === 'freelancer') {
      handleNavigate('freelancer-dashboard');
    } else if (role === 'admin') {
      handleNavigate('admin-dashboard');
    } else if (role === 'expert') {
      handleNavigate('expert-dashboard');
    } else if (session.business && !session.business.onboardingCompleted) {
      handleNavigate('onboarding');
    } else {
      handleNavigate('dashboard');
    }
  };

  const handleLogout = async () => {
    clearAdvisorSessionStorage();
    await apiClient.logout().catch(() => undefined);
    setCurrentAccount(GUEST_ACCOUNT);
    setBusinessProfile(EMPTY_BUSINESS_PROFILE);
    setRecommendations([]);
    setAdvisorGuidance(null);
    setGrowthActions([]);
    setFreelancers([]);
    setMyFreelancerProfile(EMPTY_FREELANCER_PROFILE);
    setHiringRequests([]);
    setProjects([]);
    setConversations([]);
    setActiveConversationId('');
    setMessages([]);
    setNotifications([]);
    setKpis([]);
    setAnalyticsSummary(null);
    setBusinessBilling(null);
    setBusinessMasterPlan(null);
    setMySupportTickets([]);
    setSubscriptionPlan('free');
    setAiUsageCount(0);
    setAiUsageLimit(PLAN_ENTITLEMENTS.free.aiUsageLimit);
    setExpertClients([]);
    setExpertMeetings([]);
    setExpertScopeChanges([]);
    setAdminAuditLogs([]);
    setAdminUsers([]);
    setAdminStats(null);
    setAdminSupportTickets([]);
    setAdminDisputes([]);
    setAdminModerationFlags([]);
    setAdminMasterPlan(null);
    setAdminBillingOverview(null);
    setAuthModalMode(null);
    handleNavigate('landing');
  };

  const handleStartOnboarding = () => {
    if (currentAccount.role === 'business') {
      handleNavigate('onboarding');
    } else if (currentAccount.role === 'guest') {
      handleNavigate('register');
    } else {
      handleNavigate(getRoleHomeView(currentAccount.role));
    }
  };

  const handlePersistBusinessStep = async (
    updated: BusinessProfile,
    nextStep: number,
    completed: boolean
  ): Promise<BusinessProfile> => {
    const { business } = await apiClient.saveMyBusiness({
      name: updated.name,
      industry: updated.industry,
      type: updated.type,
      stage: updated.stage,
      location: updated.location,
      targetAudience: updated.targetAudience,
      goals: updated.goals,
      monthlyBudget: updated.monthlyBudget,
      currentPresence: updated.currentPresence,
      websiteUrl: updated.websiteUrl || '',
      socialMediaStatus: updated.socialMediaStatus || '',
      marketingActivities: updated.marketingActivities,
      teamSize: updated.teamSize,
      primaryChallenges: updated.primaryChallenges,
      onboardingStep: nextStep,
      onboardingCompleted: completed,
      source: 'onboarding',
    });
    setBusinessProfile(business);
    setCurrentAccount((prev) => ({
      ...prev,
      businessName: business.name || prev.businessName,
    }));
    if (completed) {
      void Promise.all([
        apiClient
          .getAdvisorGuidance()
          .then((adv) => {
            setAdvisorGuidance(adv);
            setRecommendations(adv.recommendations);
          })
          .catch(() => undefined),
        apiClient
          .getBusinessAnalytics()
          .then((anl) => {
            setKpis(anl.kpis);
            setAnalyticsSummary(anl.summary);
          })
          .catch(() => undefined),
      ]);
    }
    return business;
  };

  const handleSaveBusinessWorkspaceProfile = (updated: BusinessProfile) => {
    setBusinessProfile(updated);
    if (currentAccount.role === 'business') {
      setCurrentAccount((prev) => ({
        ...prev,
        businessName: updated.name || prev.businessName,
      }));
      void apiClient
        .saveMyBusiness({
          name: updated.name,
          industry: updated.industry,
          type: updated.type,
          stage: updated.stage,
          location: updated.location,
          targetAudience: updated.targetAudience,
          goals: updated.goals,
          monthlyBudget: updated.monthlyBudget,
          currentPresence: updated.currentPresence,
          websiteUrl: updated.websiteUrl || '',
          socialMediaStatus: updated.socialMediaStatus || '',
          marketingActivities: updated.marketingActivities,
          teamSize: updated.teamSize,
          primaryChallenges: updated.primaryChallenges,
          source: 'business_profile',
        })
        .then(({ business }) => {
          setBusinessProfile(business);
          return Promise.all([
            apiClient
              .getAdvisorGuidance()
              .then((adv) => {
                setAdvisorGuidance(adv);
                setRecommendations(adv.recommendations);
              })
              .catch(() => undefined),
            apiClient
              .getBusinessAnalytics()
              .then((anl) => {
                setKpis(anl.kpis);
                setAnalyticsSummary(anl.summary);
              })
              .catch(() => undefined),
          ]);
        })
        .catch(() => undefined);
    }
  };

  // 1. Public Website Shell (PUB-01..06, MASTER-01)
  if (activeView === 'landing') {
    return (
      <PublicLandingView
        categories={categories}
        onStartOnboarding={handleStartOnboarding}
        onSelectCategory={(catId) => {
          setSelectedCategoryId(catId);
          handleNavigate('marketplace');
        }}
        onNavigate={handleNavigate}
      />
    );
  }

  if (isPublicPage(activeView)) {
    return (
      <PublicPagesView
        activeView={activeView}
        categories={categories}
        selectedCategorySlug={routeState.params.slug || selectedCategoryId}
        onNavigate={handleNavigate}
        onStartOnboarding={handleStartOnboarding}
      />
    );
  }

  // Wait briefly on protected/auth routes while session restoration completes
  if (isAuthInitializing && !isAuthScreen(activeView)) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-sectext">Restoring AIZDIGI workspace session...</p>
        </div>
      </div>
    );
  }

  // 2. Standalone Authentication Views (AUTH-01..07) inside unified dark-blue PublicLayout
  if (isAuthScreen(activeView)) {
    return (
      <PublicLayout
        activeView={activeView}
        onNavigate={handleNavigate}
        onStartOnboarding={handleStartOnboarding}
      >
        <div className="bg-page min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <AuthSystemModal
            key={activeView}
            initialScreen={activeView}
            inviteToken={routeState.params.token}
            isStandalone={true}
            onClose={() => handleNavigate('landing')}
            onSuccess={completeAuthSignIn}
          />
        </div>
      </PublicLayout>
    );
  }

  // Require real authentication for protected workspace routes when visitor is a guest
  if (currentRole === 'guest' && routeState.role !== 'public' && routeState.role !== 'any') {
    return (
      <PublicLayout
        activeView="login"
        onNavigate={handleNavigate}
        onStartOnboarding={handleStartOnboarding}
      >
        <div className="bg-page min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <AuthSystemModal
            key="login-gate"
            initialScreen="login"
            isStandalone={true}
            onClose={() => handleNavigate('landing')}
            onSuccess={completeAuthSignIn}
          />
        </div>
      </PublicLayout>
    );
  }

  // 3. Authenticated Workspace Route Guard
  const isUnauthorized =
    routeState.role !== 'public' &&
    routeState.role !== 'any' &&
    routeState.role !== currentAccount.role;

  // Dedicated Enterprise Admin Application Shell (isolated from Business / Freelancer portals)
  if (currentRole === 'admin') {
    const adminPendingQueueCount = adminStats
      ? adminStats.pendingReviewQueue
      : freelancers.filter(
          (f) =>
            f.rawVerificationStatus === 'SUBMITTED' ||
            f.rawVerificationStatus === 'UNDER_REVIEW' ||
            f.rawVerificationStatus === 'CHANGES_REQUESTED'
        ).length;

    return (
      <>
        <AdminPortalShell
          activeView={activeView}
          currentAccount={currentAccount}
          notifications={notifications}
          pendingVerificationCount={adminPendingQueueCount}
          onNavigate={handleNavigate}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={() => {
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
            void apiClient.markAllNotificationsRead().catch(() => undefined);
          }}
          onLogout={handleLogout}
        >
          {activeView === 'access-denied' || isUnauthorized ? (
            <AccessDeniedView
              currentAccount={currentAccount}
              attemptedRole={routeState.role}
              onNavigateHome={() => handleNavigate(getRoleHomeView())}
              onOpenAuthModal={() => setAuthModalMode('login')}
            />
          ) : activeView === 'not-found' || routeState.view === 'not-found' ? (
            <NotFoundView onNavigateHome={() => handleNavigate(getRoleHomeView())} />
          ) : activeView === 'service-unavailable' || activeView === 'account-status' ? (
            <SystemStatusView
              type={activeView === 'service-unavailable' ? '503' : '403'}
              currentRole={currentRole}
              onNavigateHome={() => handleNavigate(getRoleHomeView())}
            />
          ) : (
            <AdminDashboardView
              freelancers={freelancers}
              categories={categories}
              activeSubView={activeView}
              selectedProfileId={
                activeView === 'admin-verification-detail' ? routeState.params.id : undefined
              }
              auditLogsData={adminAuditLogs}
              usersData={adminUsers}
              statsData={adminStats}
              supportTicketsData={adminSupportTickets}
              disputesData={adminDisputes}
              moderationFlagsData={adminModerationFlags}
              masterPlanData={adminMasterPlan}
              billingOverviewData={adminBillingOverview}
              onNavigate={handleNavigate}
              onApproveFreelancer={handleApproveFreelancer}
              onMarkUnderReview={handleMarkVerificationUnderReview}
              onRejectFreelancer={handleRequestFreelancerChanges}
              onRejectVerification={handleRejectFreelancerVerification}
              onSuspendFreelancer={handleSuspendFreelancerVerification}
              onSuspendUser={handleSuspendAdminUser}
              onReactivateUser={handleReactivateAdminUser}
              onAddCategory={handleAddCategory}
              onToggleCategory={handleToggleCategory}
              onInviteStaff={handleInviteStaff}
              onReplySupportTicket={handleAdminReplySupportTicket}
              onUpdateSupportTicketStatus={handleAdminUpdateSupportTicketStatus}
              onDecideDispute={handleAdminDecideDispute}
              onDecideModerationFlag={handleAdminDecideModerationFlag}
              onAssignMasterPlanExpert={handleAdminAssignMasterPlanExpert}
              onCreateBillingRecord={handleAdminCreateBillingRecord}
            />
          )}
        </AdminPortalShell>

        {authModalMode && (
          <AuthSystemModal
            initialScreen={authModalMode}
            onClose={() => setAuthModalMode(null)}
            onSuccess={completeAuthSignIn}
          />
        )}
      </>
    );
  }

  return (
    <div className="h-screen bg-page flex flex-col font-sans overflow-hidden">
      {/* Top Application Shell Header */}
      <Header
        currentRole={currentRole}
        currentAccount={currentAccount}
        subscriptionPlan={subscriptionPlan}
        aiUsageCount={aiUsageCount}
        aiUsageLimit={aiUsageLimit}
        activeView={activeView}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
        isMobileMenuOpen={isMobileMenuOpen}
      />

      {/* Main Body with Sidebar + Content */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <Sidebar
          currentRole={currentRole}
          activeView={activeView}
          onNavigate={handleNavigate}
          growthActionCount={growthActions.filter((a) => a.status === 'To do').length}
          hiringRequestCount={hiringRequests.filter((r) => r.status === 'Requested').length}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <main
          className={`flex-1 w-full min-w-0 ${
            activeView.startsWith('advisor')
              ? 'overflow-hidden flex flex-col pb-14 lg:pb-0'
              : `overflow-y-auto ${
                  currentRole === 'business' || currentRole === 'freelancer'
                    ? 'pb-20 lg:pb-8'
                    : 'pb-8'
                }`
          }`}
        >
          {activeView === 'access-denied' || isUnauthorized ? (
            <AccessDeniedView
              currentAccount={currentAccount}
              attemptedRole={routeState.role}
              onNavigateHome={() => handleNavigate(getRoleHomeView())}
              onOpenAuthModal={() => setAuthModalMode('login')}
            />
          ) : activeView === 'not-found' || routeState.view === 'not-found' ? (
            <NotFoundView onNavigateHome={() => handleNavigate(getRoleHomeView())} />
          ) : activeView === 'service-unavailable' || activeView === 'account-status' ? (
            <SystemStatusView
              type={activeView === 'service-unavailable' ? '503' : '403'}
              currentRole={currentRole}
              onNavigateHome={() => handleNavigate(getRoleHomeView())}
            />
          ) : (
            <>
              {/* Business Onboarding (BUS-01, BUS-02) */}
              {(activeView === 'onboarding' || activeView === 'onboarding-complete') && (
                <OnboardingView
                  profile={businessProfile}
                  onSaveProfile={setBusinessProfile}
                  onPersistStep={handlePersistBusinessStep}
                  onComplete={() => handleNavigate('dashboard')}
                  initialStep={businessProfile.onboardingStep || 1}
                  initialCompleted={activeView === 'onboarding-complete'}
                />
              )}

              {/* Business Dashboard & Profile (BUS-03, BUS-04) */}
              {(activeView === 'dashboard' || activeView === 'business-profile') && (
                <DashboardView
                  profile={businessProfile}
                  recommendations={recommendations}
                  growthActions={growthActions}
                  projects={projects}
                  kpis={kpis}
                  notifications={notifications}
                  onNavigate={handleNavigate}
                  onAcceptRecommendation={handleAcceptRecommendation}
                  onFindProfessionals={handleFindProfessionals}
                />
              )}

              {/* AI Advisor Views (AI-01..05) */}
              {(activeView === 'advisor' ||
                activeView === 'advisor-recommendations' ||
                activeView === 'advisor-recommendation-detail' ||
                activeView === 'advisor-context' ||
                activeView === 'advisor-history') && (
                  <Suspense
                    fallback={
                      <div className="h-[calc(100vh-4.25rem)] flex items-center justify-center bg-page text-xs text-sectext">
                        Loading AIZDIGI AI Advisor...
                      </div>
                    }
                  >
                    <AdvisorView
                      accountId={currentAccount.id}
                      profile={businessProfile}
                      recommendations={recommendations}
                      guidance={advisorGuidance}
                      activeSubView={activeView}
                      selectedRecommendationId={routeState.params.id}
                      onAcceptRecommendation={handleAcceptRecommendation}
                      onCreateGrowthAction={handleCreateAdvisorGrowthAction}
                      onConsumeUsage={handleConsumeAdvisorUsage}
                      onFindProfessionals={handleFindProfessionals}
                      onNavigate={handleNavigate}
                      onSaveProfile={handleSaveBusinessWorkspaceProfile}
                      aiUsageCount={aiUsageCount}
                      aiUsageLimit={aiUsageLimit}
                    />
                  </Suspense>
                )}

              {/* Growth Plan Views (GROW-01, GROW-02) */}
              {(activeView === 'growth-plan' || activeView === 'growth-plan-detail') && (
                <GrowthPlanView
                  actions={growthActions}
                  selectedActionId={routeState.params.id}
                  onUpdateStatus={handleUpdateGrowthStatus}
                  onAddAction={handleAddGrowthAction}
                  onFindProfessionals={handleFindProfessionals}
                  onNavigate={handleNavigate}
                />
              )}

              {/* Marketplace Views (MARKET-01..04) */}
              {(activeView === 'marketplace' ||
                activeView === 'marketplace-category' ||
                activeView === 'professional-profile' ||
                activeView === 'compare') && (
                  <MarketplaceView
                    freelancers={freelancers}
                    categories={categories}
                    selectedCategoryId={
                      routeState.params.category || routeState.params.slug || selectedCategoryId
                    }
                    selectedProfessionalId={routeState.params.id}
                    initialShowCompare={activeView === 'compare'}
                    initialSearchQuery={marketplaceSearchQuery}
                    onInitiateHiring={handleInitiateHiring}
                    onReportListing={handleReportListing}
                    onNavigate={handleNavigate}
                  />
                )}

              {/* Hiring Views (HIRE-01..05) */}
              {(activeView === 'hiring' ||
                activeView === 'hiring-new' ||
                activeView === 'hiring-detail' ||
                activeView === 'hiring-agreement' ||
                activeView === 'hiring-started') && (
                  <HiringView
                    selectedFreelancer={selectedFreelancerForHiring}
                    requests={hiringRequests}
                    currentRole={currentRole}
                    selectedRequestId={routeState.params.id}
                    initialTab={activeView === 'hiring-new' ? 'create' : undefined}
                    showAgreementForRequestId={
                      activeView === 'hiring-agreement' ? routeState.params.id : undefined
                    }
                    isStartedRequestId={
                      activeView === 'hiring-started' ? routeState.params.id : undefined
                    }
                    onSendHiringRequest={handleSendHiringRequest}
                    onAcceptLatestProposal={(
                      reqId: string,
                      ver: number,
                      actor: 'business' | 'freelancer'
                    ) => handleAcceptProposal(reqId, ver, actor)}
                    onCounterProposal={handleCounterProposal}
                    onDeclineRequest={handleDeclineRequest}
                    onWithdrawRequest={handleWithdrawRequest}
                    onNavigate={handleNavigate}
                  />
                )}

              {/* Projects Views (PROJ-01, PROJ-02) */}
              {(activeView === 'projects' || activeView === 'project') && (
                <ProjectView
                  projects={projects}
                  currentRole={currentRole}
                  initialProjectId={routeState.params.id}
                  onApproveMilestone={handleApproveMilestone}
                  onRequestChanges={handleRequestChanges}
                  onConfirmProjectCompletion={handleConfirmProjectCompletion}
                  onCreateChangeRequest={handleCreateProjectChangeRequest}
                  onDecideChangeRequest={handleDecideProjectChangeRequest}
                  onReportDispute={handleReportDispute}
                  onNavigate={handleNavigate}
                />
              )}

              {/* Messaging Views (MSG-01, PRO-MSG, EXP-MSG) */}
              {(activeView === 'messaging' ||
                activeView === 'pro-messages' ||
                activeView === 'expert-messages') && (
                  <MessagingView
                    messages={messages}
                    conversations={
                      currentRole === 'business' ||
                      currentRole === 'freelancer' ||
                      currentRole === 'expert'
                        ? conversations
                        : undefined
                    }
                    activeConversationId={activeConversationId}
                    onSelectConversation={(convId) => setActiveConversationId(convId)}
                    onSendMessage={handleSendMessage}
                    onNavigate={handleNavigate}
                    currentRole={currentRole}
                    currentAccount={currentAccount}
                    businessName={businessProfile.name}
                  />
                )}

              {/* Notifications Views (NOTIF-01) */}
              {activeView === 'notifications' && (
                <NotificationsCenterView
                  notifications={notifications}
                  onMarkNotificationRead={handleMarkNotificationRead}
                  onMarkAllNotificationsRead={() => {
                    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                    void apiClient.markAllNotificationsRead().catch(() => undefined);
                  }}
                  onNavigate={handleNavigate}
                />
              )}

              {/* Analytics Views (ANL-01) */}
              {activeView === 'analytics' && (
                <AnalyticsView
                  kpis={kpis}
                  summary={analyticsSummary}
                  onAddMetric={handleAddBusinessMetric}
                  onNavigate={handleNavigate}
                />
              )}

              {/* Plans Views (PLAN-01..04) */}
              {(activeView === 'plans' ||
                activeView === 'subscription' ||
                activeView === 'checkout' ||
                activeView === 'billing') && (
                  <PlansView
                    onNavigate={handleNavigate}
                    currentPlan={subscriptionPlan}
                    billingSummary={businessBilling}
                    activeSubView={
                      activeView === 'subscription'
                        ? 'subscription'
                        : activeView === 'checkout'
                          ? 'checkout'
                          : activeView === 'billing'
                            ? 'billing'
                            : 'plans'
                    }
                    onUpgradePlan={handleUpgradePlan}
                    aiUsageCount={aiUsageCount}
                    aiUsageLimit={aiUsageLimit}
                  />
                )}

              {/* Master Plan Authenticated View (MASTER-02) */}
              {activeView === 'master-plan' && (
                <MasterPlanView
                  onNavigate={handleNavigate}
                  masterPlanData={businessMasterPlan}
                  defaultGoal={businessProfile.goals[0] || businessProfile.primaryChallenges[0] || ''}
                  onSubmitInquiry={handleSubmitMasterPlanInquiry}
                  onDecideScopeChange={handleDecideBusinessMasterPlanScopeChange}
                  onMessageCoordinator={(convId) => {
                    if (convId) setActiveConversationId(convId);
                    handleNavigate('messaging');
                  }}
                />
              )}

              {/* Freelancer Requests Workspace (PRO-REQ): Functional interactive proposal review & counter-proposals */}
              {activeView === 'pro-requests' && (
                <HiringView
                  requests={hiringRequests}
                  currentRole="freelancer"
                  onSendHiringRequest={handleSendHiringRequest}
                  onAcceptLatestProposal={(
                    reqId: string,
                    ver: number,
                    actor: 'business' | 'freelancer'
                  ) => handleAcceptProposal(reqId, ver, actor)}
                  onCounterProposal={handleCounterProposal}
                  onDeclineRequest={handleDeclineRequest}
                  onWithdrawRequest={handleWithdrawRequest}
                  onNavigate={handleNavigate}
                />
              )}

              {/* Freelancer Views (FREE-01..10, PRO-PROJ, PLAN-05) */}
              {(activeView === 'freelancer-dashboard' ||
                activeView === 'pro-onboarding' ||
                activeView === 'pro-profile' ||
                activeView === 'pro-services' ||
                activeView === 'pro-portfolio' ||
                activeView === 'pro-certifications' ||
                activeView === 'pro-availability' ||
                activeView === 'pro-verification' ||
                activeView === 'pro-preview' ||
                activeView === 'pro-reviews' ||
                activeView === 'pro-projects' ||
                activeView === 'pro-account') && (
                  <FreelancerDashboardView
                    freelancer={currentFreelancer}
                    categories={categories}
                    projects={projects}
                    requests={hiringRequests}
                    activeSubView={activeView}
                    onNavigate={handleNavigate}
                    onUploadDeliverable={handleUploadDeliverable}
                    onUpdateProfile={async (payload) => {
                      const res = await apiClient.updateMyFreelancerProfile(payload);
                      setMyFreelancerProfile(res.freelancer);
                    }}
                    onUpdateServices={async (categoryIds, pricingModel, rateAmount) => {
                      const res = await apiClient.setMyFreelancerServices(
                        categoryIds.map((catId, idx) => ({
                          categoryIdOrSlug: catId,
                          pricingModel,
                          rateAmount,
                          isPrimary: idx === 0,
                        }))
                      );
                      setMyFreelancerProfile(res.freelancer);
                    }}
                    onAddPortfolio={async ({ title, categoryIdOrSlug, externalUrl, file }) => {
                      let fileId: string | undefined;
                      if (file) {
                        const up = await apiClient.uploadFile(file, 'PORTFOLIO_WORK');
                        fileId = up.file.id;
                      }
                      const res = await apiClient.addPortfolioItem({
                        title,
                        categoryIdOrSlug,
                        externalUrl,
                        fileId,
                      });
                      setMyFreelancerProfile(res.freelancer);
                    }}
                    onRemovePortfolio={async (itemId) => {
                      const res = await apiClient.removePortfolioItem(itemId);
                      setMyFreelancerProfile(res.freelancer);
                    }}
                    onAddCertification={async ({ name, issuer, issueYear, credentialUrl, file }) => {
                      let fileId: string | undefined;
                      if (file) {
                        const up = await apiClient.uploadFile(file, 'CERTIFICATION_DOC');
                        fileId = up.file.id;
                      }
                      const res = await apiClient.addCertification({
                        name,
                        issuer,
                        issueYear,
                        credentialUrl,
                        fileId,
                      });
                      setMyFreelancerProfile(res.freelancer);
                    }}
                    onRemoveCertification={async (certId) => {
                      const res = await apiClient.removeCertification(certId);
                      setMyFreelancerProfile(res.freelancer);
                    }}
                    onSubmitVerification={async ({ identityDocType, portfolioLink, notes, file }) => {
                      let verificationDocFileId: string | undefined;
                      if (file) {
                        const up = await apiClient.uploadFile(file, 'VERIFICATION_DOC');
                        verificationDocFileId = up.file.id;
                      }
                      const res = await apiClient.submitFreelancerVerification({
                        identityDocType,
                        portfolioLink,
                        notes,
                        verificationDocFileId,
                      });
                      setMyFreelancerProfile(res.freelancer);
                    }}
                  />
                )}

              {/* Admin Views (ADMIN-01..20) */}
              {(activeView === 'admin-dashboard' || activeView.startsWith('admin-')) && (
                <AdminDashboardView
                  freelancers={freelancers}
                  categories={categories}
                  activeSubView={activeView}
                  selectedProfileId={
                    activeView === 'admin-verification-detail' ? routeState.params.id : undefined
                  }
                  auditLogsData={adminAuditLogs}
                  usersData={adminUsers}
                  statsData={adminStats}
                  supportTicketsData={adminSupportTickets}
                  disputesData={adminDisputes}
                  moderationFlagsData={adminModerationFlags}
                  masterPlanData={adminMasterPlan}
                  billingOverviewData={adminBillingOverview}
                  onNavigate={handleNavigate}
                  onApproveFreelancer={handleApproveFreelancer}
                  onMarkUnderReview={handleMarkVerificationUnderReview}
                  onRejectFreelancer={handleRequestFreelancerChanges}
                  onRejectVerification={handleRejectFreelancerVerification}
                  onSuspendFreelancer={handleSuspendFreelancerVerification}
                  onSuspendUser={handleSuspendAdminUser}
                  onReactivateUser={handleReactivateAdminUser}
                  onAddCategory={handleAddCategory}
                  onToggleCategory={handleToggleCategory}
                  onInviteStaff={handleInviteStaff}
                  onReplySupportTicket={handleAdminReplySupportTicket}
                  onUpdateSupportTicketStatus={handleAdminUpdateSupportTicketStatus}
                  onDecideDispute={handleAdminDecideDispute}
                  onDecideModerationFlag={handleAdminDecideModerationFlag}
                  onAssignMasterPlanExpert={handleAdminAssignMasterPlanExpert}
                  onCreateBillingRecord={handleAdminCreateBillingRecord}
                />
              )}

              {/* Expert Workspace Views (EXP-01..04) */}
              {(activeView === 'expert-dashboard' ||
                activeView === 'expert-client' ||
                activeView === 'expert-reports' ||
                activeView === 'expert-changes') && (
                  <ExpertWorkspaceView
                    currentAccount={currentAccount}
                    clients={expertClients}
                    initialMeetings={expertMeetings}
                    initialScopeChanges={expertScopeChanges}
                    selectedClientId={routeState.params.id}
                    activeSubView={activeView}
                    onCreateReport={handleCreateExpertReport}
                    onCreateScopeChange={handleCreateExpertScopeChange}
                    onDecideScopeChange={handleDecideExpertScopeChange}
                    onMessageClient={(client) => {
                      if (client.conversationId) setActiveConversationId(client.conversationId);
                      handleNavigate('expert-messages');
                    }}
                    onNavigate={handleNavigate}
                  />
                )}

              {/* Settings Views (SET-01, PRO-SET, EXP-SET) */}
              {(activeView === 'settings' ||
                activeView === 'pro-settings' ||
                activeView === 'expert-settings') && (
                  <SettingsView
                    profile={businessProfile}
                    currentRole={currentRole}
                    currentAccount={currentAccount}
                    notificationPrefs={notificationPrefs}
                    onSaveProfile={handleSaveBusinessWorkspaceProfile}
                    onUpdateAccount={handleUpdateAccountSettings}
                    onUpdateNotificationPrefs={handleUpdateNotificationPrefs}
                    onExportData={() => apiClient.exportWorkspaceData()}
                    onCloseAccount={handleCloseAccount}
                    onNavigate={handleNavigate}
                    hasActiveProjects={projects.some((p) => p.status === 'Active')}
                  />
                )}

              {/* Support Views (SUP-01, PRO-SUP, EXP-SUP) */}
              {(activeView === 'support' ||
                activeView === 'help-support' ||
                activeView === 'pro-support' ||
                activeView === 'expert-support') && (
                  <HelpSupportView
                    currentRole={currentRole}
                    currentAccount={currentAccount}
                    tickets={mySupportTickets}
                    onCreateTicket={handleCreateSupportTicket}
                    onReplyTicket={handleReplySupportTicket}
                    onNavigate={handleNavigate}
                  />
                )}
            </>
          )}
        </main>
      </div>

      {/* Overlay Auth Modal when opened from authenticated guard */}
      {authModalMode && (
        <AuthSystemModal
          initialScreen={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSuccess={completeAuthSignIn}
        />
      )}

      {/* Mobile More Drawer Sheet */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-brand-dark/50 backdrop-blur-sm lg:hidden flex justify-end">
          <div className="w-72 bg-surface h-full shadow-elevated p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-xs font-semibold text-sectext">
                  {currentRole === 'business'
                    ? 'Business menu'
                    : currentRole === 'freelancer'
                      ? 'Freelancer menu'
                      : currentRole === 'expert'
                        ? 'Expert menu'
                        : 'Admin menu'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-1 text-sectext hover:text-bodytext"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {currentRole === 'business' && (
                <div className="space-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => handleNavigate('hiring')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <FileCheck className="w-4 h-4 text-brand" />
                    <span>Hiring & Proposals</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('projects')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <FolderKanban className="w-4 h-4 text-brand" />
                    <span>Projects</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('messaging')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <MessageSquare className="w-4 h-4 text-brand" />
                    <span>Messages</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('analytics')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <BarChart3 className="w-4 h-4 text-brand" />
                    <span>Analytics</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('plans')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <CreditCard className="w-4 h-4 text-brand" />
                    <span>Plans & Billing</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('master-plan')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <Crown className="w-4 h-4 text-amber-600" />
                    <span>Master Plan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('settings')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <Settings className="w-4 h-4 text-sectext" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('support')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <HelpCircle className="w-4 h-4 text-sectext" />
                    <span>Support</span>
                  </button>
                </div>
              )}

              {currentRole === 'freelancer' && (
                <div className="space-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => handleNavigate('pro-profile')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <User className="w-4 h-4 text-verify" />
                    <span>Profile & Portfolio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('pro-verification')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <FileCheck className="w-4 h-4 text-verify" />
                    <span>Verification</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('pro-account')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <Wallet className="w-4 h-4 text-verify" />
                    <span>Account & Fees</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('pro-settings')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <Settings className="w-4 h-4 text-sectext" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('pro-support')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <HelpCircle className="w-4 h-4 text-sectext" />
                    <span>Support</span>
                  </button>
                </div>
              )}

              {currentRole === 'expert' && (
                <div className="space-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => handleNavigate(getRoleHomeView())}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <LayoutDashboard className="w-4 h-4 text-brand" />
                    <span>Workspace Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('expert-messages')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <MessageSquare className="w-4 h-4 text-brand" />
                    <span>Messages</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('expert-support')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-bodytext hover:bg-secbg"
                  >
                    <HelpCircle className="w-4 h-4 text-sectext" />
                    <span>Support</span>
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-line text-[11px] text-sectext">
              AIZDIGI Workspace • {currentAccount.name}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar — Business (Home · Advisor · Growth Plan · Marketplace · More) */}
      {currentRole === 'business' && (
        <nav
          aria-label="Mobile Navigation"
          className="fixed bottom-0 left-0 right-0 z-30 lg:hidden bg-surface border-t border-line shadow-elevated flex items-center justify-around h-14 px-2"
        >
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${activeView === 'dashboard' ? 'text-brand' : 'text-sectext hover:text-bodytext'
              }`}
          >
            <LayoutDashboard className="w-4 h-4 mb-0.5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('advisor')}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${activeView.startsWith('advisor') ? 'text-ai' : 'text-sectext hover:text-bodytext'
              }`}
          >
            <Sparkles className="w-4 h-4 mb-0.5 text-ai" />
            <span>Advisor</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('growth-plan')}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${activeView.startsWith('growth-plan')
              ? 'text-brand'
              : 'text-sectext hover:text-bodytext'
              }`}
          >
            <Compass className="w-4 h-4 mb-0.5" />
            <span>Growth Plan</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('marketplace')}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${activeView.startsWith('marketplace') || activeView === 'professional-profile'
              ? 'text-brand'
              : 'text-sectext hover:text-bodytext'
              }`}
          >
            <ShoppingBag className="w-4 h-4 mb-0.5" />
            <span>Marketplace</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${isMobileMenuOpen ? 'text-brand' : 'text-sectext hover:text-bodytext'
              }`}
          >
            <Menu className="w-4 h-4 mb-0.5" />
            <span>More</span>
          </button>
        </nav>
      )}

      {/* Mobile Bottom Navigation Bar — Freelancer (Home · Requests · Projects · Messages · More) */}
      {currentRole === 'freelancer' && (
        <nav
          aria-label="Freelancer Mobile Navigation"
          className="fixed bottom-0 left-0 right-0 z-30 lg:hidden bg-surface border-t border-line shadow-elevated flex items-center justify-around h-14 px-2"
        >
          <button
            type="button"
            onClick={() => handleNavigate('freelancer-dashboard')}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${activeView === 'freelancer-dashboard'
              ? 'text-verify'
              : 'text-sectext hover:text-bodytext'
              }`}
          >
            <LayoutDashboard className="w-4 h-4 mb-0.5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('pro-requests')}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${activeView === 'pro-requests' ? 'text-verify' : 'text-sectext hover:text-bodytext'
              }`}
          >
            <Inbox className="w-4 h-4 mb-0.5" />
            <span>Requests</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('pro-projects')}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${activeView === 'pro-projects' ? 'text-verify' : 'text-sectext hover:text-bodytext'
              }`}
          >
            <FolderKanban className="w-4 h-4 mb-0.5" />
            <span>Projects</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('pro-messages')}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${activeView === 'pro-messages' ? 'text-verify' : 'text-sectext hover:text-bodytext'
              }`}
          >
            <MessageSquare className="w-4 h-4 mb-0.5" />
            <span>Messages</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-semibold transition-colors ${isMobileMenuOpen ? 'text-verify' : 'text-sectext hover:text-bodytext'
              }`}
          >
            <Menu className="w-4 h-4 mb-0.5" />
            <span>More</span>
          </button>
        </nav>
      )}
    </div>
  );
}
