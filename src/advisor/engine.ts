import type { BusinessProfile } from '../types';
import {
  calculateNetProfit,
  calculateProfitMargin,
  calculateRevenueProjection,
  calculateServicePricing,
  calculateStartupBudgetAllocation,
  extractLabeledNumber,
  extractNumbersFromText,
  formatINR,
  parseBudgetFromProfileString,
} from './calculations';
import {
  ALL_ADVISOR_QUESTIONS,
  findCategoryById,
  findQuestionByExactText,
  findQuestionById,
} from './catalog';
import {
  buildProfileBasisSection,
  extractProfileContext,
  generateBusinessPlanSections,
  generateFreelancerProposalSections,
  generateMarketingPlanSections,
} from './templates';
import type {
  AdvisorActionItem,
  AdvisorCategoryId,
  AdvisorMessage,
  AdvisorPendingFlow,
  AdvisorResponseSection,
} from './types';

export interface EngineOutput {
  assistantMessage: AdvisorMessage;
  nextPendingFlow: AdvisorPendingFlow | null;
  shouldConsumeUsage: boolean;
}

const UNSUPPORTED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(weather|forecast|temperature|cricket|football|score|stock price|nifty|sensex|bitcoin price|crypto price|news today)\b/i,
    reason: 'I do not have live external internet, weather, news, or market price feeds.',
  },
  {
    pattern: /\b(tax return|gst filing|itr|lawsuit|legal notice|sue|contract law|trademark dispute|medical|diagnose|prescription)\b/i,
    reason:
      'I cannot provide formal legal, tax-filing, compliance, or medical advice. For legal or tax filings, consult a qualified specialist.',
  },
  {
    pattern: /\b(hack|exploit|bypass|password crack|write python|debug react|sql injection|compile)\b/i,
    reason:
      'I am focused exclusively on guided business, marketing, pricing, growth, freelancer workflow, and business-planning assistance rather than general coding or security tasks.',
  },
];

