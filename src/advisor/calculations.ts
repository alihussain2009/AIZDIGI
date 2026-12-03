export interface NetProfitResult {
  valid: boolean;
  revenue: number;
  expenses: number;
  netProfit: number;
  marginPct: number | null;
  status: 'profit' | 'breakeven' | 'loss';
  note: string;
  error?: string;
}

export interface ProfitMarginResult {
  valid: boolean;
  profit: number;
  revenue: number;
  marginPct: number;
  note: string;
  error?: string;
}

export interface BudgetAllocationItem {
  label: string;
  percentage: number;
  amount: number;
  purpose: string;
}

export interface StartupBudgetResult {
  valid: boolean;
  totalBudget: number;
  allocatedTotal: number;
  remainingBudget: number;
  isOverBudget: boolean;
  items: BudgetAllocationItem[];
  note: string;
  error?: string;
}

export interface RevenueProjectionResult {
  valid: boolean;
  customerCount: number;
  avgRevenuePerCustomer: number;
  monthlyGrowthPct: number;
  month1Revenue: number;
  month3ProjectedRevenue: number;
  quarterTotalRevenue: number;
  annualRunRate: number;
  note: string;
  error?: string;
}

export interface ServicePricingResult {
  valid: boolean;
  directCost: number;
  overheadCost: number;
  totalCost: number;
  desiredMarginPct: number;
  recommendedPrice: number;
  grossProfit: number;
  markupPct: number;
  note: string;
  error?: string;
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '₹0';
  }
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toLocaleString('en-IN');
  return rounded < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function parseNumericToken(raw: string): number | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/₹|rs\.?|inr/gi, '')
    .replace(/,/g, '')
    .replace(/\s+/g, '');

  if (!cleaned) return null;

  let multiplier = 1;
  let numPart = cleaned;

  if (numPart.endsWith('lakhs') || numPart.endsWith('lakh')) {
    multiplier = 100000;
    numPart = numPart.replace(/lakhs?$/, '');
  } else if (numPart.endsWith('l')) {
    multiplier = 100000;
    numPart = numPart.slice(0, -1);
  } else if (numPart.endsWith('cr') || numPart.endsWith('crore')) {
    multiplier = 10000000;
    numPart = numPart.replace(/(crore|cr)$/, '');
  } else if (numPart.endsWith('k')) {
    multiplier = 1000;
    numPart = numPart.slice(0, -1);
  } else if (numPart.endsWith('%')) {
    numPart = numPart.slice(0, -1);
  }

  if (!/^-?\d+(\.\d+)?$/.test(numPart)) {
    return null;
  }

  const parsed = Number(numPart) * multiplier;
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
}

export function extractNumbersFromText(text: string): number[] {
  const matches =
    text.match(/(?:₹|rs\.?|inr)?\s*-?\d[\d,]*(?:\.\d+)?\s*(?:%|lakhs?|lakh|crore|cr|k|l)?/gi) ||
    [];
  const numbers: number[] = [];
  for (const token of matches) {
    const val = parseNumericToken(token);
    if (val !== null) {
      numbers.push(val);
    }
  }
  return numbers;
}

export function extractLabeledNumber(text: string, labels: string[]): number | undefined {
  for (const label of labels) {
    const regex = new RegExp(
      `(?:${label})\\s*(?:is|of|:|=)?\\s*((?:₹|rs\\.?|inr)?\\s*-?\\d[\\d,]*(?:\\.\\d+)?\\s*(?:%|lakhs?|lakh|crore|cr|k|l)?)`,
      'i'
    );
    const match = text.match(regex);
    if (match?.[1]) {
      const parsed = parseNumericToken(match[1]);
      if (parsed !== null) return parsed;
    }
    const suffixRegex = new RegExp(
      `((?:₹|rs\\.?|inr)?\\s*-?\\d[\\d,]*(?:\\.\\d+)?\\s*(?:%|lakhs?|lakh|crore|cr|k|l)?)\\s*(?:${label})`,
      'i'
    );
    const suffixMatch = text.match(suffixRegex);
    if (suffixMatch?.[1]) {
      const parsed = parseNumericToken(suffixMatch[1]);
      if (parsed !== null) return parsed;
    }
  }
  return undefined;
}

