import type {
  BusinessProfile,
  ServiceCategory,
  AIRecommendation,
  GrowthAction,
  FreelancerProfile,
  HiringRequest,
  Project,
  Message,
  NotificationItem,
  KPIMetric,
  DisputeCase,
  SupportTicket,
  UserAccount,
  PlanEntitlement,
  SubscriptionPlanId,
  ExpertAssignedClient,
  ExpertMeetingReport,
  ExpertScopeChange,
} from '../types';

export const MOCK_ACCOUNTS: Record<string, UserAccount> = {
  business: {
    id: 'bus_user_1',
    name: 'Ali Hussain',
    email: 'ali@auracraftskincare.in',
    role: 'business',
    title: 'Business Owner',
    businessName: 'AuraCraft Organics',
  },
  freelancer: {
    id: 'free_1',
    name: 'Priya Sharma',
    email: 'priya@sharmadesign.in',
    role: 'freelancer',
    title: 'Verified Freelancer',
    avatar:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
    headline: 'Website Designer & Developer',
  },
  admin: {
    id: 'admin_user_1',
    name: 'Platform Operations',
    email: 'ops@aizdigi.com',
    role: 'admin',
    title: 'Operations Admin',
  },
  expert: {
    id: 'expert_user_1',
    name: 'Dr. Ramesh Nair',
    email: 'ramesh@aizdigi.com',
    role: 'expert',
    title: 'Growth Expert',
  },
};

export const PLAN_ENTITLEMENTS: Record<SubscriptionPlanId, PlanEntitlement> = {
  free: {
    planId: 'free',
    name: 'Free Plan',
    aiUsageLimit: 10,
    priceINR: 0,
    features: [
      '10 AI Advisor questions each month',
      'Browse all 12 service categories',
      'Send hiring requests and review terms',
      'Track project milestones and files',
    ],
  },
  growth: {
    planId: 'growth',
    name: 'Growth Pro',
    aiUsageLimit: 100,
    priceINR: 1499,
    features: [
      'Extended AI Advisor questions (provisional quota)',
      'Full Growth Plan progress tracking',
      'Detailed analytics dashboard (demo in V1)',
      'Priority support for active projects',
    ],
  },
  enterprise: {
    planId: 'enterprise',
    name: 'Master Plan (Managed)',
    aiUsageLimit: 500,
    priceINR: 0,
    features: [
      'Dedicated AIZDIGI Growth Expert',
      'Curated team matching and coordination',
      'Regular check-ins and milestone oversight',
      'Custom scope and pricing by consultation',
    ],
  },
};

export const initialBusinessProfile: BusinessProfile = {
  id: 'bus_101',
  name: 'AuraCraft Organics',
  industry: 'E-commerce & Retail',
  type: 'Natural Skincare Online Store',
  stage: 'Early Stage',
  location: 'Bengaluru, India',
  targetAudience: 'Urban shoppers aged 22–40 looking for natural skincare',
  goals: [
    'Grow online store sales',
    'Create a consistent look for brand and packaging',
    'Bring in steady website visitors through search',
  ],
  monthlyBudget: '₹50,000 - ₹1,50,000',
  currentPresence: 'Basic',
  websiteUrl: 'https://auracraftskincare.in',
  socialMediaStatus: 'Instagram page with 2,400 followers',
  marketingActivities: ['Organic Instagram posts', 'Word of mouth'],
  teamSize: '3 employees',
  primaryChallenges: [
    'Visitors browse products but leave before buying',
    'Packaging and store visuals do not feel consistent',
    'No dedicated help for online ads',
  ],
  completeness: 85,
};

