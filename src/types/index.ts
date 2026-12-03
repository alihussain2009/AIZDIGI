export type UserRole = 'business' | 'freelancer' | 'admin' | 'expert' | 'guest';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  avatar?: string;
  businessName?: string;
  headline?: string;
}

export type SubscriptionPlanId = 'free' | 'growth' | 'enterprise';

export interface PlanEntitlement {
  planId: SubscriptionPlanId;
  name: string;
  aiUsageLimit: number;
  priceINR: number;
  features: string[];
}

export interface BusinessProfile {
  id: string;
  name: string;
  industry: string;
  type: string;
  stage: 'Idea' | 'Early Stage' | 'Growing' | 'Established';
  location: string;
  targetAudience: string;
  goals: string[];
  monthlyBudget: string;
  currentPresence: 'None' | 'Basic' | 'Established';
  websiteUrl?: string;
  socialMediaStatus?: string;
  marketingActivities: string[];
  teamSize: string;
  primaryChallenges: string[];
  completeness: number;
  onboardingStep?: number;
  onboardingCompleted?: boolean;
  onboardingCompletedAt?: string | null;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  count: number;
  retired?: boolean;
}

export interface AIRecommendation {
  id: string;
  title: string; // WHAT (Verb-first)
  reason: string; // WHY (Grounded in business context)
  priority: 'High' | 'Medium' | 'Low'; // PRIORITY
  serviceCategoryId?: string; // WHAT SERVICE
  serviceCategoryName?: string;
  dependencies: string[];
  risks: string[];
  nextStep: string; // WHAT NEXT
  status: 'New' | 'Accepted' | 'Snoozed' | 'Dismissed';
  confidence?: 'Higher confidence' | 'Standard confidence';
  factsUsed: string[];
  snoozedUntil?: string;
  dismissReason?: string;
}

export interface GrowthAction {
  id: string;
  recommendationId?: string;
  title: string;
  reason: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'To do' | 'In progress' | 'Snoozed' | 'Completed' | 'Dismissed';
  serviceCategoryId?: string;
  serviceCategoryName?: string;
  snoozeUntil?: string;
  linkedProjectId?: string;
  linkedHiringRequestId?: string;
  origin: string;
  dependencies?: string[];
}

export interface FreelancerProfile {
  id: string;
  userId?: string;
  name: string;
  email?: string;
  headline: string;
  avatar: string;
  categories: string[];
  serviceDetails?: Array<{
    id: string;
    categoryId: string;
    categoryCode: string;
    categorySlug: string;
    categoryName: string;
    customTitle?: string;
    pricingModel: string;
    rateAmount: number;
    isPrimary: boolean;
  }>;
  skills: string[];
  languages?: string[];
  experienceYears: number;
  location: string;
  serviceArea?: string;
  availability: 'Available now' | 'Available in 1 week' | 'Limited availability' | 'Unavailable';
  pricingModel: 'Hourly' | 'Daily' | 'Project' | 'Milestone' | 'Campaign' | 'Custom';
  startingPrice: number;
  verificationStatus: 'Approved' | 'Under review' | 'Pending' | 'Changes requested' | 'Rejected' | 'Suspended';
  rawVerificationStatus?: string;
  verificationFeedback?: string;
  isPublished?: boolean;
  submittedAt?: string | null;
  approvedAt?: string | null;
  identityDocType?: string;
  verificationDocFile?: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    downloadUrl: string;
  };
  verifiedBadges: {
    identity: boolean;
    workSamples: boolean;
    certifications: boolean;
  };
  certifications: {
    id?: string;
    name: string;
    issuer: string;
    year: number;
    credentialUrl?: string;
    fileId?: string;
    downloadUrl?: string;
    verified: boolean;
  }[];
  portfolio: {
    id: string;
    title: string;
    description?: string;
    externalUrl?: string;
    image: string;
    fileId?: string;
    downloadUrl?: string;
    category: string;
    categoryId?: string;
  }[];
  verificationHistory?: Array<{
    id: string;
    decision: string;
    reason?: string;
    actorName: string;
    actorRole?: string;
    createdAt: string;
  }>;
  rating: number;
  reviewCount: number;
  bio: string;
}

export interface HiringProposalVersion {
  version: number;
  proposedBy: 'business' | 'freelancer';
  createdAt: string;
  budget: number;
  timeline: string;
  pricingModel: string;
  scopeRequirements: string;
  notes?: string;
}

export interface HiringRequest {
  id: string;
  freelancerId: string;
  freelancerName: string;
  freelancerAvatar: string;
  serviceCategory: string;
  projectTitle: string;
  scopeRequirements: string;
  budget: number;
  timeline: string;
  pricingModel: string;
  status: 'Requested' | 'Negotiating' | 'Accepted' | 'Declined' | 'Withdrawn' | 'Expired';
  originRecommendationId?: string;
  createdDate: string;
  currentVersion: number;
  proposals: HiringProposalVersion[];
  businessAcceptedVersion: number | null;
  freelancerAcceptedVersion: number | null;
  acceptedByBusiness: boolean;
  acceptedByFreelancer: boolean;
  declineReason?: string;
}