export function parseBudgetFromProfileString(raw?: string): number | null {
  if (!raw) return null;
  const nums = extractNumbersFromText(raw);
  if (nums.length === 0) return null;
  const positive = nums.filter((n) => n > 0);
  if (positive.length === 0) return null;
  if (positive.length >= 2 && raw.includes('-')) {
    return Math.round((positive[0] + positive[1]) / 2);
  }
  return positive[0];
}

export function calculateNetProfit(revenue: number, expenses: number): NetProfitResult {
  if (!Number.isFinite(revenue) || !Number.isFinite(expenses)) {
    return {
      valid: false,
      revenue: 0,
      expenses: 0,
      netProfit: 0,
      marginPct: null,
      status: 'breakeven',
      note: 'Provide valid numeric amounts for revenue and expenses.',
      error: 'Invalid revenue or expense amount provided.',
    };
  }
  if (revenue < 0 || expenses < 0) {
    return {
      valid: false,
      revenue,
      expenses,
      netProfit: 0,
      marginPct: null,
      status: 'breakeven',
      note: 'Revenue and expenses must be zero or positive values.',
      error: 'Revenue and expenses cannot be negative.',
    };
  }

  const netProfit = revenue - expenses;
  const marginPct = revenue > 0 ? Number(((netProfit / revenue) * 100).toFixed(2)) : null;
  const status: NetProfitResult['status'] =
    netProfit > 0 ? 'profit' : netProfit < 0 ? 'loss' : 'breakeven';

  const note =
    revenue === 0
      ? 'Profit margin percentage cannot be calculated when revenue is ₹0.'
      : status === 'profit'
        ? `Your business generates a positive net surplus of ${formatINR(netProfit)} (${marginPct}% margin).`
        : status === 'loss'
          ? `Expenses exceed revenue by ${formatINR(Math.abs(netProfit))}. Review fixed costs or pricing.`
          : 'Revenue and expenses are equal (break-even).';

  return {
    valid: true,
    revenue,
    expenses,
    netProfit,
    marginPct,
    status,
    note,
  };
}

export function calculateProfitMargin(profit: number, revenue: number): ProfitMarginResult {
  if (!Number.isFinite(profit) || !Number.isFinite(revenue)) {
    return {
      valid: false,
      profit: 0,
      revenue: 0,
      marginPct: 0,
      note: 'Provide valid numeric values for profit and revenue.',
      error: 'Invalid profit or revenue amount provided.',
    };
  }
  if (revenue <= 0) {
    return {
      valid: false,
      profit,
      revenue,
      marginPct: 0,
      note: 'Revenue must be greater than ₹0 to calculate profit margin without division by zero.',
      error: 'Revenue must be greater than zero to compute profit margin.',
    };
  }

  const marginPct = Number(((profit / revenue) * 100).toFixed(2));
  return {
    valid: true,
    profit,
    revenue,
    marginPct,
    note:
      marginPct >= 25
        ? `At ${marginPct}%, your margin provides healthy room for reinvestment and taxes.`
        : marginPct >= 10
          ? `At ${marginPct}%, margins are moderate. Keep delivery and acquisition costs disciplined.`
          : `At ${marginPct}%, margins are tight or negative; consider raising prices or trimming direct costs.`,
  };
}