export const serviceCategories: ServiceCategory[] = [
  {
    id: 'cat_1',
    name: 'Branding',
    slug: 'branding',
    description: 'Brand style, colors, and packaging direction',
    iconName: 'Palette',
    count: 48,
  },
  {
    id: 'cat_2',
    name: 'Logo & Visual Design',
    slug: 'logo-design',
    description: 'Logos, graphics, and print-ready artwork',
    iconName: 'PenTool',
    count: 64,
  },
  {
    id: 'cat_3',
    name: 'Website Design & Development',
    slug: 'website-development',
    description: 'Store design, user experience, and site setup',
    iconName: 'Monitor',
    count: 82,
  },
  {
    id: 'cat_4',
    name: 'Product Photography',
    slug: 'photography',
    description: 'Product photos, lifestyle shoots, and image editing',
    iconName: 'Camera',
    count: 35,
  },
  {
    id: 'cat_5',
    name: 'Video Editing',
    slug: 'video-editing',
    description: 'Short product reels, demos, and promotional videos',
    iconName: 'Video',
    count: 52,
  },
  {
    id: 'cat_6',
    name: 'Social Media Management',
    slug: 'social-media-management',
    description: 'Content calendars, posting, and audience engagement',
    iconName: 'Share2',
    count: 71,
  },
  {
    id: 'cat_7',
    name: 'Paid Advertising',
    slug: 'performance-marketing',
    description: 'Instagram, Facebook, and Google ad campaigns',
    iconName: 'TrendingUp',
    count: 44,
  },
  {
    id: 'cat_8',
    name: 'SEO & Search Growth',
    slug: 'seo',
    description: 'Search rankings, keywords, and page optimization',
    iconName: 'Search',
    count: 39,
  },
  {
    id: 'cat_9',
    name: 'Copywriting & Content',
    slug: 'content-writing',
    description: 'Website copy, product descriptions, and articles',
    iconName: 'FileText',
    count: 58,
  },
  {
    id: 'cat_10',
    name: 'Influencer Marketing',
    slug: 'influencer-services',
    description: 'Creator partnerships and campaign coordination',
    iconName: 'Megaphone',
    count: 29,
  },
  {
    id: 'cat_11',
    name: 'Analytics & Tracking',
    slug: 'analytics',
    description: 'Store tracking, funnels, and performance reports',
    iconName: 'BarChart3',
    count: 23,
  },
  {
    id: 'cat_12',
    name: 'Business Consulting',
    slug: 'business-consultancy',
    description: 'Growth planning, operations, and pricing advice',
    iconName: 'Briefcase',
    count: 31,
  },
];

export const initialAIRecommendations: AIRecommendation[] = [
  {
    id: 'rec_1',
    title: 'Make your product pages clearer so more visitors buy',
    reason:
      'People visit your store from Instagram, but many leave without placing an order. Clear product photos, ingredient highlights, and a simpler mobile checkout help turn visits into sales.',
    priority: 'High',
    serviceCategoryId: 'cat_3',
    serviceCategoryName: 'Website Design & Development',
    dependencies: [],
    risks: ['Keep existing payment links working safely while updating the page layout.'],
    nextStep: 'Hire a website designer to refresh your product pages and checkout flow.',
    status: 'New',
    confidence: 'Higher confidence',
    factsUsed: [
      'Stage: Early Stage',
      'Goal: Grow online store sales',
      'Challenge: Visitors browse products but leave before buying',
    ],
  },
  {
    id: 'rec_2',
    title: 'Create a unified look for your brand and packaging',
    reason:
      'Skincare buyers judge quality quickly by how a brand looks. Consistent colors, labels, and unboxing materials make AuraCraft look trustworthy and memorable.',
    priority: 'High',
    serviceCategoryId: 'cat_1',
    serviceCategoryName: 'Branding',
    dependencies: [],
    risks: ['Make sure packaging colors print cleanly on recycled paper stock.'],
    nextStep: 'Work with a brand designer to set your colors, typography, and packaging rules.',
    status: 'New',
    confidence: 'Higher confidence',
    factsUsed: [
      'Type: Natural Skincare Online Store',
      'Challenge: Packaging and store visuals do not feel consistent',
    ],
  },
  {
    id: 'rec_3',
    title: 'Reach new buyers with focused social and search ads',
    reason:
      'Once your store pages convert visitors well, focused ads can bring in shoppers actively looking for natural skincare.',
    priority: 'Medium',
    serviceCategoryId: 'cat_7',
    serviceCategoryName: 'Paid Advertising',
    dependencies: ['Improve product pages before sending paid traffic'],
    risks: ['Plan an ad budget alongside specialist fees before starting campaigns.'],
    nextStep: 'Connect with a paid advertising specialist familiar with online retail.',
    status: 'New',
    confidence: 'Standard confidence',
    factsUsed: [
      'Budget range: ₹50,000 - ₹1,50,000',
      'Goal: Grow online store sales',
    ],
  },
];