export interface ProjectDeliverableFile {
  name: string;
  url?: string;
  uploadedAt: string;
  version: number;
  size?: string;
  notes?: string;
  fileBlob?: Blob;
  isSimulated?: boolean;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  amount: number;
  status: 'Upcoming' | 'Due soon' | 'Delivered' | 'Approved' | 'Changes requested';
  changeRequestFeedback?: string;
  deliverableFile?: ProjectDeliverableFile;
  deliverableHistory?: ProjectDeliverableFile[];
}

export interface Project {
  id: string;
  hiringRequestId: string;
  engagementId?: string;
  conversationId?: string;
  title: string;
  freelancerId: string;
  freelancerName: string;
  freelancerAvatar: string;
  businessName: string;
  serviceCategory: string;
  status: 'Active' | 'On hold' | 'Completion pending' | 'Completed' | 'Cancelled';
  rawStatus?: string;
  progressPercentage: number;
  agreedTerms: {
    scope: string;
    totalAmount: number;
    timeline: string;
    pricingModel: string;
    acceptedDate: string;
    version: number;
  };
  milestones: ProjectMilestone[];
  activities?: Array<{
    id: string;
    action: string;
    summary: string;
    createdAt: string;
  }>;
  changeRequests?: Array<{
    id: string;
    title: string;
    reason: string;
    impact?: string;
    status: string;
    decisionNote?: string;
    createdAt: string;
  }>;
  isManagedByMasterPlan?: boolean;
}

export interface ConversationSummary {
  id: string;
  projectId?: string;
  projectTitle?: string;
  hiringRequestId?: string;
  title: string;
  counterpartyName: string;
  counterpartyRole: string;
  counterpartyAvatar: string;
  unreadCount: number;
  lastMessageSnippet: string;
  lastMessageAt: string;
}

export interface Message {
  id: string;
  conversationId?: string;
  projectId: string;
  senderId: string;
  senderName: string;
  senderRole: 'business' | 'freelancer' | 'admin' | 'expert' | 'system';
  text: string;
  timestamp: string;
  attachment?: {
    id?: string;
    name: string;
    type: string;
    size: string;
    downloadUrl?: string;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'ai' | 'hiring' | 'project' | 'verification' | 'system';
  screenId?: string;
  link?: string;
  recordId?: string;
}

export interface KPIMetric {
  id: string;
  label: string;
  value: string;
  change: string;
  source: string;
  updatedDate: string;
  unit?: string;
}

export interface AdminAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  targetId: string;
  targetType: 'user' | 'verification' | 'category' | 'plan' | 'dispute' | 'support' | 'freelancer' | 'project';
  reason?: string;
  details: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  userEmail: string;
  userName: string;
  role: UserRole;
  category: string;
  status: 'Open' | 'In progress' | 'In review' | 'Resolved';
  rawStatus?: string;
  priority: 'High' | 'Medium' | 'Low';
  createdAt: string;
  updatedAt?: string;
  messages: { id?: string; sender: string; senderRole?: string; text: string; time: string }[];
}

export interface DisputeCase {
  id: string;
  projectId?: string;
  projectTitle: string;
  businessName: string;
  freelancerName: string;
  reporterName?: string;
  reason: string;
  amount: number;
  status: 'Open' | 'Under review' | 'Resolved' | 'Dismissed';
  rawStatus?: string;
  createdAt: string;
  resolution?: string;
}

export interface ModerationFlagItem {
  id: string;
  targetType: 'FREELANCER_PROFILE' | 'PROJECT' | 'OTHER';
  targetId: string;
  targetLabel: string;
  reason: string;
  status: 'OPEN' | 'ACTION_TAKEN' | 'DISMISSED';
  decisionNote?: string;
  reporterName: string;
  reporterEmail: string;
  createdAt: string;
}

export interface BillingRecordItem {
  id: string;
  businessId?: string;
  businessName?: string;
  planId: SubscriptionPlanId;
  description: string;
  amountInr: number;
  paymentMode: 'FREE_TIER' | 'MANUAL_RECORD' | 'PROVISIONAL_UNBILLED';
  statusLabel: string;
  referenceCode?: string;
  notes?: string;
  recordedByName?: string;
  createdAt: string;
}

export interface BusinessBillingSummary {
  subscription: {
    id: string;
    planId: SubscriptionPlanId;
    planName: string;
    status: string;
    aiUsageCount: number;
    aiUsageLimit: number;
    aiUsageMonth: string;
    paymentGatewayConfigured: boolean;
  };
  records: BillingRecordItem[];
}

export interface AdminBillingOverview {
  gatewayConfigured: boolean;
  plans: Array<{
    planId: SubscriptionPlanId;
    name: string;
    priceINR: number;
    aiUsageLimit: number;
    features: string[];
  }>;
  businesses: Array<{
    id: string;
    name: string;
    ownerName: string;
    ownerEmail: string;
  }>;
  subscriptions: Array<{
    id: string;
    businessId: string;
    businessName: string;
    ownerEmail: string;
    planId: SubscriptionPlanId;
    status: string;
    aiUsageCount: number;
    aiUsageLimit: number;
    aiUsageMonth: string;
    updatedAt: string;
  }>;
  records: BillingRecordItem[];
}