export function calculateStartupBudgetAllocation(
  totalBudget: number,
  customAllocations?: Array<{ label: string; amount: number; purpose?: string }>
): StartupBudgetResult {
  if (!Number.isFinite(totalBudget) || totalBudget <= 0) {
    return {
      valid: false,
      totalBudget: 0,
      allocatedTotal: 0,
      remainingBudget: 0,
      isOverBudget: false,
      items: [],
      note: 'Provide a positive startup or monthly budget amount in INR.',
      error: 'Total budget must be greater than zero.',
    };
  }

  if (customAllocations && customAllocations.length > 0) {
    const validRows = customAllocations.filter(
      (row) => Number.isFinite(row.amount) && row.amount >= 0
    );
    if (validRows.length !== customAllocations.length) {
      return {
        valid: false,
        totalBudget,
        allocatedTotal: 0,
        remainingBudget: totalBudget,
        isOverBudget: false,
        items: [],
        note: 'All cost items must be zero or positive numbers.',
        error: 'One or more planned cost amounts are invalid or negative.',
      };
    }

    const allocatedTotal = validRows.reduce((sum, item) => sum + item.amount, 0);
    const remainingBudget = totalBudget - allocatedTotal;
    const isOverBudget = remainingBudget < 0;

    return {
      valid: true,
      totalBudget,
      allocatedTotal,
      remainingBudget,
      isOverBudget,
      items: validRows.map((item) => ({
        label: item.label,
        amount: Math.round(item.amount),
        percentage: Number(((item.amount / totalBudget) * 100).toFixed(1)),
        purpose: item.purpose || 'Planned expense item',
      })),
      note: isOverBudget
        ? `Planned costs exceed budget by ${formatINR(Math.abs(remainingBudget))}. Reduce scope or phase spending.`
        : `${formatINR(remainingBudget)} remains unallocated as an emergency reserve.`,
    };
  }

  const defaultSplits: Array<{ label: string; pct: number; purpose: string }> = [
    {
      label: 'Product, Storefront & Setup',
      pct: 35,
      purpose: 'Website/store build, branding assets, core tools',
    },
    {
      label: 'Customer Acquisition & Marketing',
      pct: 30,
      purpose: 'Content, local listings, initial test campaigns',
    },
    {
      label: 'Operations & Delivery Reserve',
      pct: 20,
      purpose: 'Software subscriptions, packaging, initial fulfilment',
    },
    {
      label: 'Contingency Buffer',
      pct: 15,
      purpose: 'Unplanned expenses and cash-flow safety cushion',
    },
  ];

  const items: BudgetAllocationItem[] = defaultSplits.map((split) => ({
    label: split.label,
    percentage: split.pct,
    amount: Math.round((totalBudget * split.pct) / 100),
    purpose: split.purpose,
  }));

  const operationalAllocated = items
    .slice(0, 3)
    .reduce((sum, item) => sum + item.amount, 0);
  const remainingBudget = totalBudget - operationalAllocated;

  return {
    valid: true,
    totalBudget,
    allocatedTotal: operationalAllocated,
    remainingBudget,
    isOverBudget: false,
    items,
    note: `Assumes 85% (${formatINR(operationalAllocated)}) deployed across build, marketing, and operations while keeping 15% (${formatINR(remainingBudget)}) as a contingency buffer.`,
  };
}