export const initialGrowthActions: GrowthAction[] = [
  {
    id: 'act_101',
    recommendationId: 'rec_1',
    title: 'Make your product pages clearer so more visitors buy',
    reason: 'Helps turn existing Instagram visitors into completed orders.',
    priority: 'High',
    status: 'In progress',
    serviceCategoryId: 'cat_3',
    serviceCategoryName: 'Website Design & Development',
    linkedProjectId: 'proj_1',
    origin: 'Suggested by AI Advisor',
  },
  {
    id: 'act_102',
    recommendationId: 'rec_2',
    title: 'Create a unified look for your brand and packaging',
    reason: 'Builds a consistent and memorable look across your store and boxes.',
    priority: 'High',
    status: 'To do',
    serviceCategoryId: 'cat_1',
    serviceCategoryName: 'Branding',
    origin: 'Suggested by AI Advisor',
  },
  {
    id: 'act_103',
    title: 'Set up basic store visit and checkout tracking',
    reason: 'Shows which pages shoppers visit before they leave or buy.',
    priority: 'Medium',
    status: 'Completed',
    serviceCategoryId: 'cat_11',
    serviceCategoryName: 'Analytics & Tracking',
    origin: 'Added by Ali Hussain',
  },
];

export const mockFreelancers: FreelancerProfile[] = [
  {
    id: 'free_1',
    name: 'Priya Sharma',
    headline: 'Website Designer & Developer',
    avatar:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
    categories: ['Website Design & Development', 'Branding'],
    skills: ['Shopify', 'Product Page Design', 'Mobile Storefront', 'React', 'Checkout UX'],
    experienceYears: 7,
    location: 'Bengaluru, India',
    availability: 'Available now',
    pricingModel: 'Project',
    startingPrice: 35000,
    verificationStatus: 'Approved',
    verifiedBadges: {
      identity: true,
      workSamples: true,
      certifications: true,
    },
    certifications: [
      { name: 'Shopify Store Design Credential', issuer: 'Shopify Academy', year: 2024, verified: true },
      { name: 'UX Design Certificate', issuer: 'Coursera', year: 2023, verified: true },
    ],
    portfolio: [
      {
        id: 'p1',
        title: 'Verdant Skincare Online Store',
        image:
          'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
        category: 'Website Design & Development',
      },
      {
        id: 'p2',
        title: 'Bloom Botanicals Mobile Shop',
        image:
          'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80',
        category: 'Storefront Design',
      },
    ],
    rating: 4.9,
    reviewCount: 38,
    bio: 'Designs clean, fast online stores for skincare and lifestyle brands. Focuses on clear product pages, mobile shopping comfort, and easy navigation.',
  },
  {
    id: 'free_2',
    name: 'Rohan Verma',
    headline: 'Brand & Packaging Designer',
    avatar:
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
    categories: ['Branding', 'Logo & Visual Design'],
    skills: ['Brand Guidelines', 'Logo Systems', 'Sustainable Packaging', 'Typography', 'Print Layout'],
    experienceYears: 6,
    location: 'Mumbai, India',
    availability: 'Available now',
    pricingModel: 'Project',
    startingPrice: 28000,
    verificationStatus: 'Approved',
    verifiedBadges: {
      identity: true,
      workSamples: true,
      certifications: false,
    },
    certifications: [
      { name: 'Visual Communication Degree', issuer: 'NID Ahmedabad', year: 2020, verified: true },
    ],
    portfolio: [
      {
        id: 'p3',
        title: 'Nectar Earth Brand Identity & Boxes',
        image:
          'https://images.unsplash.com/photo-1608248597266-c236e788e0c3?auto=format&fit=crop&w=600&q=80',
        category: 'Branding',
      },
      {
        id: 'p4',
        title: 'PureFlora Visual Style Guide',
        image:
          'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=600&q=80',
        category: 'Logo & Visual Design',
      },
    ],
    rating: 4.8,
    reviewCount: 24,
    bio: 'Creates practical brand identities and eco-conscious packaging systems for growing consumer brands.',
  },
  {
    id: 'free_3',
    name: 'Ananya Deshmukh',
    headline: 'Paid Advertising Specialist',
    avatar:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80',
    categories: ['Paid Advertising', 'Analytics & Tracking'],
    skills: ['Instagram & Meta Ads', 'Google Search Ads', 'Campaign Testing', 'Audience Setup', 'Reporting'],
    experienceYears: 5,
    location: 'Gurugram, India',
    availability: 'Available in 1 week',
    pricingModel: 'Hourly',
    startingPrice: 1500,
    verificationStatus: 'Approved',
    verifiedBadges: {
      identity: true,
      workSamples: true,
      certifications: true,
    },
    certifications: [
      { name: 'Google Ads Search Certificate', issuer: 'Google', year: 2024, verified: true },
      { name: 'Meta Digital Marketing Associate', issuer: 'Meta', year: 2024, verified: true },
    ],
    portfolio: [
      {
        id: 'p5',
        title: 'Seasonal Skincare Ad Campaign Structure',
        image:
          'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80',
        category: 'Paid Advertising',
      },
    ],
    rating: 4.9,
    reviewCount: 42,
    bio: 'Plans and manages Meta and Google ad campaigns for online stores, with clear weekly budgets and straightforward reporting.',
  },
  {
    id: 'free_4',
    name: 'Vikram Sethi',
    headline: 'SEO & Content Strategist',
    avatar:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80',
    categories: ['SEO & Search Growth', 'Copywriting & Content'],
    skills: ['Keyword Planning', 'Product Copy', 'Technical SEO', 'Blog Strategy', 'On-Page Cleanup'],
    experienceYears: 8,
    location: 'Delhi, India',
    availability: 'Available now',
    pricingModel: 'Milestone',
    startingPrice: 20000,
    verificationStatus: 'Approved',
    verifiedBadges: {
      identity: true,
      workSamples: true,
      certifications: true,
    },
    certifications: [
      { name: 'SEO Toolkit Credential', issuer: 'Semrush Academy', year: 2024, verified: true },
    ],
    portfolio: [
      {
        id: 'p6',
        title: 'Store Search Structure & Content Plan',
        image:
          'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80',
        category: 'SEO & Search Growth',
      },
    ],
    rating: 4.7,
    reviewCount: 19,
    bio: 'Helps online businesses write clear product pages and organize their websites so customers can find them on Google.',
  },
  {
    id: 'free_5',
    name: 'Kavita Nair',
    headline: 'Product Photographer & Retoucher',
    avatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80',
    categories: ['Product Photography'],
    skills: ['Studio Lighting', 'Lifestyle Shoots', 'Color Retouching'],
    experienceYears: 4,
    location: 'Pune, India',
    availability: 'Available now',
    pricingModel: 'Project',
    startingPrice: 18000,
    verificationStatus: 'Under review',
    verificationFeedback: 'Awaiting portfolio sample confirmation by staff team.',
    verifiedBadges: {
      identity: true,
      workSamples: false,
      certifications: false,
    },
    certifications: [],
    portfolio: [
      {
        id: 'p7',
        title: 'Minimalist Glassware Studio Set',
        image:
          'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=600&q=80',
        category: 'Product Photography',
      },
    ],
    rating: 0,
    reviewCount: 0,
    bio: 'Shoots clean studio and lifestyle product photography for skincare and home goods brands.',
  },
];

