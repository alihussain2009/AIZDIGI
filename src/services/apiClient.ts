import type {
  AdminAuditLog,
  AdminBillingOverview,
  AdminMasterPlanOverview,
  AdminStaffInviteResult,
  AdminStats,
  AdminUserSummary,
  AdvisorGuidanceResponse,
  AdvisorUsageConsumeResponse,
  BusinessAnalyticsSummary,
  BusinessBillingSummary,
  BusinessMasterPlanData,
  BusinessProfile,
  ConversationSummary,
  DisputeCase,
  ExpertAssignedClient,
  ExpertMeetingReport,
  ExpertScopeChange,
  FreelancerProfile,
  GrowthAction,
  HiringRequest,
  KPIMetric,
  Message,
  ModerationFlagItem,
  NotificationItem,
  NotificationPreferences,
  Project,
  ServiceCategory,
  SupportTicket,
  UserAccount,
} from '../types';

export type StoredFilePurpose =
  | 'PORTFOLIO_WORK'
  | 'CERTIFICATION_DOC'
  | 'VERIFICATION_DOC'
  | 'PROJECT_DELIVERABLE'
  | 'HIRING_ATTACHMENT'
  | 'MESSAGE_ATTACHMENT';

export interface StoredFileDto {
  id: string;
  purpose: StoredFilePurpose;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
  createdAt: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message || 'Request failed');
    this.name = 'ApiClientError';
    this.status = status;
    this.code = payload.code || 'HTTP_ERROR';
    this.details = payload.details;
    this.requestId = payload.requestId;
  }
}

export interface AuthSessionResponse {
  user: UserAccount & {
    status?: 'UNVERIFIED' | 'ACTIVE' | 'SUSPENDED';
    emailVerifiedAt?: string | null;
  };
  csrfToken: string;
  business: BusinessProfile | null;
}

export interface RegisterResponse extends AuthSessionResponse {
  message?: string;
}

export interface MessageResponse {
  message: string;
}

export interface PublicServicesResponse {
  categories: Array<{
    id: string;
    code: string;
    slug: string;
    name: string;
    description: string;
    iconName: string;
    sortOrder: number;
  }>;
  total: number;
}

const API_BASE = '/api/v1';
let inMemoryCsrfToken: string | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const match = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('aizdigi_csrf='));
  if (!match) {
    return null;
  }
  return decodeURIComponent(match.slice('aizdigi_csrf='.length)) || null;
}

export function setApiCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const csrfToken = readCsrfCookie() || inMemoryCsrfToken;
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiClientError(0, {
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the AIZDIGI backend server. Please verify the API is running.',
    });
  }

  let parsed: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    parsed = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const errorObj = (parsed as { error?: ApiErrorPayload } | null)?.error;
    throw new ApiClientError(
      response.status,
      errorObj || {
        code: 'HTTP_ERROR',
        message: response.statusText || 'Unexpected server error.',
      }
    );
  }

  const maybeCsrf = (parsed as { csrfToken?: string } | null)?.csrfToken;
  if (typeof maybeCsrf === 'string' && maybeCsrf.length > 0) {
    inMemoryCsrfToken = maybeCsrf;
  }

  return parsed as T;
}