export function calculateRevenueProjection(
  customerCount: number,
  avgRevenuePerCustomer: number,
  monthlyGrowthPct = 0
): RevenueProjectionResult {
  if (
    !Number.isFinite(customerCount) ||
    !Number.isFinite(avgRevenuePerCustomer) ||
    !Number.isFinite(monthlyGrowthPct)
  ) {
    return {
      valid: false,
      customerCount: 0,
      avgRevenuePerCustomer: 0,
      monthlyGrowthPct: 0,
      month1Revenue: 0,
      month3ProjectedRevenue: 0,
      quarterTotalRevenue: 0,
      annualRunRate: 0,
      note: 'Provide valid numbers for customer count and average revenue per customer.',
      error: 'Invalid customer count, ticket size, or growth rate.',
    };
  }

  if (customerCount < 0 || avgRevenuePerCustomer < 0) {
    return {
      valid: false,
      customerCount,
      avgRevenuePerCustomer,
      monthlyGrowthPct,
      month1Revenue: 0,
      month3ProjectedRevenue: 0,
      quarterTotalRevenue: 0,
      annualRunRate: 0,
      note: 'Customer count and average order value cannot be negative.',
      error: 'Negative customer count or revenue value is not allowed.',
    };
  }

  const clampedGrowth = Math.max(-50, Math.min(monthlyGrowthPct, 100));
  const rate = clampedGrowth / 100;

  const month1Revenue = Math.round(customerCount * avgRevenuePerCustomer);
  const month2Revenue = Math.round(month1Revenue * (1 + rate));
  const month3ProjectedRevenue = Math.round(month2Revenue * (1 + rate));
  const quarterTotalRevenue = month1Revenue + month2Revenue + month3ProjectedRevenue;
  const annualRunRate = month1Revenue * 12;

  return {
    valid: true,
    customerCount,
    avgRevenuePerCustomer,
    monthlyGrowthPct: clampedGrowth,
    month1Revenue,
    month3ProjectedRevenue,
    quarterTotalRevenue,
    annualRunRate,
    note:
      customerCount === 0 || avgRevenuePerCustomer === 0
        ? 'With 0 paying customers or ₹0 average revenue, projected revenue is ₹0. Increase either variable to model sales.'
        : `Projection assumes consistent monthly demand with ${clampedGrowth}% month-over-month change across 90 days; actual sales depend on conversion and retention.`,
  };
}

export function calculateServicePricing(
  directCost: number,
  desiredMarginPct: number,
  overheadCost = 0
): ServicePricingResult {
  if (
    !Number.isFinite(directCost) ||
    !Number.isFinite(desiredMarginPct) ||
    !Number.isFinite(overheadCost)
  ) {
    return {
      valid: false,
      directCost: 0,
      overheadCost: 0,
      totalCost: 0,
      desiredMarginPct: 0,
      recommendedPrice: 0,
      grossProfit: 0,
      markupPct: 0,
      note: 'Provide numeric delivery cost and desired margin percentage.',
      error: 'Invalid cost or margin percentage.',
    };
  }

  if (directCost < 0 || overheadCost < 0) {
    return {
      valid: false,
      directCost,
      overheadCost,
      totalCost: 0,
      desiredMarginPct,
      recommendedPrice: 0,
      grossProfit: 0,
      markupPct: 0,
      note: 'Costs cannot be negative.',
      error: 'Direct and overhead costs must be zero or greater.',
    };
  }

  if (desiredMarginPct < 0 || desiredMarginPct >= 100) {
    return {
      valid: false,
      directCost,
      overheadCost,
      totalCost: directCost + overheadCost,
      desiredMarginPct,
      recommendedPrice: 0,
      grossProfit: 0,
      markupPct: 0,
      note: 'Desired profit margin must be between 0% and 99% (a 100%+ margin causes division by zero or invalid pricing).',
      error: 'Desired margin must be >= 0% and strictly below 100%.',
    };
  }

  const totalCost = directCost + overheadCost;
  const marginRatio = desiredMarginPct / 100;
  const denominator = Number((1 - marginRatio).toFixed(6));
  const rawPrice = denominator > 0 ? totalCost / denominator : 0;
  const recommendedPrice = totalCost === 0 ? 0 : Math.ceil(Number(rawPrice.toFixed(4)));
  const grossProfit = recommendedPrice - totalCost;
  const markupPct = totalCost > 0 ? Number(((grossProfit / totalCost) * 100).toFixed(1)) : 0;

  return {
    valid: true,
    directCost,
    overheadCost,
    totalCost,
    desiredMarginPct,
    recommendedPrice,
    grossProfit,
    markupPct,
    note: `Calculated using Price = Total Cost / (1 - Margin%). At ${formatINR(recommendedPrice)}, you recover ${formatINR(totalCost)} in costs and keep ${formatINR(grossProfit)} gross profit (${desiredMarginPct}% target margin).`,
  };
}