export const mockHiringRequests: HiringRequest[] = [
  {
    id: 'req_1',
    freelancerId: 'free_1',
    freelancerName: 'Priya Sharma',
    freelancerAvatar:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
    serviceCategory: 'Website Design & Development',
    projectTitle: 'AuraCraft Online Store',
    scopeRequirements:
      'Design and build an attractive online store for AuraCraft, with clear product pages, trust highlights, and a smooth mobile shopping experience.',
    budget: 35000,
    timeline: '3 Weeks',
    pricingModel: 'Project',
    status: 'Accepted',
    originRecommendationId: 'rec_1',
    createdDate: '01 Oct 2026',
    currentVersion: 1,
    businessAcceptedVersion: 1,
    freelancerAcceptedVersion: 1,
    acceptedByBusiness: true,
    acceptedByFreelancer: true,
    proposals: [
      {
        version: 1,
        proposedBy: 'business',
        createdAt: '01 Oct 2026',
        budget: 35000,
        timeline: '3 Weeks',
        pricingModel: 'Project',
        scopeRequirements:
          'Design and build an attractive online store for AuraCraft, with clear product pages, trust highlights, and a smooth mobile shopping experience.',
        notes: 'Initial scope created from your Growth Plan priority.',
      },
    ],
  },
  {
    id: 'req_2',
    freelancerId: 'free_2',
    freelancerName: 'Rohan Verma',
    freelancerAvatar:
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80',
    serviceCategory: 'Branding',
    projectTitle: 'AuraCraft Brand Style & Packaging Guide',
    scopeRequirements:
      'Create a clean color palette, font choices, and box packaging templates for three core skincare products.',
    budget: 28000,
    timeline: '2 Weeks',
    pricingModel: 'Project',
    status: 'Requested',
    originRecommendationId: 'rec_2',
    createdDate: '05 Oct 2026',
    currentVersion: 1,
    businessAcceptedVersion: 1,
    freelancerAcceptedVersion: null,
    acceptedByBusiness: true,
    acceptedByFreelancer: false,
    proposals: [
      {
        version: 1,
        proposedBy: 'business',
        createdAt: '05 Oct 2026',
        budget: 28000,
        timeline: '2 Weeks',
        pricingModel: 'Project',
        scopeRequirements:
          'Create a clean color palette, font choices, and box packaging templates for three core skincare products.',
        notes: 'Looking to match our new online store look.',
      },
    ],
  },
];