function createAssistantMessage(
  partial: Omit<AdvisorMessage, 'id' | 'role' | 'timestamp'>
): AdvisorMessage {
  return {
    id: `adv_msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    role: 'assistant',
    timestamp: new Date().toISOString(),
    ...partial,
  };
}

function matchIntentQuestionId(userText: string): string | null {
  const exact = findQuestionByExactText(userText);
  if (exact) return exact.id;

  const lower = userText.toLowerCase();

  // Pricing intents MUST precede generic profit-margin matching so prompts like
  // "price my services with 30% profit margin" route to service pricing cleanly.
  if (/\b(price\s*(my|a)?\s*project|project\s*quote|quote\s*a\s*client)\b/i.test(lower)) {
    return 'free-price-project';
  }
  if (/\b(price\s*(my|our)?\s*services?|service\s*pricing|what\s*should\s*i\s*charge)\b/i.test(lower)) {
    return 'fin-price-services';
  }
  if (
    /\b(profit\s*margin|margin\s*%)\b/i.test(lower) ||
    /\b(calculate|compute|what\s+is|find)\b.*\bmargin\b/i.test(lower)
  ) {
    return 'fin-profit-margin';
  }
  if (/\b(net\s*profit|calculate.*profit|revenue.*expense|profit.*revenue)\b/i.test(lower)) {
    return 'fin-net-profit';
  }
  if (/\b(allocate.*budget|budget allocation|divide.*budget|split.*budget)\b/i.test(lower)) {
    return 'fin-allocate-budget';
  }
  if (/\b(revenue\s*projection|estimate.*revenue|monthly revenue|customer.*average)\b/i.test(lower)) {
    return 'fin-monthly-projection';
  }
  if (/\b(freelancer proposal|write.*proposal|client proposal|proposal template)\b/i.test(lower)) {
    return 'free-proposal';
  }
  if (/\b(marketing plan)\b/i.test(lower)) return 'mkt-plan';
  if (/\b(business plan)\b/i.test(lower)) return 'plan-full-business-plan';

  // Pattern and weighted keyword match across catalog
  let bestScore = 0;
  let bestId: string | null = null;

  for (const question of ALL_ADVISOR_QUESTIONS) {
    let score = 0;
    if (question.patterns?.some((re) => re.test(lower))) {
      score += 5;
    }
    for (const kw of question.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += kw.split(' ').length >= 2 ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = question.id;
    }
  }

  return bestScore >= 2 ? bestId : null;
}

function defaultActionsForTopic(
  categoryId: AdvisorCategoryId,
  topicTitle: string,
  serviceCategorySlug?: string,
  serviceCategoryName?: string
): AdvisorActionItem[] {
  const actions: AdvisorActionItem[] = [
    {
      id: `act_gp_${topicTitle.slice(0, 12)}`,
      kind: 'growth-plan',
      label: 'Save next step to Growth Plan',
      growthTitle: topicTitle.replace(/[.?!]+$/, ''),
      growthReason: 'Generated from AIZDIGI AI Advisor conversation.',
      growthPriority: categoryId === 'business-growth' || categoryId === 'finance-pricing' ? 'High' : 'Medium',
      serviceCategoryId: serviceCategorySlug,
      serviceCategoryName,
    },
  ];

  if (serviceCategoryName) {
    actions.push({
      id: `act_mkt_${serviceCategoryName}`,
      kind: 'marketplace',
      label: `Browse ${serviceCategoryName} specialists`,
      serviceCategoryId: serviceCategorySlug,
      serviceCategoryName,
    });
  } else {
    actions.push({
      id: 'act_mkt_default',
      kind: 'marketplace',
      label: 'Find verified professionals',
    });
  }

  return actions;
}

function handleFinanceCalculationFlow(
  topicId: string,
  userText: string,
  profile: BusinessProfile,
  pendingFlow: AdvisorPendingFlow | null
): EngineOutput {
  const numbers = extractNumbersFromText(userText);
  const ctx = extractProfileContext(profile);

  // 1. Net Profit = Revenue - Expenses
  if (topicId === 'fin-net-profit') {
    const labeledRev = extractLabeledNumber(userText, ['revenue', 'sales', 'income']);
    const labeledExp = extractLabeledNumber(userText, ['expenses?', 'costs?', 'spend']);
    let revenue =
      labeledRev ??
      (typeof pendingFlow?.collected.revenue === 'number' ? pendingFlow.collected.revenue : undefined);
    let expenses =
      labeledExp ??
      (typeof pendingFlow?.collected.expenses === 'number' ? pendingFlow.collected.expenses : undefined);

    if (revenue === undefined && expenses === undefined && numbers.length >= 2) {
      revenue = numbers[0];
      expenses = numbers[1];
    } else if (revenue === undefined && numbers.length === 1) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: 'finance-pricing',
          step: 2,
          promptHint: 'Enter monthly expenses (INR)',
          collected: { revenue: numbers[0] },
        },
        assistantMessage: createAssistantMessage({
          categoryId: 'finance-pricing',
          topicId,
          content: `Got your revenue of ${formatINR(numbers[0])}. What are your total monthly expenses (in INR)?`,
          sections: [
            {
              title: 'Waiting for Expense Total',
              kind: 'calculation',
              items: [
                `Revenue recorded: ${formatINR(numbers[0])}`,
                'Reply with your expenses (for example: "95,000" or "95k") to calculate Net Profit and Margin.',
              ],
            },
          ],
        }),
      };
    } else if (revenue !== undefined && expenses === undefined && numbers.length >= 1 && labeledRev === undefined) {
      expenses = numbers[0];
    } else if (revenue !== undefined && expenses === undefined && numbers.length >= 2 && labeledRev !== undefined) {
      const remaining = numbers.find((n) => n !== revenue);
      if (remaining !== undefined) expenses = remaining;
    }

    if (revenue === undefined || expenses === undefined) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: 'finance-pricing',
          step: 1,
          promptHint: 'Enter monthly revenue and expenses (e.g. 150000 and 95000)',
          collected: {},
        },
        assistantMessage: createAssistantMessage({
          categoryId: 'finance-pricing',
          topicId,
          content: 'I can calculate your Net Profit right away. Please share two figures:',
          sections: [
            {
              title: 'Needed Inputs',
              kind: 'calculation',
              items: [
                '1. Total Revenue (e.g., 1,50,000)',
                '2. Total Expenses (e.g., 95,000)',
                'Tip: Reply with something like "150000 and 95000".',
              ],
            },
          ],
        }),
      };
    }

    const result = calculateNetProfit(revenue, expenses);
    if (!result.valid) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: 'finance-pricing',
          step: 1,
          promptHint: 'Enter valid non-negative revenue and expenses',
          collected: {},
        },
        assistantMessage: createAssistantMessage({
          categoryId: 'finance-pricing',
          topicId,
          content: result.error || 'Please check your amounts and try again.',
          sections: [{ title: 'Validation Notice', kind: 'calculation', body: result.note }],
        }),
      };
    }

    return {
      shouldConsumeUsage: true,
      nextPendingFlow: null,
      assistantMessage: createAssistantMessage({
        categoryId: 'finance-pricing',
        topicId,
        content: `Here is your Net Profit calculation based on the numbers you provided:`,
        sections: [
          {
            title: 'Net Profit Breakdown (Formula: Revenue - Expenses)',
            kind: 'calculation',
            body: result.note,
            metrics: [
              { label: 'Revenue (Provided)', value: formatINR(result.revenue) },
              { label: 'Expenses (Provided)', value: formatINR(result.expenses) },
              {
                label: 'Net Profit',
                value: formatINR(result.netProfit),
                highlight:
                  result.status === 'profit'
                    ? 'positive'
                    : result.status === 'loss'
                      ? 'negative'
                      : 'neutral',
              },
              {
                label: 'Profit Margin',
                value: result.marginPct === null ? 'N/A (₹0 revenue)' : `${result.marginPct}%`,
              },
            ],
          },
        ],
        followUps: [
          'How should I price my services?',
          'How can I increase sales?',
          'How should I allocate my budget?',
        ],
        actions: defaultActionsForTopic(
          'finance-pricing',
          `Review cost & revenue structure (${formatINR(result.netProfit)} net)`
        ),
      }),
    };
  }

  // 2. Profit Margin = (Profit / Revenue) * 100
  if (topicId === 'fin-profit-margin') {
    const labeledProfit = extractLabeledNumber(userText, ['profit', 'net profit']);
    const labeledRevenue = extractLabeledNumber(userText, ['revenue', 'sales', 'income']);
    let profit =
      labeledProfit ??
      (typeof pendingFlow?.collected.profit === 'number' ? pendingFlow.collected.profit : undefined);
    let revenue =
      labeledRevenue ??
      (typeof pendingFlow?.collected.revenue === 'number' ? pendingFlow.collected.revenue : undefined);

    if (profit === undefined && revenue === undefined && numbers.length >= 2) {
      profit = numbers[0];
      revenue = numbers[1];
    } else if (profit === undefined && numbers.length === 1) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: 'finance-pricing',
          step: 2,
          promptHint: 'Enter total revenue (INR)',
          collected: { profit: numbers[0] },
        },
        assistantMessage: createAssistantMessage({
          categoryId: 'finance-pricing',
          topicId,
          content: `Noted profit of ${formatINR(numbers[0])}. What is your total revenue (in INR)?`,
        }),
      };
    } else if (profit !== undefined && revenue === undefined && numbers.length >= 1 && labeledProfit === undefined) {
      revenue = numbers[0];
    }

    if (profit === undefined || revenue === undefined) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: 'finance-pricing',
          step: 1,
          promptHint: 'Enter profit and revenue (e.g. profit 45000, revenue 150000)',
          collected: {},
        },
        assistantMessage: createAssistantMessage({
          categoryId: 'finance-pricing',
          topicId,
          content: 'To calculate Profit Margin, please share your **profit** and **revenue** in INR.',
          sections: [
            {
              title: 'Example Input',
              kind: 'calculation',
              items: [
                'Formula: Profit Margin (%) = (Profit / Revenue) × 100',
                'Example reply: "45000 profit and 150000 revenue"',
              ],
            },
          ],
        }),
      };
    }

    const res = calculateProfitMargin(profit, revenue);
    if (!res.valid) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: 'finance-pricing',
          step: 1,
          promptHint: 'Provide profit and positive revenue (> 0)',
          collected: {},
        },
        assistantMessage: createAssistantMessage({
          categoryId: 'finance-pricing',
          topicId,
          content: res.error || 'Unable to compute margin.',
          sections: [{ title: 'Validation Notice', kind: 'calculation', body: res.note }],
        }),
      };
    }

    return {
      shouldConsumeUsage: true,
      nextPendingFlow: null,
      assistantMessage: createAssistantMessage({
        categoryId: 'finance-pricing',
        topicId,
        content: `Your profit margin is **${res.marginPct}%**.`,
        sections: [
          {
            title: 'Profit Margin Breakdown',
            kind: 'calculation',
            body: res.note,
            metrics: [
              { label: 'Profit (Provided)', value: formatINR(res.profit) },
              { label: 'Revenue (Provided)', value: formatINR(res.revenue) },
              {
                label: 'Profit Margin',
                value: `${res.marginPct}%`,
                highlight: res.marginPct >= 15 ? 'positive' : res.marginPct < 0 ? 'negative' : 'neutral',
              },
            ],
          },
        ],
        followUps: [
          'How should I price my services?',
          'Calculate my business profit.',
          'How can I retain customers?',
        ],
      }),
    };
  }

  // 3. Service Pricing (cost + desired profit margin)
  if (topicId === 'fin-price-services' || topicId === 'free-price-project') {
    const labeledCost = extractLabeledNumber(userText, ['direct cost', 'cost', 'delivery cost']);
    const labeledOverhead = extractLabeledNumber(userText, ['overhead']);
    const labeledMargin = extractLabeledNumber(userText, ['margin', 'profit margin']);
    const explicitPctMatch = userText.match(/(-?\d+(?:\.\d+)?)\s*%/);
    const pctMargin = explicitPctMatch ? Number(explicitPctMatch[1]) : undefined;

    let cost =
      labeledCost ??
      (typeof pendingFlow?.collected.cost === 'number' ? pendingFlow.collected.cost : undefined);
    let marginPct =
      labeledMargin ??
      pctMargin ??
      (typeof pendingFlow?.collected.marginPct === 'number' ? pendingFlow.collected.marginPct : undefined);
    let overhead =
      labeledOverhead ??
      (typeof pendingFlow?.collected.overhead === 'number' ? pendingFlow.collected.overhead : 0);

    if (cost === undefined && numbers.length >= 2) {
      cost = numbers[0];
      if (marginPct === undefined) marginPct = numbers[1];
    } else if (cost === undefined && numbers.length === 1 && marginPct === undefined) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: topicId === 'free-price-project' ? 'freelancer-help' : 'finance-pricing',
          step: 2,
          promptHint: 'Enter desired profit margin % (e.g. 30%)',
          collected: { cost: numbers[0], overhead },
        },
        assistantMessage: createAssistantMessage({
          categoryId: topicId === 'free-price-project' ? 'freelancer-help' : 'finance-pricing',
          topicId,
          content: `Cost noted at ${formatINR(numbers[0])}. What target profit margin percentage do you want (for example, **30%**)?`,
        }),
      };
    } else if (cost !== undefined && marginPct === undefined && numbers.length >= 1 && labeledCost === undefined) {
      marginPct = numbers[0];
    }

    if (cost === undefined || marginPct === undefined) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: topicId === 'free-price-project' ? 'freelancer-help' : 'finance-pricing',
          step: 1,
          promptHint: 'Enter delivery cost and desired margin % (e.g. cost 14000, margin 30%)',
          collected: {},
        },
        assistantMessage: createAssistantMessage({
          categoryId: topicId === 'free-price-project' ? 'freelancer-help' : 'finance-pricing',
          topicId,
          content:
            'To calculate a sustainable price based on your costs, share your **estimated cost** and **desired profit margin %**.',
          sections: [
            {
              title: 'How We Price Safely',
              kind: 'guidance',
              items: [
                'Formula: Recommended Price = Total Cost / (1 - Desired Margin %)',
                'Include direct delivery time/materials plus any software or tool overhead',
                'Example reply: "Cost 15000 and margin 35%"',
              ],
            },
          ],
          followUps: ['Calculate my profit margin.', 'How do I write a professional proposal?'],
        }),
      };
    }

    const res = calculateServicePricing(cost, marginPct, overhead);
    if (!res.valid) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: topicId === 'free-price-project' ? 'freelancer-help' : 'finance-pricing',
          step: 1,
          promptHint: 'Enter non-negative cost and margin between 0% and 99%',
          collected: {},
        },
        assistantMessage: createAssistantMessage({
          categoryId: topicId === 'free-price-project' ? 'freelancer-help' : 'finance-pricing',
          topicId,
          content: res.error || 'Please adjust cost or margin percentage.',
          sections: [{ title: 'Validation Notice', kind: 'calculation', body: res.note }],
        }),
      };
    }

    return {
      shouldConsumeUsage: true,
      nextPendingFlow: null,
      assistantMessage: createAssistantMessage({
        categoryId: topicId === 'free-price-project' ? 'freelancer-help' : 'finance-pricing',
        topicId,
        content: `Based on a total cost of ${formatINR(res.totalCost)} and a ${res.desiredMarginPct}% target margin, quote **${formatINR(res.recommendedPrice)}**.`,
        sections: [
          {
            title: 'Service Pricing Result',
            kind: 'calculation',
            body: res.note,
            metrics: [
              { label: 'Total Delivery Cost', value: formatINR(res.totalCost) },
              { label: 'Target Profit Margin', value: `${res.desiredMarginPct}%` },
              { label: 'Recommended Price', value: formatINR(res.recommendedPrice), highlight: 'positive' },
              { label: 'Gross Profit', value: `${formatINR(res.grossProfit)} (${res.markupPct}% markup)` },
            ],
          },
        ],
        followUps: [
          'How do I write a professional proposal?',
          'Create a project execution plan.',
          'Calculate my profit margin.',
        ],
      }),
    };
  }

  // 4. Budget allocation & remaining budget
  if (topicId === 'fin-allocate-budget') {
    const chosenBudget = numbers[0] ?? ctx.budgetAmount ?? parseBudgetFromProfileString(profile.monthlyBudget);
    if (!chosenBudget || chosenBudget <= 0) {
      return {
        shouldConsumeUsage: true,
        nextPendingFlow: {
          topicId,
          categoryId: 'finance-pricing',
          step: 1,
          promptHint: 'Enter your total budget in INR (e.g. 50000)',
          collected: {},
        },
        assistantMessage: createAssistantMessage({
          categoryId: 'finance-pricing',
          topicId,
          content: 'What total startup or monthly budget (in INR) would you like to allocate?',
          sections: [
            {
              title: 'Input Needed',
              kind: 'calculation',
              items: ['Reply with an amount like "50000" or "2 lakh" to see a detailed split and reserve.'],
            },
          ],
        }),
      };
    }

    const res = calculateStartupBudgetAllocation(chosenBudget);
    return {
      shouldConsumeUsage: true,
      nextPendingFlow: null,
      assistantMessage: createAssistantMessage({
        categoryId: 'finance-pricing',
        topicId,
        content: `Here is a practical allocation for a **${formatINR(res.totalBudget)}** budget (${numbers[0] ? 'from your message' : 'from your Business Profile'}):`,
        sections: [
          {
            title: 'Recommended Budget Split & Remaining Reserve',
            kind: 'estimate',
            body: res.note,
            metrics: [
              { label: 'Total Budget', value: formatINR(res.totalBudget) },
              { label: 'Planned Deployment (85%)', value: formatINR(res.allocatedTotal) },
              { label: 'Contingency Reserve (15%)', value: formatINR(res.remainingBudget), highlight: 'positive' },
            ],
            items: res.items.map(
              (item) => `${item.label} (${item.percentage}%): ${formatINR(item.amount)} — ${item.purpose}`
            ),
          },
        ],
        assumptionsNote:
          '35/30/20/15 breakdown is a benchmark estimate; adjust based on whether your product is inventory-heavy or service-based.',
        followUps: ['Estimate startup costs.', 'Create a marketing plan.', 'Calculate my business profit.'],
        actions: defaultActionsForTopic(
          'finance-pricing',
          `Review ${formatINR(res.totalBudget)} budget split and reserve`,
          'business-consulting',
          'Business Consulting'
        ),
      }),
    };
  }

  // 5. Revenue Projection (customer count + average revenue)
  const labeledCustomers = extractLabeledNumber(userText, ['customers?', 'buyers?', 'clients?', 'orders?']);
  const labeledAvgRev = extractLabeledNumber(userText, [
    'average revenue',
    'avg revenue',
    'average order',
    'avg order',
    'revenue per customer',
    'ticket',
  ]);
  const labeledGrowth = extractLabeledNumber(userText, ['growth', 'mom']);

  let customers =
    labeledCustomers ??
    (typeof pendingFlow?.collected.customers === 'number' ? pendingFlow.collected.customers : undefined);
  let avgRev =
    labeledAvgRev ??
    (typeof pendingFlow?.collected.avgRev === 'number' ? pendingFlow.collected.avgRev : undefined);
  const growthPct = labeledGrowth ?? (numbers.length >= 3 && labeledCustomers === undefined ? numbers[2] : 5);

  if (customers === undefined && avgRev === undefined && numbers.length >= 2) {
    customers = numbers[0];
    avgRev = numbers[1];
  } else if (customers === undefined && numbers.length === 1) {
    return {
      shouldConsumeUsage: true,
      nextPendingFlow: {
        topicId,
        categoryId: 'finance-pricing',
        step: 2,
        promptHint: 'Enter average revenue per customer (INR)',
        collected: { customers: numbers[0] },
      },
      assistantMessage: createAssistantMessage({
        categoryId: 'finance-pricing',
        topicId,
        content: `Noted **${numbers[0]} customers**. What is the average revenue per customer per month (in INR)?`,
      }),
    };
  } else if (customers !== undefined && avgRev === undefined && numbers.length >= 1 && labeledCustomers === undefined) {
    avgRev = numbers[0];
  } else if (customers !== undefined && avgRev === undefined && numbers.length >= 2 && labeledCustomers !== undefined) {
    const remaining = numbers.find((n) => n !== customers);
    if (remaining !== undefined) avgRev = remaining;
  }

  if (customers === undefined || avgRev === undefined) {
    return {
      shouldConsumeUsage: true,
      nextPendingFlow: {
        topicId,
        categoryId: 'finance-pricing',
        step: 1,
        promptHint: 'Enter customer count and average revenue per customer (e.g. 40 customers, 2500 each)',
        collected: {},
      },
      assistantMessage: createAssistantMessage({
        categoryId: 'finance-pricing',
        topicId,
        content:
          'To estimate your monthly revenue and 90-day projection, share your expected **customer count** and **average revenue per customer (INR)**.',
        sections: [
          {
            title: 'Formula & Example',
            kind: 'calculation',
            items: [
              'Monthly Revenue = Customer Count × Average Revenue per Customer',
              'Example reply: "35 customers and 2500 average order"',
            ],
          },
        ],
      }),
    };
  }

  const proj = calculateRevenueProjection(customers, avgRev, growthPct);
  if (!proj.valid) {
    return {
      shouldConsumeUsage: true,
      nextPendingFlow: {
        topicId,
        categoryId: 'finance-pricing',
        step: 1,
        promptHint: 'Enter non-negative customer count and average revenue',
        collected: {},
      },
      assistantMessage: createAssistantMessage({
        categoryId: 'finance-pricing',
        topicId,
        content: proj.error || 'Invalid numbers provided.',
        sections: [{ title: 'Validation Notice', kind: 'calculation', body: proj.note }],
      }),
    };
  }

  return {
    shouldConsumeUsage: true,
    nextPendingFlow: null,
    assistantMessage: createAssistantMessage({
      categoryId: 'finance-pricing',
      topicId,
      content: `With **${proj.customerCount} customers** averaging **${formatINR(proj.avgRevenuePerCustomer)}**, your estimated Month-1 revenue is **${formatINR(proj.month1Revenue)}**.`,
      sections: [
        {
          title: 'Revenue Projection (Illustrative Estimate)',
          kind: 'estimate',
          body: proj.note,
          metrics: [
            { label: 'Month 1 Revenue', value: formatINR(proj.month1Revenue) },
            {
              label: `Month 3 Projected (${proj.monthlyGrowthPct}% MoM assumption)`,
              value: formatINR(proj.month3ProjectedRevenue),
            },
            { label: '90-Day Cumulative', value: formatINR(proj.quarterTotalRevenue) },
            { label: 'Annualized Run Rate', value: formatINR(proj.annualRunRate) },
          ],
        },
      ],
      assumptionsNote:
        'Projections are mathematical scenarios assuming steady acquisition and a ' +
        `${proj.monthlyGrowthPct}% monthly change; track actual expenses alongside revenue.`,
      followUps: [
        'Calculate my business profit.',
        'How should I price my services?',
        'Create a revenue model.',
      ],
    }),
  };
}

function buildTopicAnswer(
  topicId: string,
  userText: string,
  profile: BusinessProfile,
  pendingFlow: AdvisorPendingFlow | null
): EngineOutput {
  // Handle calculator topics with numeric extraction / follow-up dialog
  if (
    topicId === 'fin-net-profit' ||
    topicId === 'fin-profit-margin' ||
    topicId === 'fin-price-services' ||
    topicId === 'free-price-project' ||
    topicId === 'fin-allocate-budget' ||
    topicId === 'fin-monthly-projection'
  ) {
    return handleFinanceCalculationFlow(topicId, userText, profile, pendingFlow);
  }

  const question = findQuestionById(topicId);
  const ctx = extractProfileContext(profile);
  const nums = extractNumbersFromText(userText);
  const profileSection = buildProfileBasisSection(ctx);
  const categoryId: AdvisorCategoryId = question?.categoryId || 'business-ideas';

  // Dedicated Template Generators
  if (topicId === 'plan-full-business-plan') {
    const plan = generateBusinessPlanSections(profile, {
      budgetAmount: nums[0] ?? ctx.budgetAmount,
      offerSummary: userText.length > 35 ? userText : undefined,
    });
    return {
      shouldConsumeUsage: true,
      nextPendingFlow: null,
      assistantMessage: createAssistantMessage({
        categoryId,
        topicId,
        content: plan.summaryText,
        sections: plan.sections,
        assumptionsNote: plan.assumptionsNote,
        followUps: question?.followUpSuggestions,
        actions: defaultActionsForTopic(categoryId, 'Review 30-day business plan milestones', 'business-consulting', 'Business Consulting'),
      }),
    };
  }

  if (topicId === 'mkt-plan') {
    const plan = generateMarketingPlanSections(profile, {
      monthlyBudget: nums[0] ?? ctx.budgetAmount,
    });
    return {
      shouldConsumeUsage: true,
      nextPendingFlow: null,
      assistantMessage: createAssistantMessage({
        categoryId,
        topicId,
        content: plan.summaryText,
        sections: plan.sections,
        assumptionsNote: plan.assumptionsNote,
        followUps: question?.followUpSuggestions,
        actions: defaultActionsForTopic(categoryId, 'Execute Month-1 marketing channel plan', 'social-media-marketing', 'Digital Marketing'),
      }),
    };
  }

  if (topicId === 'free-proposal') {
    const proposal = generateFreelancerProposalSections(profile, {
      budgetAmount: nums[0] ?? undefined,
    });
    return {
      shouldConsumeUsage: true,
      nextPendingFlow: null,
      assistantMessage: createAssistantMessage({
        categoryId,
        topicId,
        content: proposal.summaryText,
        sections: proposal.sections,
        assumptionsNote: proposal.assumptionsNote,
        followUps: question?.followUpSuggestions,
        actions: defaultActionsForTopic(categoryId, 'Finalize client proposal & milestone scope'),
      }),
    };
  }

  // Remaining 21 Structured Guided Responses grounded in profile context
  const sections: AdvisorResponseSection[] = [];
  if (profileSection) sections.push(profileSection);

  let content = '';
  let assumptionsNote: string | undefined;

  switch (topicId) {
    case 'idea-start-business':
      content = `Starting cleanly comes down to proving one real buyer problem before spending heavily on infrastructure.`;
      sections.push({
        title: '5-Step Launch Foundation',
        kind: 'guidance',
        items: [
          '1. Pick one narrow customer group and one urgent problem you can solve reliably.',
          '2. Define a minimum viable offer with transparent pricing and delivery terms.',
          '3. Talk to 10–15 prospective buyers before investing in custom software or inventory.',
          '4. Set up a clear storefront/portfolio page and simple payment/invoicing flow.',
          '5. Launch with a small repeatable outreach routine and measure conversion weekly.',
        ],
      });
      break;

    case 'idea-budget-fit': {
      const budget = nums[0] ?? ctx.budgetAmount ?? 25000;
      content = `Based on an estimated starting budget of **${formatINR(budget)}**, prioritize asset-light models where most capital goes into customer discovery rather than fixed overhead.`;
      sections.push({
        title: `Practical Models Around ${formatINR(budget)} (Estimates)`,
        kind: 'estimate',
        items:
          budget < 30000
            ? [
                'Specialized Service Studio / Freelance Consulting (design, web setup, SEO, bookkeeping)',
                'Curated Local Delivery or Pre-Order D2C Micro-Brand (minimal inventory risk)',
                'B2B Lead-Generation or Social Management Retainers for local businesses',
              ]
            : [
                'Niche D2C Brand with focused hero product line and conversion-ready store',
                'Productized Agency combining vetted freelancers under structured packages',
                'Digital Training / Subscription Toolkit backed by clear customer support',
              ],
      });
      assumptionsNote =
        'Budget tier suggestions assume lean startup conditions and do not include formal licensing or physical rent.';
      break;
    }

    case 'idea-validate':
      content = `Validate demand with paid or committed buyer signals before full buildout.`;
      sections.push({
        title: 'Low-Cost Validation Checklist',
        kind: 'guidance',
        items: [
          'Interview 10 buyers in your target market about how they solve the problem today and what it costs them.',
          'Create a 1-page offer summary explaining the outcome, turnaround, and price.',
          'Measure real pre-orders, paid pilots, or booked discovery calls — avoid relying on polite compliments alone.',
          'Refine your positioning around the objections raised during the first 5 conversations.',
        ],
      });
      break;

    case 'idea-consider-before':
      content = `Before committing budget and time, check four fundamentals that prevent early cash crunch.`;
      sections.push({
        title: 'Pre-Launch Reality Check',
        kind: 'guidance',
        items: [
          'Unit economics: Does your price cleanly cover direct costs plus marketing and time?',
          'Cash runway: Keep 3–6 months of fixed expenses or a 15–20% contingency reserve.',
          'Customer access: Do you already know where your first 20 buyers spend time?',
          'Delivery capacity: Can you fulfill initial orders at consistent quality without burnout?',
        ],
      });
      break;

    case 'idea-launch-checklist':
      content = `Here is a practical launch readiness checklist for ${ctx.businessName || 'your business'}:`;
      sections.push({
        title: 'Launch Checklist',
        kind: 'guidance',
        items: [
          '[ ] Offer sheet finalized: scope, pricing, turnaround, and refund/revision policy',
          '[ ] Digital storefront or landing page live with fast mobile view and inquiry CTA',
          '[ ] 2–3 proof samples, demos, or testimonials ready to build first-time trust',
          '[ ] Invoicing, UPI/bank settlement details, and basic expense tracking set up',
          '[ ] First 20 target prospects listed for direct outreach in Week 1',
        ],
      });
      break;

    case 'mkt-attract-customers':
      content = `To attract buyers consistently for ${ctx.businessName || 'your business'}, align your offer with a clear high-intent channel first.`;
      sections.push({
        title: 'Practical Customer Acquisition Steps',
        kind: 'guidance',
        items: [
          `Clarify your headline value for ${ctx.targetAudience || 'your core buyers'} in one plain sentence.`,
          'Publish 3 concrete proof pieces (before/after outcomes, walkthroughs, or client reviews).',
          'Start with direct outreach + search/social visibility before scaling paid ads.',
          'Follow up with every warm inquiry within 24 hours with a clear next step.',
        ],
      });
      break;

    case 'mkt-social-content':
      content = `Focus social content on answering real customer questions rather than chasing generic trends.`;
      sections.push({
        title: 'Weekly Content Mix (4 Posts/Week)',
        kind: 'guidance',
        items: [
          'Monday — Problem & Myth-Buster: Address a costly mistake your buyers commonly make.',
          'Wednesday — Proof & Process: Show a behind-the-scenes breakdown or client result.',
          'Friday — Practical Checklist / How-To: Share a quick template buyers can save.',
          'Weekend — Offer CTA: Invite followers to book an audit, demo, or consultation.',
        ],
      });
      break;

    case 'mkt-promote-services':
      content = `Service buyers decide based on trust, clarity of scope, and proof of execution.`;
      sections.push({
        title: 'Service Promotion Playbook',
        kind: 'guidance',
        items: [
          'Productize 1 starter audit or sprint package at a clear entry price.',
          'Turn completed client projects into concise 3-paragraph case stories.',
          'Partner with complementary non-competing providers serving the same buyer.',
          'Keep profiles, portfolio links, and response times up to date on AIZDIGI.',
        ],
      });
      break;

    case 'mkt-promo-campaign':
      content = `Structure your promotional campaign around a single clear outcome and time-bound reason to act.`;
      sections.push({
        title: '2-Week Promotional Campaign Blueprint',
        kind: 'estimate',
        items: [
          'Hook: Solve 1 high-priority pain point (e.g., "Mobile Store Speed & Checkout Audit")',
          'Incentive: Offer a limited onboarding bonus or bundle value instead of steep perpetual discounts',
          'Channels: Landing page + 4 organic proof posts + direct message follow-ups to warm leads',
          'Measurement: Track inquiries, quote-to-close ratio, and customer acquisition cost',
        ],
      });
      assumptionsNote = 'Campaign response rates vary by offer clarity and audience fit; test with a modest budget first.';
      break;

    case 'growth-increase-sales':
      content = `Raising conversion and average order value with current traffic often yields faster revenue lift than buying more clicks.`;
      sections.push({
        title: 'High-Leverage Sales Drivers',
        kind: 'guidance',
        items: [
          'Fix checkout/inquiry drop-off: shorten forms, surface trust proof, and clarify pricing.',
          'Introduce tiered bundles or add-on packages to increase average order value.',
          'Follow up systematically on stalled quotes within 48 hours and 7 days.',
          'Track top-converting offer and shift weekly effort toward it.',
        ],
      });
      break;

    case 'growth-retain-customers':
      content = `Retaining existing buyers costs significantly less than acquiring new ones and stabilizes monthly revenue.`;
      sections.push({
        title: 'Retention & Repeat-Business Tactics',
        kind: 'guidance',
        items: [
          'Deliver a proactive 7-day post-purchase or post-launch check-in.',
          'Schedule clear next-step maintenance, refill, or seasonal optimization reminders.',
          'Create a simple loyalty perk or referral thank-you for repeat clients.',
          'Capture structured feedback whenever a client pauses so you can fix friction early.',
        ],
      });
      break;

    case 'growth-customer-experience':
      content = `Great customer experience comes from predictable communication and zero surprises after purchase.`;
      sections.push({
        title: 'Customer Experience Upgrades',
        kind: 'guidance',
        items: [
          'Set clear timelines, expectations, and communication hours on Day 1.',
          'Replace long unexplained waits with brief weekly milestone summaries.',
          'Simplify mobile navigation, invoices, and support touchpoints.',
          'Close the loop quickly whenever a revision or support request arrives.',
        ],
      });
      break;

    case 'growth-expand-business':
      content = `Expand only after your existing core offer converts profitably and delivery runs smoothly without your constant manual rescue.`;
      sections.push({
        title: 'Safe Expansion Sequence',
        kind: 'guidance',
        items: [
          '1. Standardize repeatable checklists and onboarding docs before adding team capacity.',
          '2. Expand adjacently: sell a natural next service/product to current customers first.',
          '3. Bring in verified AIZDIGI specialists for peak delivery bottlenecks instead of fixed overhead.',
          '4. Review cash flow and net profit margins monthly during expansion.',
        ],
      });
      break;

    case 'growth-30-day-plan':
      content = `Here is a focused 30-day growth execution cadence for ${ctx.businessName || 'your business'}:`;
      sections.push({
        title: '30-Day Growth Roadmap',
        kind: 'guidance',
        items: [
          'Days 1–7: Audit top bottleneck, clarify core offer, and refresh landing/profile CTA.',
          'Days 8–14: Re-engage 20 past leads/customers and ship 2 proof-driven case posts.',
          'Days 15–21: Test 1 acquisition campaign and fix drop-off points in inquiry replies.',
          'Days 22–30: Measure revenue, conversion rate, and keep only the top 2 working channels.',
        ],
      });
      break;

    case 'free-approach-clients':
      content = `Effective client outreach leads with a relevant observation about the client's business—not a copy-pasted bio.`;
      sections.push({
        title: 'Client Outreach Structure',
        kind: 'guidance',
        items: [
          'Line 1 (Relevance): Reference a specific goal or gap on their website, store, or listing.',
          'Line 2 (Proof): Share 1 short similar outcome you delivered cleanly.',
          'Line 3 (Low-friction CTA): Offer a concrete 15-minute scope review or sample plan.',
          'Keep initial outreach under 100 words and follow up politely once after 4 days.',
        ],
      });
      break;

    case 'free-improve-profile':
      content = `Strong freelancer profiles make it effortless for business owners to trust both your skill and reliability.`;
      sections.push({
        title: 'Freelancer Profile Optimization Checklist',
        kind: 'guidance',
        items: [
          'Headline: State who you help and the concrete deliverable outcome.',
          'Bio: Highlight years of experience, process clarity, and measurable past work.',
          'Portfolio: Upload 3+ real deliverables with role, scope, and clean visuals.',
          'Trust & Verification: Complete identity, work sample, and certification checks so the Verified badge appears cleanly.',
        ],
      });
      break;

    case 'free-execution-plan':
      content = `A structured execution plan keeps milestones predictable and prevents client revision drift.`;
      sections.push({
        title: '4-Phase Project Execution Plan',
        kind: 'guidance',
        items: [
          'Phase 1 — Discovery & Sign-Off (Days 1–3): Lock written scope, assets needed, and revision limits.',
          'Phase 2 — Core Production (Days 4–10): Build primary deliverables and share an early checkpoint preview.',
          'Phase 3 — QA & Client Review (Days 11–14): Gather consolidated feedback and complete agreed refinements.',
          'Phase 4 — Handoff & Wrap-Up: Deliver final files, walkthrough notes, and invite a verified client review.',
        ],
      });
      break;

    case 'plan-startup-costs': {
      const budget = nums[0] ?? ctx.budgetAmount ?? 40000;
      const split = calculateStartupBudgetAllocation(budget);
      content = `Here is a structured startup cost estimate framework around **${formatINR(budget)}**. Adjust each bucket based on your actual vendor quotes.`;
      sections.push({
        title: 'Estimated Startup Cost Categories',
        kind: 'estimate',
        metrics: [
          { label: 'Illustrative Capital', value: formatINR(split.totalBudget) },
          { label: 'Core Setup & Marketing (85%)', value: formatINR(split.allocatedTotal) },
          { label: 'Cash Reserve (15%)', value: formatINR(split.remainingBudget), highlight: 'positive' },
        ],
        items: split.items.map(
          (i) => `${i.label}: ${formatINR(i.amount)} (${i.percentage}%) — ${i.purpose}`
        ),
      });
      assumptionsNote =
        'Startup cost lines are percentage-based working estimates; collect real vendor quotes before committing funds.';
      break;
    }

    case 'plan-target-customers':
      content = `Defining target customers sharply reduces wasted marketing spend and sharpens your messaging.`;
      sections.push({
        title: 'Target Customer Canvas',
        kind: 'guidance',
        items: [
          `Primary audience focus: ${ctx.targetAudience || 'Define role/demographics, location, and buying trigger'}`,
          'Top urgent pain point: What slows them down or costs them money right now?',
          'Buying power & budget comfort: What price tier fits without long approval delays?',
          'Where to reach them: Search intent, Instagram/LinkedIn, local referrals, or B2B communities.',
        ],
      });
      break;

    case 'plan-revenue-model':
      content = `Choose a revenue model that balances early cash flow with predictable repeat value.`;
      sections.push({
        title: 'Core Revenue Model Options',
        kind: 'guidance',
        items: [
          '1. Entry Package / Single Product: Fast first purchase with low buyer commitment.',
          '2. Milestone / Project Fee: Clear scope pricing with healthy target profit margin (often 25–45%).',
          '3. Retainer / Subscription / Repeat Bundle: Predictable recurring revenue from satisfied buyers.',
          'Combine 1 clear entry offer + 1 repeat tier so acquisition pays off over time.',
        ],
      });
      break;

    case 'plan-30-day-action':
    default:
      content = `Here is a focused 30-day business action plan to turn strategy into measurable weekly output.`;
      sections.push({
        title: '30-Day Business Action Plan',
        kind: 'guidance',
        items: [
          'Week 1 — Foundation: Validate offer, finalize pricing, and clean up storefront/landing copy.',
          'Week 2 — Pipeline: Reach out to 20 ideal buyers and publish 3 credibility/proof posts.',
          'Week 3 — Conversion: Handle inquiries fast, collect feedback, and refine friction points.',
          'Week 4 — Review & Systemize: Check revenue vs expenses, document winning steps, and set Month-2 targets.',
        ],
      });
      break;
  }

  return {
    shouldConsumeUsage: true,
    nextPendingFlow: null,
    assistantMessage: createAssistantMessage({
      categoryId,
      topicId,
      content,
      sections,
      assumptionsNote,
      followUps: question?.followUpSuggestions,
      actions: defaultActionsForTopic(
        categoryId,
        question?.text || 'Follow up on AI Advisor action plan',
        question?.serviceCategorySlug,
        question?.serviceCategoryName
      ),
    }),
  };
}

