export interface SafeModeConfig {
  enabled: boolean;
  maxDailyRequests: number;
  maxDailyCostINR: number;
  maxRequestsPerTest: number;
  blockRealApiWhenMissingKey: boolean;
}

const config: SafeModeConfig = {
  enabled: process.env.SAFE_MODE !== 'false',
  maxDailyRequests: parseInt(process.env.SAFE_MODE_MAX_DAILY_REQUESTS || '10', 10),
  maxDailyCostINR: parseFloat(process.env.SAFE_MODE_MAX_DAILY_COST || '1.0'),
  maxRequestsPerTest: parseInt(process.env.SAFE_MODE_MAX_REQUESTS_PER_TEST || '3', 10),
  blockRealApiWhenMissingKey: true,
};

let realApiRequestCount = 0;
let realApiCostINR = 0;
let testRequestCount = 0;
let lastResetDate = new Date().toDateString();

function resetDailyCountersIfNeeded(): void {
  const today = new Date().toDateString();
  if (today !== lastResetDate) {
    realApiRequestCount = 0;
    realApiCostINR = 0;
    testRequestCount = 0;
    lastResetDate = today;
  }
}

export function isSafeModeEnabled(): boolean {
  return config.enabled;
}

export function setSafeMode(enabled: boolean): void {
  config.enabled = enabled;
  if (enabled) {
    console.log('[SafeMode] Enabled - All paid API requests will be blocked');
  } else {
    console.log('[SafeMode] Disabled - Real API requests allowed (use with caution)');
  }
}

export function getSafeModeConfig(): SafeModeConfig {
  return { ...config };
}

export interface SafeModeCheckResult {
  allowed: boolean;
  reason: string | null;
  useMock: boolean;
}

export function checkSafeMode(context: { isRealApi: boolean; estimatedCost?: number }): SafeModeCheckResult {
  resetDailyCountersIfNeeded();

  if (!context.isRealApi) {
    return { allowed: true, reason: null, useMock: false };
  }

  if (config.enabled) {
    return {
      allowed: false,
      reason: 'Real data temporarily disabled. Showing mock data.',
      useMock: true,
    };
  }

  if (realApiRequestCount >= config.maxDailyRequests) {
    return {
      allowed: false,
      reason: 'Daily API request limit reached. Showing mock data.',
      useMock: true,
    };
  }

  if (realApiCostINR >= config.maxDailyCostINR) {
    return {
      allowed: false,
      reason: 'Daily API cost limit reached. Showing mock data.',
      useMock: true,
    };
  }

  if (testRequestCount >= config.maxRequestsPerTest) {
    return {
      allowed: false,
      reason: 'Test request limit reached. Showing mock data.',
      useMock: true,
    };
  }

  return { allowed: true, reason: null, useMock: false };
}

export function recordRealApiRequest(costINR: number = 0): void {
  resetDailyCountersIfNeeded();
  realApiRequestCount++;
  realApiCostINR += costINR;
  testRequestCount++;
}

export function getSafeModeStats(): {
  realApiRequestCount: number;
  realApiCostINR: number;
  testRequestCount: number;
  remainingRequests: number;
  remainingCostINR: number;
  remainingTestRequests: number;
} {
  resetDailyCountersIfNeeded();
  return {
    realApiRequestCount,
    realApiCostINR,
    testRequestCount,
    remainingRequests: Math.max(0, config.maxDailyRequests - realApiRequestCount),
    remainingCostINR: Math.max(0, config.maxDailyCostINR - realApiCostINR),
    remainingTestRequests: Math.max(0, config.maxRequestsPerTest - testRequestCount),
  };
}

export function resetTestCounter(): void {
  testRequestCount = 0;
}

export const SAFE_MODE_MESSAGE = 'Real data temporarily disabled. Showing mock data.';