export const mockProjects: Project[] = [
  {
    id: 'proj_1',
    hiringRequestId: 'req_1',
    title: 'AuraCraft Online Store',
    freelancerId: 'free_1',
    freelancerName: 'Priya Sharma',
    freelancerAvatar:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
    businessName: 'AuraCraft Organics',
    serviceCategory: 'Website Design & Development',
    status: 'Active',
    progressPercentage: 40,
    agreedTerms: {
      scope:
        'Design and build an attractive online store for AuraCraft, with clear product pages, trust highlights, and a smooth mobile shopping experience.',
      totalAmount: 35000,
      timeline: '3 Weeks',
      pricingModel: 'Fixed Project (₹35,000)',
      acceptedDate: '02 Oct 2026',
      version: 1,
    },
    milestones: [
      {
        id: 'ms_1',
        title: 'Step 1: Store layout & product page preview',
        dueDate: '08 Oct 2026',
        amount: 14000,
        status: 'Delivered',
        deliverableFile: {
          name: 'AuraCraft_Store_Layouts_v1.pdf',
          url: 'blob:simulated-wireframe-v1',
          uploadedAt: '04 Oct 2026',
          version: 1,
          size: '4.2 MB',
          notes: 'Includes desktop and mobile product page layouts and checkout screens.',
        },
        deliverableHistory: [
          {
            name: 'AuraCraft_Store_Layouts_v1.pdf',
            url: 'blob:simulated-wireframe-v1',
            uploadedAt: '04 Oct 2026',
            version: 1,
            size: '4.2 MB',
            notes: 'First layout preview for your review',
          },
        ],
      },
      {
        id: 'ms_2',
        title: 'Step 2: Online store build & mobile setup',
        dueDate: '18 Oct 2026',
        amount: 14000,
        status: 'Upcoming',
      },
      {
        id: 'ms_3',
        title: 'Step 3: Final testing & launch handover',
        dueDate: '25 Oct 2026',
        amount: 7000,
        status: 'Upcoming',
      },
    ],
    isManagedByMasterPlan: false,
  },
];

