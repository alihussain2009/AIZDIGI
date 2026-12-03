import type { AdvisorCategoryDefinition, AdvisorCategoryId, AdvisorQuestionDefinition } from './types';

export const ADVISOR_CATEGORIES: AdvisorCategoryDefinition[] = [
  {
    id: 'business-ideas',
    title: 'Business Ideas',
    subtitle: 'Validate concepts, budgets, and launch readiness',
    accentLabel: 'Start & Validate',
    questions: [
      {
        id: 'idea-start-business',
        categoryId: 'business-ideas',
        text: 'How do I start a business?',
        keywords: ['start a business', 'starting a business', 'begin business', 'launch business', 'new company'],
        patterns: [/how (do i|to) start a business/i],
        serviceCategorySlug: 'branding',
        serviceCategoryName: 'Brand & Design',
        followUpSuggestions: [
          'How do I validate my business idea?',
          'Estimate startup costs.',
          'Create a business launch checklist.',
        ],
      },
      {
        id: 'idea-budget-fit',
        categoryId: 'business-ideas',
        text: 'Which business can I start with my budget?',
        keywords: ['with my budget', 'start with budget', 'low budget business', 'which business can i start'],
        patterns: [/which business.*budget/i, /business.*with.*budget/i],
        serviceCategorySlug: 'web-development',
        serviceCategoryName: 'Website Design & Development',
        followUpSuggestions: [
          'How should I allocate my budget?',
          'Estimate startup costs.',
          'How do I validate my business idea?',
        ],
      },
      {
        id: 'idea-validate',
        categoryId: 'business-ideas',
        text: 'How do I validate my business idea?',
        keywords: ['validate', 'validation', 'test idea', 'product market fit', 'demand'],
        patterns: [/validate.*idea/i],
        serviceCategorySlug: 'social-media-marketing',
        serviceCategoryName: 'Digital Marketing',
        followUpSuggestions: [
          'Identify target customers.',
          'Create a promotional campaign.',
          'Create a business launch checklist.',
        ],
      },
      {
        id: 'idea-consider-before',
        categoryId: 'business-ideas',
        text: 'What should I consider before starting?',
        keywords: ['consider before starting', 'before launching', 'risks before starting', 'prerequisites'],
        patterns: [/consider before starting/i],
        serviceCategorySlug: 'business-consulting',
        serviceCategoryName: 'Business Consulting',
        followUpSuggestions: [
          'How do I allocate my budget?',
          'How should I price my services?',
          'Create a 30-day business action plan.',
        ],
      },
      {
        id: 'idea-launch-checklist',
        categoryId: 'business-ideas',
        text: 'Create a business launch checklist.',
        keywords: ['launch checklist', 'opening checklist', 'startup checklist'],
        patterns: [/launch checklist/i],
        serviceCategorySlug: 'web-development',
        serviceCategoryName: 'Website Design & Development',
        followUpSuggestions: [
          'Create a 30-day business action plan.',
          'How can I attract more customers?',
          'Create a marketing plan.',
        ],
      },
    ],
  },
  {
    id: 'marketing',
    title: 'Marketing',
    subtitle: 'Attract buyers, plan campaigns, and build content',
    accentLabel: 'Reach Customers',
    questions: [
      {
        id: 'mkt-attract-customers',
        categoryId: 'marketing',
        text: 'How can I attract more customers?',
        keywords: ['attract more customers', 'get customers', 'more leads', 'acquire customers', 'find buyers'],
        patterns: [/attract.*customers/i, /get more clients/i],
        serviceCategorySlug: 'social-media-marketing',
        serviceCategoryName: 'Digital Marketing',
        followUpSuggestions: [
          'Create a marketing plan.',
          'Suggest social media content.',
          'How do I improve customer experience?',
        ],
      },
      {
        id: 'mkt-plan',
        categoryId: 'marketing',
        text: 'Create a marketing plan.',
        keywords: ['marketing plan', 'campaign strategy', 'promotion strategy', 'channel plan'],
        patterns: [/marketing plan/i],
        serviceCategorySlug: 'social-media-marketing',
        serviceCategoryName: 'Digital Marketing',
        followUpSuggestions: [
          'Suggest social media content.',
          'How should I allocate my budget?',
          'Create a promotional campaign.',
        ],
      },
      {
        id: 'mkt-social-content',
        categoryId: 'marketing',
        text: 'Suggest social media content.',
        keywords: ['social media content', 'instagram ideas', 'linkedin posts', 'reels', 'content calendar'],
        patterns: [/social media.*content/i, /content ideas/i],
        serviceCategorySlug: 'social-media-marketing',
        serviceCategoryName: 'Digital Marketing',
        followUpSuggestions: [
          'Create a promotional campaign.',
          'How can I attract more customers?',
          'Create a 30-day growth plan.',
        ],
      },
      {
        id: 'mkt-promote-services',
        categoryId: 'marketing',
        text: 'How do I promote my services?',
        keywords: ['promote my services', 'market my services', 'promote business', 'advertise'],
        patterns: [/promote.*services/i],
        serviceCategorySlug: 'seo-content',
        serviceCategoryName: 'SEO & Content',
        followUpSuggestions: [
          'Create a promotional campaign.',
          'How should I price my services?',
          'How do I write a professional proposal?',
        ],
      },
      {
        id: 'mkt-promo-campaign',
        categoryId: 'marketing',
        text: 'Create a promotional campaign.',
        keywords: ['promotional campaign', 'promo campaign', 'launch offer', 'ad campaign'],
        patterns: [/promotional campaign/i],
        serviceCategorySlug: 'social-media-marketing',
        serviceCategoryName: 'Digital Marketing',
        followUpSuggestions: [
          'Calculate my business profit.',
          'Suggest social media content.',
          'How can I retain customers?',
        ],
      },
    ],
  },
  {
    id: 'finance-pricing',
    title: 'Finance & Pricing',
    subtitle: 'Calculate profit, margins, pricing, and budgets',
    accentLabel: 'Numbers & Pricing',
    questions: [
      {
        id: 'fin-net-profit',
        categoryId: 'finance-pricing',
        text: 'Calculate my business profit.',
        keywords: ['net profit', 'business profit', 'calculate profit', 'revenue minus expenses'],
        patterns: [/calculate.*profit/i, /\bprofit\b.*\brevenue\b/i],
        followUpSuggestions: [
          'Calculate my profit margin.',
          'How should I allocate my budget?',
          'Estimate monthly revenue and expenses.',
        ],
      },
      {
        id: 'fin-profit-margin',
        categoryId: 'finance-pricing',
        text: 'Calculate my profit margin.',
        keywords: ['profit margin', 'margin percentage', 'gross margin'],
        patterns: [/profit margin/i],
        followUpSuggestions: [
          'How should I price my services?',
          'Calculate my business profit.',
          'How can I increase sales?',
        ],
      },
      {
        id: 'fin-price-services',
        categoryId: 'finance-pricing',
        text: 'How should I price my services?',
        keywords: ['price my services', 'service pricing', 'hourly rate', 'set prices', 'charge'],
        patterns: [/price (my|our) services/i, /pricing.*services/i],
        followUpSuggestions: [
          'How should I price a project?',
          'Calculate my profit margin.',
          'How do I write a professional proposal?',
        ],
      },
      {
        id: 'fin-allocate-budget',
        categoryId: 'finance-pricing',
        text: 'How should I allocate my budget?',
        keywords: ['allocate my budget', 'budget split', 'budget breakdown', 'spend budget'],
        patterns: [/allocate.*budget/i, /budget allocation/i],
        followUpSuggestions: [
          'Estimate startup costs.',
          'Create a marketing plan.',
          'Estimate monthly revenue and expenses.',
        ],
      },
      {
        id: 'fin-monthly-projection',
        categoryId: 'finance-pricing',
        text: 'Estimate monthly revenue and expenses.',
        keywords: ['monthly revenue', 'revenue and expenses', 'revenue projection', 'forecast sales'],
        patterns: [/estimate monthly revenue/i, /revenue projection/i],
        followUpSuggestions: [
          'Calculate my business profit.',
          'Create a revenue model.',
          'How can I increase sales?',
        ],
      },
    ],
  },
  {
    id: 'business-growth',
    title: 'Business Growth',
    subtitle: 'Increase sales, retention, and customer loyalty',
    accentLabel: 'Scale & Retain',
    questions: [
      {
        id: 'growth-increase-sales',
        categoryId: 'business-growth',
        text: 'How can I increase sales?',
        keywords: ['increase sales', 'boost revenue', 'more sales', 'higher conversion'],
        patterns: [/increase sales/i],
        serviceCategorySlug: 'web-development',
        serviceCategoryName: 'Website Design & Development',
        followUpSuggestions: [
          'How can I retain customers?',
          'Create a 30-day growth plan.',
          'Calculate my business profit.',
        ],
      },
      {
        id: 'growth-retain-customers',
        categoryId: 'business-growth',
        text: 'How can I retain customers?',
        keywords: ['retain customers', 'customer retention', 'repeat buyers', 'reduce churn'],
        patterns: [/retain customers/i, /customer retention/i],
        serviceCategorySlug: 'social-media-marketing',
        serviceCategoryName: 'Digital Marketing',
        followUpSuggestions: [
          'How do I improve customer experience?',
          'Create a 30-day growth plan.',
          'Suggest social media content.',
        ],
      },
      {
        id: 'growth-customer-experience',
        categoryId: 'business-growth',
        text: 'How do I improve customer experience?',
        keywords: ['customer experience', 'service quality', 'customer satisfaction', 'onboarding experience'],
        patterns: [/improve customer experience/i],
        serviceCategorySlug: 'web-development',
        serviceCategoryName: 'Website Design & Development',
        followUpSuggestions: [
          'How can I retain customers?',
          'How can I increase sales?',
          'Create a 30-day growth plan.',
        ],
      },
      {
        id: 'growth-expand-business',
        categoryId: 'business-growth',
        text: 'How can I expand my business?',
        keywords: ['expand my business', 'scale business', 'new markets', 'grow operations'],
        patterns: [/expand.*business/i, /scale.*business/i],
        serviceCategorySlug: 'business-consulting',
        serviceCategoryName: 'Business Consulting',
        followUpSuggestions: [
          'Create a 30-day growth plan.',
          'Estimate monthly revenue and expenses.',
          'Create a business plan.',
        ],
      },
      {
        id: 'growth-30-day-plan',
        categoryId: 'business-growth',
        text: 'Create a 30-day growth plan.',
        keywords: ['30-day growth plan', '30 day growth', 'monthly growth roadmap'],
        patterns: [/30[\s-]?day growth plan/i],
        serviceCategorySlug: 'social-media-marketing',
        serviceCategoryName: 'Digital Marketing',
        followUpSuggestions: [
          'Create a marketing plan.',
          'How can I increase sales?',
          'How should I allocate my budget?',
        ],
      },
    ],
  },
  {
    id: 'freelancer-help',
    title: 'Freelancer Help',
    subtitle: 'Proposals, pricing, client outreach, and delivery',
    accentLabel: 'Client & Delivery',
    questions: [
      {
        id: 'free-proposal',
        categoryId: 'freelancer-help',
        text: 'How do I write a professional proposal?',
        keywords: ['write a professional proposal', 'freelancer proposal', 'client proposal', 'scope document'],
        patterns: [/write.*proposal/i, /professional proposal/i],
        followUpSuggestions: [
          'How should I price a project?',
          'Create a project execution plan.',
          'How do I approach clients?',
        ],
      },
      {
        id: 'free-price-project',
        categoryId: 'freelancer-help',
        text: 'How should I price a project?',
        keywords: ['price a project', 'project quote', 'project pricing', 'freelance rate'],
        patterns: [/price a project/i, /project pricing/i],
        followUpSuggestions: [
          'How should I price my services?',
          'How do I write a professional proposal?',
          'Calculate my profit margin.',
        ],
      },
      {
        id: 'free-approach-clients',
        categoryId: 'freelancer-help',
        text: 'How do I approach clients?',
        keywords: ['approach clients', 'outreach', 'pitch clients', 'win freelance clients'],
        patterns: [/approach clients/i],
        followUpSuggestions: [
          'How do I write a professional proposal?',
          'How can I improve my freelancer profile?',
          'Create a project execution plan.',
        ],
      },
      {
        id: 'free-improve-profile',
        categoryId: 'freelancer-help',
        text: 'How can I improve my freelancer profile?',
        keywords: ['improve my freelancer profile', 'freelancer profile', 'portfolio bio', 'get verified'],
        patterns: [/improve.*freelancer profile/i],
        followUpSuggestions: [
          'How do I approach clients?',
          'How should I price a project?',
          'How do I write a professional proposal?',
        ],
      },
      {
        id: 'free-execution-plan',
        categoryId: 'freelancer-help',
        text: 'Create a project execution plan.',
        keywords: ['project execution plan', 'milestone plan', 'delivery schedule', 'deliverables plan'],
        patterns: [/execution plan/i],
        followUpSuggestions: [
          'How do I write a professional proposal?',
          'How should I price a project?',
          'How can I retain customers?',
        ],
      },
    ],
  },
  {
    id: 'business-plans',
    title: 'Business Plans',
    subtitle: 'Full plans, startup costs, revenue models, and milestones',
    accentLabel: 'Plan & Structure',
    questions: [
      {
        id: 'plan-full-business-plan',
        categoryId: 'business-plans',
        text: 'Create a business plan.',
        keywords: ['create a business plan', 'business plan', 'full business plan', 'company plan'],
        patterns: [/create a business plan/i, /\bbusiness plan\b/i],
        serviceCategorySlug: 'business-consulting',
        serviceCategoryName: 'Business Consulting',
        followUpSuggestions: [
          'Estimate startup costs.',
          'Create a revenue model.',
          'Create a 30-day business action plan.',
        ],
      },
      {
        id: 'plan-startup-costs',
        categoryId: 'business-plans',
        text: 'Estimate startup costs.',
        keywords: ['startup costs', 'launch cost', 'initial capital', 'cost estimate'],
        patterns: [/startup costs/i],
        followUpSuggestions: [
          'How should I allocate my budget?',
          'Which business can I start with my budget?',
          'Create a business plan.',
        ],
      },
      {
        id: 'plan-target-customers',
        categoryId: 'business-plans',
        text: 'Identify target customers.',
        keywords: ['target customers', 'ideal customer', 'buyer persona', 'target market'],
        patterns: [/target customers/i],
        serviceCategorySlug: 'social-media-marketing',
        serviceCategoryName: 'Digital Marketing',
        followUpSuggestions: [
          'Create a marketing plan.',
          'How do I validate my business idea?',
          'Create a business plan.',
        ],
      },
      {
        id: 'plan-revenue-model',
        categoryId: 'business-plans',
        text: 'Create a revenue model.',
        keywords: ['revenue model', 'monetization', 'pricing streams', 'how to make money'],
        patterns: [/revenue model/i],
        followUpSuggestions: [
          'Estimate monthly revenue and expenses.',
          'How should I price my services?',
          'Calculate my profit margin.',
        ],
      },
      {
        id: 'plan-30-day-action',
        categoryId: 'business-plans',
        text: 'Create a 30-day business action plan.',
        keywords: ['30-day business action plan', '30 day action plan', 'action roadmap'],
        patterns: [/30[\s-]?day.*action plan/i],
        serviceCategorySlug: 'business-consulting',
        serviceCategoryName: 'Business Consulting',
        followUpSuggestions: [
          'Create a business launch checklist.',
          'Create a marketing plan.',
          'How can I attract more customers?',
        ],
      },
    ],
  },
];

export const ALL_ADVISOR_QUESTIONS: AdvisorQuestionDefinition[] = ADVISOR_CATEGORIES.flatMap(
  (category) => category.questions
);

export function findCategoryById(id: AdvisorCategoryId): AdvisorCategoryDefinition {
  return ADVISOR_CATEGORIES.find((cat) => cat.id === id) || ADVISOR_CATEGORIES[0];
}

export function findQuestionById(id: string): AdvisorQuestionDefinition | undefined {
  return ALL_ADVISOR_QUESTIONS.find((q) => q.id === id);
}

export function findQuestionByExactText(text: string): AdvisorQuestionDefinition | undefined {
  const normalized = text.trim().toLowerCase().replace(/[.?!]+$/, '');
  return ALL_ADVISOR_QUESTIONS.find(
    (q) => q.text.trim().toLowerCase().replace(/[.?!]+$/, '') === normalized
  );
}