export const apiClient = {
  getCurrentSession(): Promise<AuthSessionResponse> {
    return requestJson<AuthSessionResponse>('/auth/me');
  },

  register(payload: {
    fullName: string;
    email: string;
    password: string;
    role: 'business' | 'freelancer';
  }): Promise<RegisterResponse> {
    return requestJson<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthSessionResponse> {
    return requestJson<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async logout(): Promise<void> {
    try {
      await requestJson<MessageResponse>('/auth/logout', {
        method: 'POST',
      });
    } finally {
      inMemoryCsrfToken = null;
    }
  },

  forgotPassword(payload: { email: string }): Promise<MessageResponse> {
    return requestJson<MessageResponse>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  resetPassword(payload: {
    token?: string;
    email?: string;
    code?: string;
    newPassword: string;
  }): Promise<MessageResponse> {
    return requestJson<MessageResponse>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  acceptStaffInvite(payload: {
    token: string;
    fullName: string;
    password: string;
  }): Promise<AuthSessionResponse> {
    return requestJson<AuthSessionResponse>('/auth/accept-invite', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMyBusiness(): Promise<{ business: BusinessProfile }> {
    return requestJson<{ business: BusinessProfile }>('/businesses/me');
  },

  saveMyBusiness(
    payload: Partial<BusinessProfile> & {
      source?: 'onboarding' | 'business_profile' | 'advisor_context';
    }
  ): Promise<{ business: BusinessProfile }> {
    return requestJson<{ business: BusinessProfile }>('/businesses/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async getServices(): Promise<ServiceCategory[]> {
    const res = await requestJson<PublicServicesResponse>('/services');
    return res.categories.map((cat) => ({
      id: cat.code || cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      iconName: cat.iconName,
      count: 0,
    }));
  },

  uploadFile(file: File, purpose: StoredFilePurpose): Promise<{ file: StoredFileDto }> {
    const formData = new FormData();
    formData.append('purpose', purpose);
    formData.append('file', file);
    return requestJson<{ file: StoredFileDto }>('/files/upload', {
      method: 'POST',
      body: formData,
    });
  },

  // Freelancer Workspace
  getMyFreelancerProfile(): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson<{ freelancer: FreelancerProfile }>('/freelancers/me');
  },

  updateMyFreelancerProfile(payload: {
    headline?: string;
    bio?: string;
    avatarUrl?: string;
    experienceYears?: number;
    location?: string;
    serviceArea?: string;
    languages?: string[];
    skills?: string[];
    pricingModel?: string;
    startingPrice?: number;
    availability?: string;
  }): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson<{ freelancer: FreelancerProfile }>('/freelancers/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  setMyFreelancerServices(
    services: Array<{
      categoryIdOrSlug: string;
      customTitle?: string;
      pricingModel?: string;
      rateAmount?: number;
      isPrimary?: boolean;
    }>
  ): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson<{ freelancer: FreelancerProfile }>('/freelancers/me/services', {
      method: 'PUT',
      body: JSON.stringify({ services }),
    });
  },

  addPortfolioItem(payload: {
    title: string;
    description?: string;
    categoryIdOrSlug?: string;
    externalUrl?: string;
    imageUrl?: string;
    fileId?: string;
  }): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson<{ freelancer: FreelancerProfile }>('/freelancers/me/portfolio', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  removePortfolioItem(itemId: string): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson<{ freelancer: FreelancerProfile }>(
      `/freelancers/me/portfolio/${encodeURIComponent(itemId)}`,
      { method: 'DELETE' }
    );
  },

  addCertification(payload: {
    name: string;
    issuer: string;
    issueYear: number;
    credentialUrl?: string;
    fileId?: string;
  }): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson<{ freelancer: FreelancerProfile }>('/freelancers/me/certifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  removeCertification(certId: string): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson<{ freelancer: FreelancerProfile }>(
      `/freelancers/me/certifications/${encodeURIComponent(certId)}`,
      { method: 'DELETE' }
    );
  },

  submitFreelancerVerification(payload: {
    identityDocType: string;
    portfolioLink?: string;
    notes?: string;
    verificationDocFileId?: string;
  }): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson<{ freelancer: FreelancerProfile }>('/freelancers/me/verification/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Marketplace
  searchMarketplace(params: Record<string, string | number | undefined> = {}): Promise<{
    freelancers: FreelancerProfile[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '' && v !== 'All') {
        qs.set(k, String(v));
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson(`/marketplace/freelancers${suffix}`);
  },

  getMarketplaceFreelancer(id: string): Promise<{ freelancer: FreelancerProfile }> {
    return requestJson(`/marketplace/freelancers/${encodeURIComponent(id)}`);
  },

  // Admin Verification, Users, Categories, Staff & Audit
  getAdminStats(): Promise<{ stats: AdminStats }> {
    return requestJson('/admin/stats');
  },

  listAdminVerifications(status = 'ALL'): Promise<{ verifications: FreelancerProfile[] }> {
    return requestJson(`/admin/verifications?status=${encodeURIComponent(status)}`);
  },

  markVerificationUnderReview(freelancerId: string): Promise<{ verification: FreelancerProfile }> {
    return requestJson(`/admin/verifications/${encodeURIComponent(freelancerId)}/under-review`, {
      method: 'POST',
    });
  },

  approveVerification(
    freelancerId: string,
    payload: {
      reason?: string;
      identityVerified?: boolean;
      workSamplesVerified?: boolean;
      certificationsVerified?: boolean;
    } = {}
  ): Promise<{ verification: FreelancerProfile }> {
    return requestJson(`/admin/verifications/${encodeURIComponent(freelancerId)}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  requestVerificationChanges(
    freelancerId: string,
    reason: string
  ): Promise<{ verification: FreelancerProfile }> {
    return requestJson(`/admin/verifications/${encodeURIComponent(freelancerId)}/request-changes`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  rejectVerification(
    freelancerId: string,
    reason: string
  ): Promise<{ verification: FreelancerProfile }> {
    return requestJson(`/admin/verifications/${encodeURIComponent(freelancerId)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  suspendVerification(
    freelancerId: string,
    reason: string
  ): Promise<{ verification: FreelancerProfile }> {
    return requestJson(`/admin/verifications/${encodeURIComponent(freelancerId)}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  listAdminUsers(params: { q?: string; role?: string; status?: string } = {}): Promise<{
    users: AdminUserSummary[];
  }> {
    const qs = new URLSearchParams();
    if (params.q?.trim()) qs.set('q', params.q.trim());
    if (params.role && params.role !== 'ALL') qs.set('role', params.role);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson(`/admin/users${suffix}`);
  },

  suspendAdminUser(userId: string, reason: string): Promise<{ user: AdminUserSummary }> {
    return requestJson(`/admin/users/${encodeURIComponent(userId)}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  reactivateAdminUser(userId: string): Promise<{ user: AdminUserSummary }> {
    return requestJson(`/admin/users/${encodeURIComponent(userId)}/reactivate`, {
      method: 'POST',
    });
  },

  listAdminCategories(): Promise<{
    categories: Array<{
      id: string;
      code: string;
      slug: string;
      name: string;
      description: string;
      iconName: string;
      sortOrder: number;
      isActive: boolean;
      isRetired: boolean;
    }>;
  }> {
    return requestJson('/admin/categories');
  },

  createAdminCategory(payload: {
    name: string;
    description: string;
    iconName?: string;
  }): Promise<{
    category: {
      id: string;
      code: string;
      slug: string;
      name: string;
      description: string;
      iconName: string;
      sortOrder: number;
      isActive: boolean;
      isRetired: boolean;
    };
  }> {
    return requestJson('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  toggleAdminCategory(categoryId: string): Promise<{
    category: {
      id: string;
      isActive: boolean;
    };
  }> {
    return requestJson(`/admin/categories/${encodeURIComponent(categoryId)}/toggle`, {
      method: 'POST',
    });
  },

  inviteAdminStaff(payload: {
    email: string;
    fullName?: string;
    role: 'ADMIN' | 'EXPERT';
  }): Promise<{ invite: AdminStaffInviteResult }> {
    return requestJson('/admin/staff/invite', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listAdminAuditLogs(limit = 50): Promise<{ logs: AdminAuditLog[] }> {
    return requestJson(`/admin/audit-logs?limit=${limit}`);
  },

  // Hiring & Proposals
  listHiringRequests(): Promise<{ requests: HiringRequest[] }> {
    return requestJson('/hiring-requests');
  },

  createHiringRequest(payload: {
    freelancerId: string;
    serviceCategoryIdOrSlug?: string;
    serviceCategory?: string;
    projectTitle: string;
    scopeRequirements: string;
    budget: number;
    pricingModel: string;
    timeline: string;
    additionalTerms?: string;
    attachmentFileId?: string;
  }): Promise<{ request: HiringRequest }> {
    return requestJson('/hiring-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createCounterProposal(
    requestId: string,
    payload: {
      budget: number;
      pricingModel?: string;
      timeline: string;
      scopeRequirements: string;
      additionalTerms?: string;
      notes?: string;
      attachmentFileId?: string;
    }
  ): Promise<{ request: HiringRequest }> {
    return requestJson(`/hiring-requests/${encodeURIComponent(requestId)}/counter-proposals`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  acceptProposal(requestId: string, version: number): Promise<{ request: HiringRequest }> {
    return requestJson(`/hiring-requests/${encodeURIComponent(requestId)}/accept`, {
      method: 'POST',
      body: JSON.stringify({ version }),
    });
  },

  declineHiringRequest(requestId: string, reason: string): Promise<{ request: HiringRequest }> {
    return requestJson(`/hiring-requests/${encodeURIComponent(requestId)}/decline`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  withdrawHiringRequest(requestId: string, reason?: string): Promise<{ request: HiringRequest }> {
    return requestJson(`/hiring-requests/${encodeURIComponent(requestId)}/withdraw`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  // Projects, Milestones, Deliverables
  listProjects(): Promise<{ projects: Project[] }> {
    return requestJson('/projects');
  },

  createMilestone(
    projectId: string,
    payload: { title: string; description?: string; dueDateLabel?: string; amount?: number }
  ): Promise<{ project: Project }> {
    return requestJson(`/projects/${encodeURIComponent(projectId)}/milestones`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitDeliverable(
    projectId: string,
    milestoneId: string,
    payload: { fileName: string; fileId?: string; notes?: string }
  ): Promise<{ project: Project }> {
    return requestJson(
      `/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}/deliverables`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  approveMilestone(projectId: string, milestoneId: string): Promise<{ project: Project }> {
    return requestJson(
      `/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}/approve`,
      { method: 'POST' }
    );
  },

  requestMilestoneChanges(
    projectId: string,
    milestoneId: string,
    feedback: string
  ): Promise<{ project: Project }> {
    return requestJson(
      `/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}/request-changes`,
      {
        method: 'POST',
        body: JSON.stringify({ feedback }),
      }
    );
  },

  completeProject(projectId: string): Promise<{ project: Project }> {
    return requestJson(`/projects/${encodeURIComponent(projectId)}/complete`, {
      method: 'POST',
    });
  },

  // Conversations & Persistent Messaging
  listConversations(): Promise<{ conversations: ConversationSummary[] }> {
    return requestJson('/conversations');
  },

  getConversationMessages(
    conversationId: string,
    page = 1,
    limit = 50
  ): Promise<{
    conversation: { id: string; projectId?: string; title: string } | null;
    messages: Message[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    return requestJson(
      `/conversations/${encodeURIComponent(conversationId)}/messages?page=${page}&limit=${limit}`
    );
  },

  sendConversationMessage(
    conversationId: string,
    payload: { body?: string; attachmentFileId?: string }
  ): Promise<{ message: Message }> {
    return requestJson(`/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  markConversationRead(conversationId: string): Promise<{ markedRead: boolean }> {
    return requestJson(`/conversations/${encodeURIComponent(conversationId)}/read`, {
      method: 'POST',
    });
  },

  // Notifications
  listNotifications(): Promise<{ notifications: NotificationItem[] }> {
    return requestJson('/notifications');
  },

  markNotificationRead(id: string): Promise<{ updated: boolean }> {
    return requestJson(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  markAllNotificationsRead(): Promise<{ updated: boolean }> {
    return requestJson('/notifications/read-all', {
      method: 'POST',
    });
  },

  // Account Settings & Privacy
  updateAccount(payload: {
    fullName?: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<{ user: UserAccount; message: string }> {
    return requestJson('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getNotificationPreferences(): Promise<{ preferences: NotificationPreferences }> {
    return requestJson('/auth/me/preferences');
  },

  updateNotificationPreferences(
    payload: Partial<NotificationPreferences>
  ): Promise<{ preferences: NotificationPreferences }> {
    return requestJson('/auth/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  exportWorkspaceData(): Promise<Record<string, unknown>> {
    return requestJson('/auth/me/export');
  },

  closeAccount(confirmation: string): Promise<MessageResponse> {
    return requestJson('/auth/me/close', {
      method: 'POST',
      body: JSON.stringify({ confirmation }),
    });
  },

  // Business Growth Plan, Analytics & Advisor
  listGrowthActions(): Promise<{ actions: GrowthAction[] }> {
    return requestJson('/businesses/me/growth-plan');
  },

  createGrowthAction(payload: {
    title: string;
    reason: string;
    priority: 'High' | 'Medium' | 'Low';
    serviceCategoryId?: string;
    serviceCategoryName?: string;
    origin?: string;
    recommendationKey?: string;
  }): Promise<{ action: GrowthAction }> {
    return requestJson('/businesses/me/growth-plan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateGrowthActionStatus(
    actionId: string,
    status: GrowthAction['status']
  ): Promise<{ action: GrowthAction }> {
    return requestJson(`/businesses/me/growth-plan/${encodeURIComponent(actionId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  getBusinessAnalytics(): Promise<{
    kpis: KPIMetric[];
    summary: BusinessAnalyticsSummary;
  }> {
    return requestJson('/businesses/me/analytics');
  },

  addBusinessMetric(payload: {
    label: string;
    value: string;
    source?: string;
  }): Promise<{ kpis: KPIMetric[]; summary: BusinessAnalyticsSummary }> {
    return requestJson('/businesses/me/metrics', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAdvisorGuidance(): Promise<AdvisorGuidanceResponse> {
    return requestJson('/advisor/guidance');
  },

  consumeAdvisorUsage(): Promise<AdvisorUsageConsumeResponse> {
    return requestJson('/advisor/usage', {
      method: 'POST',
    });
  },

  // Billing & Plans
  getMyBilling(): Promise<BusinessBillingSummary> {
    return requestJson('/billing/me');
  },

  selectMyPlan(planId: 'free' | 'growth' | 'enterprise'): Promise<BusinessBillingSummary> {
    return requestJson('/billing/me/plan', {
      method: 'POST',
      body: JSON.stringify({ planId }),
    });
  },

  getAdminBilling(): Promise<AdminBillingOverview> {
    return requestJson('/admin/billing');
  },

  createAdminBillingRecord(payload: {
    businessId: string;
    planId: 'free' | 'growth' | 'enterprise';
    description: string;
    amountInr: number;
    referenceCode?: string;
    notes?: string;
  }): Promise<AdminBillingOverview> {
    return requestJson('/admin/billing/records', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Project Scope Change Requests
  createProjectChangeRequest(
    projectId: string,
    payload: { title: string; reason: string; impact?: string }
  ): Promise<{ project: Project }> {
    return requestJson(`/projects/${encodeURIComponent(projectId)}/change-requests`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  decideProjectChangeRequest(
    projectId: string,
    crId: string,
    payload: { decision: 'APPROVED' | 'DECLINED'; decisionNote?: string }
  ): Promise<{ project: Project }> {
    return requestJson(
      `/projects/${encodeURIComponent(projectId)}/change-requests/${encodeURIComponent(crId)}/decide`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  // Support, Disputes & Moderation
  listMySupportTickets(): Promise<{ tickets: SupportTicket[] }> {
    return requestJson('/support/tickets');
  },

  createSupportTicket(payload: {
    subject: string;
    category: string;
    message: string;
    priority?: 'Low' | 'Medium' | 'High';
  }): Promise<{ ticket: SupportTicket }> {
    return requestJson('/support/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  replySupportTicket(ticketId: string, body: string): Promise<{ ticket: SupportTicket }> {
    return requestJson(`/support/tickets/${encodeURIComponent(ticketId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
  },

  listMyDisputes(): Promise<{ disputes: DisputeCase[] }> {
    return requestJson('/support/disputes');
  },

  createDispute(payload: {
    projectId?: string;
    title: string;
    reason: string;
    amountInr?: number;
  }): Promise<{ dispute: DisputeCase }> {
    return requestJson('/support/disputes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createModerationFlag(payload: {
    targetType: 'FREELANCER_PROFILE' | 'PROJECT' | 'OTHER';
    targetId: string;
    targetLabel?: string;
    reason: string;
  }): Promise<{ flag: ModerationFlagItem }> {
    return requestJson('/support/moderation-flags', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listAdminSupportTickets(): Promise<{ tickets: SupportTicket[] }> {
    return requestJson('/admin/support/tickets');
  },

  adminReplySupportTicket(
    ticketId: string,
    payload: { body: string; status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' }
  ): Promise<{ ticket: SupportTicket }> {
    return requestJson(`/admin/support/tickets/${encodeURIComponent(ticketId)}/reply`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  adminUpdateSupportTicketStatus(
    ticketId: string,
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  ): Promise<{ ticket: SupportTicket }> {
    return requestJson(`/admin/support/tickets/${encodeURIComponent(ticketId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  listAdminDisputes(): Promise<{ disputes: DisputeCase[] }> {
    return requestJson('/admin/disputes');
  },

  adminDecideDispute(
    disputeId: string,
    payload: { status: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED'; resolutionNote: string }
  ): Promise<{ dispute: DisputeCase }> {
    return requestJson(`/admin/disputes/${encodeURIComponent(disputeId)}/decide`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listAdminModerationFlags(): Promise<{ flags: ModerationFlagItem[] }> {
    return requestJson('/admin/moderation');
  },

  adminDecideModerationFlag(
    flagId: string,
    payload: { decision: 'DISMISSED' | 'ACTION_TAKEN'; decisionNote: string }
  ): Promise<{ flag: ModerationFlagItem }> {
    return requestJson(`/admin/moderation/${encodeURIComponent(flagId)}/decide`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Master Plan & Expert Workspace
  getMyMasterPlan(): Promise<BusinessMasterPlanData> {
    return requestJson('/master-plan/me');
  },

  submitMasterPlanInquiry(payload: {
    focusOption: 'sprint' | 'ongoing' | 'custom';
    businessGoal: string;
    preferredStart: string;
    message: string;
  }): Promise<BusinessMasterPlanData> {
    return requestJson('/master-plan/inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  decideBusinessMasterPlanScopeChange(
    changeId: string,
    payload: { decision: 'APPROVED' | 'DECLINED'; decisionNote?: string }
  ): Promise<BusinessMasterPlanData> {
    return requestJson(`/master-plan/scope-changes/${encodeURIComponent(changeId)}/decide`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listExpertClients(): Promise<{
    clients: ExpertAssignedClient[];
    meetings: ExpertMeetingReport[];
    scopeChanges: ExpertScopeChange[];
  }> {
    return requestJson('/expert/clients');
  },

  createExpertReport(
    engagementId: string,
    payload: {
      title: string;
      mode: 'Online call' | 'In-person' | 'Written update';
      summary: string;
      nextStep?: string;
    }
  ): Promise<{
    clients: ExpertAssignedClient[];
    meetings: ExpertMeetingReport[];
    scopeChanges: ExpertScopeChange[];
  }> {
    return requestJson(`/expert/clients/${encodeURIComponent(engagementId)}/reports`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createExpertScopeChange(
    engagementId: string,
    payload: { title: string; reason: string; impact?: string }
  ): Promise<{
    clients: ExpertAssignedClient[];
    meetings: ExpertMeetingReport[];
    scopeChanges: ExpertScopeChange[];
  }> {
    return requestJson(`/expert/clients/${encodeURIComponent(engagementId)}/scope-changes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  decideExpertScopeChange(
    changeId: string,
    payload: { decision: 'APPROVED' | 'DECLINED'; decisionNote?: string }
  ): Promise<{
    clients: ExpertAssignedClient[];
    meetings: ExpertMeetingReport[];
    scopeChanges: ExpertScopeChange[];
  }> {
    return requestJson(`/expert/scope-changes/${encodeURIComponent(changeId)}/decide`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAdminMasterPlan(): Promise<AdminMasterPlanOverview> {
    return requestJson('/admin/master-plan');
  },

  assignAdminMasterPlanExpert(
    inquiryId: string,
    payload: {
      expertUserId: string;
      serviceFocus?: string;
      agreedScope?: string[];
      nextDueItem?: string;
      nextDueDate?: string;
    }
  ): Promise<AdminMasterPlanOverview> {
    return requestJson(`/admin/master-plan/inquiries/${encodeURIComponent(inquiryId)}/assign`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