export const mockMessages: Message[] = [
  {
    id: 'msg_1',
    projectId: 'proj_1',
    senderId: 'free_1',
    senderName: 'Priya Sharma',
    senderRole: 'freelancer',
    text: 'Hi Ali! I have uploaded the first layout preview for the AuraCraft Online Store. Take a look in the project milestones when you have a moment.',
    timestamp: '10:14 AM',
  },
  {
    id: 'msg_2',
    projectId: 'proj_1',
    senderId: 'bus_101',
    senderName: 'Ali Hussain (Owner)',
    senderRole: 'business',
    text: 'Thanks Priya! Reviewing the layout file now — the mobile product page looks very clear.',
    timestamp: '10:22 AM',
  },
];

export const mockNotifications: NotificationItem[] = [
  {
    id: 'notif_1',
    title: 'Work Ready for Review',
    message: 'Priya Sharma shared the first store layout preview for AuraCraft Online Store.',
    timestamp: '25 mins ago',
    read: false,
    type: 'project',
    screenId: 'PROJ-04',
    link: 'project',
    recordId: 'proj_1',
  },
  {
    id: 'notif_2',
    title: 'New Growth Advice Ready',
    message: 'Your business summary was updated with 3 practical next steps.',
    timestamp: '2 hours ago',
    read: true,
    type: 'ai',
    screenId: 'AI-02',
    link: 'advisor',
  },
  {
    id: 'notif_3',
    title: 'Hiring Terms Agreed',
    message: 'Priya Sharma accepted the terms for AuraCraft Online Store. Your project workspace is ready.',
    timestamp: '1 day ago',
    read: true,
    type: 'hiring',
    screenId: 'PROJ-02',
    link: 'project',
    recordId: 'proj_1',
  },
];

export const mockKPIs: KPIMetric[] = [
  {
    id: 'kpi_1',
    label: 'Growth Readiness Score',
    value: '72 / 100',
    change: 'Demo baseline',
    source: 'Profile & roadmap progress',
    updatedDate: 'Today',
  },
  {
    id: 'kpi_2',
    label: 'Store Checkout Rate',
    value: '1.8%',
    change: 'Manual entry',
    source: 'Owner entered (Demo)',
    updatedDate: '01 Oct 2026',
  },
  {
    id: 'kpi_3',
    label: 'Growth Actions Started',
    value: '2 of 3 Actions',
    change: 'In progress',
    source: 'Growth Plan',
    updatedDate: 'Today',
  },
];

export const mockAdminAuditLogs = [
  {
    id: 'audit_1',
    timestamp: '06 Oct 2026 14:32',
    actor: 'Platform Operations',
    action: 'VERIFICATION_APPROVED',
    targetId: 'free_1',
    targetType: 'verification' as const,
    reason: 'Checked ID, portfolio work samples, and certificates',
    details: 'Approved Priya Sharma for public marketplace listings',
  },
  {
    id: 'audit_2',
    timestamp: '05 Oct 2026 11:20',
    actor: 'Platform Operations',
    action: 'CATEGORY_ADDED',
    targetId: 'cat_12',
    targetType: 'category' as const,
    details: 'Added service category "Business Consulting"',
  },
];

export const mockDisputes: DisputeCase[] = [
  {
    id: 'disp_1',
    projectId: 'proj_1',
    projectTitle: 'AuraCraft Online Store',
    businessName: 'AuraCraft Organics',
    freelancerName: 'Priya Sharma',
    reason: 'Clarification needed on mobile cart drawer details',
    amount: 14000,
    status: 'Under review',
    createdAt: '06 Oct 2026',
  },
];

export const mockSupportTickets: SupportTicket[] = [
  {
    id: 'tkt_101',
    subject: 'Question about sharing design files in projects',
    userEmail: 'ali@auracraftskincare.in',
    userName: 'Ali Hussain',
    role: 'business' as const,
    category: 'Projects & Milestones',
    status: 'In review' as const,
    priority: 'Medium' as const,
    createdAt: '05 Oct 2026',
    messages: [
      {
        sender: 'Ali Hussain',
        text: 'Can I download the layout PDF and share it with my team?',
        time: '05 Oct 10:00',
      },
      {
        sender: 'AIZDIGI Support',
        text: 'Yes, you can download any uploaded milestone file from the Files tab inside your project.',
        time: '05 Oct 11:30',
      },
    ],
  },
];

