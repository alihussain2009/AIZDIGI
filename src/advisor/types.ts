export type AdvisorCategoryId =
  | 'business-ideas'
  | 'marketing'
  | 'finance-pricing'
  | 'business-growth'
  | 'freelancer-help'
  | 'business-plans';

export interface AdvisorQuestionDefinition {
  id: string;
  categoryId: AdvisorCategoryId;
  text: string;
  shortLabel?: string;
  keywords: string[];
  patterns?: RegExp[];
  serviceCategorySlug?: string;
  serviceCategoryName?: string;
  followUpSuggestions: string[];
}

export interface AdvisorCategoryDefinition {
  id: AdvisorCategoryId;
  title: string;
  subtitle: string;
  accentLabel: string;
  questions: AdvisorQuestionDefinition[];
}

export interface AdvisorMetricCell {
  label: string;
  value: string;
  note?: string;
  highlight?: 'positive' | 'negative' | 'neutral';
}

export interface AdvisorResponseSection {
  title: string;
  kind?: 'profile' | 'estimate' | 'guidance' | 'calculation';
  body?: string;
  items?: string[];
  metrics?: AdvisorMetricCell[];
}

export interface AdvisorActionItem {
  id: string;
  kind: 'growth-plan' | 'marketplace' | 'plans' | 'support';
  label: string;
  growthTitle?: string;
  growthReason?: string;
  growthPriority?: 'High' | 'Medium' | 'Low';
  serviceCategoryId?: string;
  serviceCategoryName?: string;
}

export interface AdvisorPendingFlow {
  topicId: string;
  categoryId: AdvisorCategoryId;
  step: number;
  promptHint: string;
  collected: Record<string, string | number>;
}

export interface AdvisorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  categoryId?: AdvisorCategoryId;
  topicId?: string;
  sections?: AdvisorResponseSection[];
  assumptionsNote?: string;
  followUps?: string[];
  actions?: AdvisorActionItem[];
  isUnsupported?: boolean;
  isError?: boolean;
}

export interface AdvisorConversationSession {
  id: string;
  title: string;
  categoryId?: AdvisorCategoryId;
  createdAt: string;
  updatedAt: string;
  messages: AdvisorMessage[];
  pendingFlow?: AdvisorPendingFlow | null;
}