export interface MasterPlanInquiryItem {
  id: string;
  businessId?: string;
  businessName?: string;
  ownerName?: string;
  ownerEmail?: string;
  focusOption: 'sprint' | 'ongoing' | 'custom';
  businessGoal: string;
  preferredStart: string;
  message: string;
  status: 'NEW' | 'ASSIGNED' | 'CLOSED';
  assignedExpertId?: string;
  assignedExpertName?: string;
  createdAt: string;
}

export interface BusinessMasterPlanData {
  inquiries: MasterPlanInquiryItem[];
  engagement: {
    id: string;
    expertName: string;
    expertEmail: string;
    serviceFocus: string;
    agreedScope: string[];
    nextDueItem: string;
    nextDueDate: string;
    status: string;
    conversationId?: string;
    reports: ExpertMeetingReport[];
    scopeChanges: ExpertScopeChange[];
  } | null;
}

export interface AdminMasterPlanOverview {
  experts: Array<{ id: string; fullName: string; email: string }>;
  inquiries: MasterPlanInquiryItem[];
  engagements: Array<{
    id: string;
    businessId: string;
    businessName: string;
    ownerName: string;
    expertUserId: string;
    expertName: string;
    serviceFocus: string;
    status: string;
    nextDueItem: string;
    nextDueDate: string;
    reportsCount: number;
    scopeChangesCount: number;
    updatedAt: string;
  }>;
}

export interface NotificationPreferences {
  emailRecs: boolean;
  emailHiring: boolean;
  emailMilestones: boolean;
  emailMarketing: boolean;
}

export interface ContentReport {
  id: string;
  targetType: 'profile' | 'message' | 'portfolio';
  targetId: string;
  targetName: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'Pending' | 'Action taken' | 'Dismissed';
  createdAt: string;
}

export interface ExpertMeetingReport {
  id: string;
  clientId: string;
  date: string;
  mode: 'Online call' | 'In-person' | 'Written update';
  title: string;
  summary: string;
  nextSteps: string[];
  attendees: string[];
}

export interface ExpertScopeChange {
  id: string;
  clientId: string;
  title: string;
  requestedBy: string;
  reason: string;
  impact: string;
  status: 'Pending review' | 'Approved' | 'Declined';
  createdAt: string;
}

export interface ExpertAssignedClient {
  id: string;
  businessName: string;
  ownerName: string;
  industry: string;
  location: string;
  serviceFocus: string;
  stageSummary?: string;
  nextDueItem: string;
  nextDueDate: string;
  status: 'Active' | 'Needs attention' | 'Completed';
  assignedExpertId: string;
  agreedScope: string[];
  linkedProjectId?: string;
  conversationId?: string;
}

export interface AdminUserSummary {
  id: string;
  fullName: string;
  email: string;
  role: 'BUSINESS' | 'FREELANCER' | 'ADMIN' | 'EXPERT';
  status: 'UNVERIFIED' | 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  lastLoginAt: string | null;
  businessName?: string;
  freelancerProfileId?: string;
  verificationStatus?: string;
  isPublished?: boolean;
}

export interface AdminStats {
  totalUsers: number;
  businessUsers: number;
  freelancerUsers: number;
  staffUsers: number;
  pendingReviewQueue: number;
  draftProfiles: number;
  approvedProfiles: number;
  rejectedProfiles: number;
  suspendedProfiles: number;
  activeCategories: number;
  activeHiringRequests: number;
  activeProjects: number;
  openSupportTickets?: number;
  openDisputes?: number;
  openModerationFlags?: number;
  masterPlanInquiries?: number;
  activeMasterPlanEngagements?: number;
  billingRecordsCount?: number;
  aiProviderConfigured?: boolean;
}

export interface BusinessAnalyticsSummary {
  totalRequests: number;
  acceptedRequests: number;
  activeProjects: number;
  completedProjects: number;
  milestonesTotal: number;
  milestonesApproved: number;
  milestonesDelivered: number;
  growthTotal: number;
  growthDone: number;
  profileCompleteness: number;
  integrationsConfigured: boolean;
}

export interface AdvisorGuidanceResponse {
  providerConfigured: boolean;
  providerName: string | null;
  mode: string;
  missingConfigurationNote: string | null;
  planId: SubscriptionPlanId;
  aiUsageCount: number;
  aiUsageLimit: number;
  recommendations: AIRecommendation[];
}

export interface AdvisorUsageConsumeResponse {
  planId: SubscriptionPlanId;
  aiUsageCount: number;
  aiUsageLimit: number;
  aiUsageMonth: string;
}

export interface AdminStaffInviteResult {
  email: string;
  role: 'ADMIN' | 'EXPERT';
  expiresAt: string;
  inviteUrl: string;
}