export const mockExpertClients: ExpertAssignedClient[] = [
  {
    id: 'exp_client_1',
    businessName: 'AuraCraft Organics',
    ownerName: 'Ali Hussain',
    industry: 'Natural Skincare Online Store',
    location: 'Bengaluru, India',
    serviceFocus: 'Website Refresh & Brand Consistency',
    stageSummary: 'Reviewing Step 1 online store layouts before build phase',
    nextDueItem: 'Weekly review call & layout sign-off',
    nextDueDate: '08 Oct 2026',
    status: 'Active',
    assignedExpertId: 'expert_user_1',
    agreedScope: [
      'Oversee AuraCraft Online Store redesign with Priya Sharma',
      'Prepare packaging brief for Phase 2 branding work',
      'Conduct bi-weekly store progress reviews',
    ],
    linkedProjectId: 'proj_1',
  },
  {
    id: 'exp_client_2',
    businessName: 'Kaveri Spice Co.',
    ownerName: 'Meera Krishnan',
    industry: 'Artisanal Food & Beverages',
    location: 'Chennai, India',
    serviceFocus: 'Search Visibility & Product Photography',
    stageSummary: 'Initial business audit completed; preparing specialist shortlist',
    nextDueItem: 'Share shortlisted photographers for product shoot',
    nextDueDate: '10 Oct 2026',
    status: 'Needs attention',
    assignedExpertId: 'expert_user_1',
    agreedScope: [
      'Audit product catalog page clarity',
      'Coordinate studio shoot deliverables and captions',
      'Track early organic search improvements',
    ],
  },
  {
    id: 'exp_client_3',
    businessName: 'Deccan Home Linen',
    ownerName: 'Vikram Rao',
    industry: 'Home Textiles & Bedding',
    location: 'Hyderabad, India',
    serviceFocus: 'Seasonal Campaign Planning',
    stageSummary: 'Assigned to another growth lead for Q4 festive campaign',
    nextDueItem: 'Quarterly planning wrap-up',
    nextDueDate: '14 Oct 2026',
    status: 'Active',
    assignedExpertId: 'expert_user_2',
    agreedScope: ['Review seasonal catalog launch timing'],
  },
];

export const mockExpertMeetings: ExpertMeetingReport[] = [
  {
    id: 'meet_1',
    clientId: 'exp_client_1',
    date: '04 Oct 2026',
    mode: 'Online call',
    title: 'Kickoff & Storefront Priorities Review',
    summary:
      'Reviewed mobile product page drop-offs with Ali and confirmed clear ingredient callouts and sticky Add to Cart button as top priorities.',
    nextSteps: [
      'Review Step 1 PDF layout uploaded by Priya Sharma',
      'Confirm final shipping policy note for checkout footer',
    ],
    attendees: ['Dr. Ramesh Nair', 'Ali Hussain'],
  },
  {
    id: 'meet_2',
    clientId: 'exp_client_2',
    date: '03 Oct 2026',
    mode: 'Online call',
    title: 'Catalog & Photography Scope Alignment',
    summary:
      'Identified 12 flagship spice jars needing updated daylight packaging shots for the online catalog.',
    nextSteps: ['Shortlist verified product photographers in South India'],
    attendees: ['Dr. Ramesh Nair', 'Meera Krishnan'],
  },
];

export const mockExpertScopeChanges: ExpertScopeChange[] = [
  {
    id: 'chg_1',
    clientId: 'exp_client_1',
    title: 'Add gift bundle selector to product page',
    requestedBy: 'Ali Hussain (Client)',
    reason: 'Preparing for festive gifting season orders.',
    impact: 'Adds 2 days to Step 2 build schedule; no change to initial Step 1 review.',
    status: 'Pending review',
    createdAt: '05 Oct 2026',
  },
];
