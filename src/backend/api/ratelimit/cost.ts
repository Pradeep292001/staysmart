export interface CostConfig {
  searchCostPerRequest: number;
  detailCostPerRequest: number;
  dailyBudget: number;
  monthlyBudget: number;
}

export interface CostEntry {
  timestamp: number;
  endpoint: string;
  cost: number;
  ip: string;
}

export interface CostSummary {
  today: number;
  thisMonth: number;
  dailyBudget: number;
  monthlyBudget: number;
  dailyRemaining: number;
  monthlyRemaining: number;
  hardCutoffActive: boolean;
}

const DEFAULT_CONFIG: CostConfig = {
  searchCostPerRequest: 0.001,
  detailCostPerRequest: 0.0005,
  dailyBudget: parseFloat(process.env.API_DAILY_BUDGET || '10'),
  monthlyBudget: parseFloat(process.env.API_MONTHLY_BUDGET || '200'),
};

const costLog: CostEntry[] = [];
const MAX_COST_LOG = 10000;

let config = { ...DEFAULT_CONFIG };
let hardCutoffActive = false;

function getTodayStart(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

function getMonthStart(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}

export function trackCost(endpoint: string, ip: string): void {
  const cost = endpoint === 'search'
    ? config.searchCostPerRequest
    : config.detailCostPerRequest;

  costLog.push({
    timestamp: Date.now(),
    endpoint,
    cost,
    ip,
  });

  if (costLog.length > MAX_COST_LOG) {
    costLog.shift();
  }

  checkBudgetLimits();
}

function calculateCostSince(since: number): number {
  return costLog
    .filter((entry) => entry.timestamp >= since)
    .reduce((sum, entry) => sum + entry.cost, 0);
}

function checkBudgetLimits(): void {
  const todayCost = calculateCostSince(getTodayStart());
  const monthCost = calculateCostSince(getMonthStart());

  if (todayCost >= config.dailyBudget || monthCost >= config.monthlyBudget) {
    if (!hardCutoffActive) {
      hardCutoffActive = true;
      if (process.env.NODE_ENV === 'development') {
        console.warn('[CostProtection] Hard cutoff activated - budget exceeded');
      }
    }
  }
}

export function isHardCutoffActive(): boolean {
  const todayCost = calculateCostSince(getTodayStart());
  const monthCost = calculateCostSince(getMonthStart());

  hardCutoffActive = todayCost >= config.dailyBudget || monthCost >= config.monthlyBudget;
  return hardCutoffActive;
}

export function getCostSummary(): CostSummary {
  const todayCost = calculateCostSince(getTodayStart());
  const monthCost = calculateCostSince(getMonthStart());

  return {
    today: Math.round(todayCost * 1000) / 1000,
    thisMonth: Math.round(monthCost * 1000) / 1000,
    dailyBudget: config.dailyBudget,
    monthlyBudget: config.monthlyBudget,
    dailyRemaining: Math.max(0, Math.round((config.dailyBudget - todayCost) * 1000) / 1000),
    monthlyRemaining: Math.max(0, Math.round((config.monthlyBudget - monthCost) * 1000) / 1000),
    hardCutoffActive: isHardCutoffActive(),
  };
}

export function getCostByIp(ip: string): { today: number; total: number } {
  const todayStart = getTodayStart();

  const todayCost = costLog
    .filter((entry) => entry.ip === ip && entry.timestamp >= todayStart)
    .reduce((sum, entry) => sum + entry.cost, 0);

  const totalCost = costLog
    .filter((entry) => entry.ip === ip)
    .reduce((sum, entry) => sum + entry.cost, 0);

  return {
    today: Math.round(todayCost * 10000) / 10000,
    total: Math.round(totalCost * 10000) / 10000,
  };
}

export function getTopCostIps(limit: number = 10): { ip: string; cost: number }[] {
  const costByIp: Record<string, number> = {};

  for (const entry of costLog) {
    costByIp[entry.ip] = (costByIp[entry.ip] || 0) + entry.cost;
  }

  return Object.entries(costByIp)
    .map(([ip, cost]) => ({ ip, cost: Math.round(cost * 1000) / 1000 }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, limit);
}

export function updateCostConfig(newConfig: Partial<CostConfig>): void {
  config = { ...config, ...newConfig };

  if (process.env.NODE_ENV === 'development') {
    console.log('[CostProtection] Config updated:', config);
  }
}

export function resetHardCutoff(): void {
  hardCutoffActive = false;

  if (process.env.NODE_ENV === 'development') {
    console.log('[CostProtection] Hard cutoff manually reset');
  }
}

export function clearCostLog(): void {
  costLog.length = 0;
  hardCutoffActive = false;
}

export function getHardCutoffMessage(): string {
  return 'Service temporarily limited due to high demand. Please try again later.';
}