export function processAdvisorUserInput(params: {
  userText: string;
  profile: BusinessProfile;
  pendingFlow: AdvisorPendingFlow | null;
  explicitTopicId?: string;
}): EngineOutput {
  const { userText, profile, pendingFlow, explicitTopicId } = params;
  const trimmed = userText.trim();

  if (!trimmed) {
    return {
      shouldConsumeUsage: false,
      nextPendingFlow: pendingFlow,
      assistantMessage: createAssistantMessage({
        content: 'Please enter a question or pick one of the business topics to get started.',
        isError: true,
      }),
    };
  }

  // If user selected an explicit topic button, reset any stale pending flow cleanly
  if (explicitTopicId) {
    return buildTopicAnswer(explicitTopicId, trimmed, profile, null);
  }

  // Check explicit unsupported/out-of-scope domains first
  for (const rule of UNSUPPORTED_PATTERNS) {
    if (rule.pattern.test(trimmed)) {
      return {
        shouldConsumeUsage: false,
        nextPendingFlow: null,
        isUnsupported: true,
        assistantMessage: createAssistantMessage({
          content: rule.reason,
          isUnsupported: true,
          sections: [
            {
              title: 'What I Can Help With Instead',
              kind: 'guidance',
              items: [
                'Business Ideas & Launch Checklists',
                'Marketing Plans, Campaigns & Social Content',
                'Finance & Pricing Calculations (Net Profit, Margin, Budget Split, Pricing, Revenue)',
                'Business Growth, Freelancer Proposals & Business Plans',
              ],
            },
          ],
          followUps: [
            'How do I start a business?',
            'Calculate my business profit.',
            'Create a marketing plan.',
          ],
          actions: [
            {
              id: 'act_unsup_mkt',
              kind: 'marketplace',
              label: 'Browse verified specialists',
            },
            {
              id: 'act_unsup_sup',
              kind: 'support',
              label: 'Open Help & Support',
            },
          ],
        }),
      } as EngineOutput & { isUnsupported?: boolean };
    }
  }

  // Try matching a new explicit intent first so switching topics mid-chat feels effortless
  const matchedId = matchIntentQuestionId(trimmed);

  // If continuing a pending multi-step calculation & user replied with numeric values
  if (pendingFlow && (!matchedId || matchedId === pendingFlow.topicId)) {
    const nums = extractNumbersFromText(trimmed);
    if (nums.length > 0) {
      return buildTopicAnswer(pendingFlow.topicId, trimmed, profile, pendingFlow);
    }
  }

  if (matchedId) {
    return buildTopicAnswer(matchedId, trimmed, profile, null);
  }

  // Fallback for unrecognized / ambiguous questions — honest limitation + helpful shortcuts
  const suggestedCategory = findCategoryById('business-ideas');
  return {
    shouldConsumeUsage: false,
    nextPendingFlow: null,
    assistantMessage: createAssistantMessage({
      content:
        'I am a guided business advisor built around AIZDIGI’s six core business areas, so I do not invent answers for questions outside those topics. Try asking about one of the supported subjects below or choose a suggested prompt:',
      isUnsupported: true,
      sections: [
        {
          title: 'Supported Business Capabilities',
          kind: 'guidance',
          items: [
            'Business Ideas & Validation • Marketing & Campaigns',
            'Finance Calculations (Profit, Margin, Pricing, Budgets, Revenue Projections)',
            'Business Growth & Retention • Freelancer Proposals & Execution • Full Business Plans',
          ],
        },
      ],
      followUps: [
        suggestedCategory.questions[0].text,
        'Calculate my business profit.',
        'Create a marketing plan.',
        'How do I write a professional proposal?',
      ],
    }),
  };
}
