import { limiter, RateLimitConfig, RateLimitResult, RATE_LIMITS } from './limiter';

export interface ThrottleContext {
  ip: string;
  endpoint: string;
  userId?: string;
}

export interface ThrottleResult {
  allowed: boolean;
  limited: boolean;
  reason: string | null;
  retryAfter: number | null;
  headers: Record<string, string>;
}

const BLOCKED_IPS = new Set<string>();
const DAILY_USAGE: Map<string, { count: number; date: string }> = new Map();
const DAILY_LIMIT = 1000;

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0];
}

function buildKey(prefix: string, ip: string): string {
  return `${prefix}:${ip}`;
}

export function extractIp(headers: Record<string, string | undefined>): string {
  const forwarded = headers['x-forwarded-for'];
  if (forwarded) {
    const ips = forwarded.split(',');
    return ips[0].trim();
  }

  const realIp = headers['x-real-ip'];
  if (realIp) {
    return realIp.trim();
  }

  return '127.0.0.1';
}

function checkDailyLimit(ip: string): { allowed: boolean; remaining: number } {
  const today = getTodayDate();
  const usage = DAILY_USAGE.get(ip);

  if (!usage || usage.date !== today) {
    DAILY_USAGE.set(ip, { count: 1, date: today });
    return { allowed: true, remaining: DAILY_LIMIT - 1 };
  }

  if (usage.count >= DAILY_LIMIT) {
    return { allowed: false, remaining: 0 };
  }

  usage.count++;
  DAILY_USAGE.set(ip, usage);
  return { allowed: true, remaining: DAILY_LIMIT - usage.count };
}

function applyLimit(ip: string, config: RateLimitConfig): RateLimitResult {
  const key = buildKey(config.keyPrefix, ip);
  return limiter.check(key, config);
}

export function throttleSearch(context: ThrottleContext): ThrottleResult {
  const { ip } = context;

  if (BLOCKED_IPS.has(ip)) {
    return {
      allowed: false,
      limited: true,
      reason: 'Access temporarily restricted. Please contact support if this continues.',
      retryAfter: null,
      headers: {},
    };
  }

  const dailyCheck = checkDailyLimit(ip);
  if (!dailyCheck.allowed) {
    return {
      allowed: false,
      limited: true,
      reason: 'Daily request limit reached. Please try again tomorrow.',
      retryAfter: null,
      headers: {
        'X-RateLimit-Daily-Remaining': '0',
        'X-RateLimit-Daily-Reset': 'tomorrow',
      },
    };
  }

  const burstResult = applyLimit(ip, RATE_LIMITS.SEARCH_BURST);
  if (!burstResult.allowed) {
    return {
      allowed: false,
      limited: true,
      reason: burstResult.message,
      retryAfter: burstResult.retryAfter,
      headers: {
        'X-RateLimit-Limit': String(RATE_LIMITS.SEARCH_BURST.maxRequests),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.ceil(burstResult.resetAt / 1000)),
        'Retry-After': String(burstResult.retryAfter),
      },
    };
  }

  const minuteResult = applyLimit(ip, RATE_LIMITS.SEARCH);
  if (!minuteResult.allowed) {
    return {
      allowed: false,
      limited: true,
      reason: minuteResult.message,
      retryAfter: minuteResult.retryAfter,
      headers: {
        'X-RateLimit-Limit': String(RATE_LIMITS.SEARCH.maxRequests),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.ceil(minuteResult.resetAt / 1000)),
        'Retry-After': String(minuteResult.retryAfter),
      },
    };
  }

  return {
    allowed: true,
    limited: false,
    reason: null,
    retryAfter: null,
    headers: {
      'X-RateLimit-Limit': String(RATE_LIMITS.SEARCH.maxRequests),
      'X-RateLimit-Remaining': String(minuteResult.remaining),
      'X-RateLimit-Reset': String(Math.ceil(minuteResult.resetAt / 1000)),
    },
  };
}

export function throttleStayDetail(context: ThrottleContext): ThrottleResult {
  const { ip } = context;

  if (BLOCKED_IPS.has(ip)) {
    return {
      allowed: false,
      limited: true,
      reason: 'Access temporarily restricted.',
      retryAfter: null,
      headers: {},
    };
  }

  const result = applyLimit(ip, RATE_LIMITS.STAY_DETAIL);
  if (!result.allowed) {
    return {
      allowed: false,
      limited: true,
      reason: result.message,
      retryAfter: result.retryAfter,
      headers: {
        'X-RateLimit-Limit': String(RATE_LIMITS.STAY_DETAIL.maxRequests),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000)),
        'Retry-After': String(result.retryAfter),
      },
    };
  }

  return {
    allowed: true,
    limited: false,
    reason: null,
    retryAfter: null,
    headers: {
      'X-RateLimit-Limit': String(RATE_LIMITS.STAY_DETAIL.maxRequests),
      'X-RateLimit-Remaining': String(result.remaining),
      'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000)),
    },
  };
}

export function throttleGlobal(ip: string): ThrottleResult {
  if (BLOCKED_IPS.has(ip)) {
    return {
      allowed: false,
      limited: true,
      reason: 'Access restricted.',
      retryAfter: null,
      headers: {},
    };
  }

  const result = applyLimit(ip, RATE_LIMITS.GLOBAL);
  if (!result.allowed) {
    return {
      allowed: false,
      limited: true,
      reason: result.message,
      retryAfter: result.retryAfter,
      headers: {
        'Retry-After': String(result.retryAfter),
      },
    };
  }

  return {
    allowed: true,
    limited: false,
    reason: null,
    retryAfter: null,
    headers: {},
  };
}

export function blockIp(ip: string): void {
  BLOCKED_IPS.add(ip);
  if (process.env.NODE_ENV === 'development') {
    console.log(`[RateLimit] IP blocked: ${ip}`);
  }
}

export function unblockIp(ip: string): void {
  BLOCKED_IPS.delete(ip);
}

export function isBlocked(ip: string): boolean {
  return BLOCKED_IPS.has(ip);
}

export function getUsageStats(ip: string): {
  search: { count: number; remaining: number };
  detail: { count: number; remaining: number };
  daily: { count: number; remaining: number };
  blocked: boolean;
} {
  const searchKey = buildKey(RATE_LIMITS.SEARCH.keyPrefix, ip);
  const detailKey = buildKey(RATE_LIMITS.STAY_DETAIL.keyPrefix, ip);

  const today = getTodayDate();
  const dailyUsage = DAILY_USAGE.get(ip);
  const dailyCount = dailyUsage?.date === today ? dailyUsage.count : 0;

  return {
    search: limiter.getUsage(searchKey, RATE_LIMITS.SEARCH),
    detail: limiter.getUsage(detailKey, RATE_LIMITS.STAY_DETAIL),
    daily: { count: dailyCount, remaining: Math.max(0, DAILY_LIMIT - dailyCount) },
    blocked: BLOCKED_IPS.has(ip),
  };
}

export function resetLimits(ip: string): void {
  limiter.reset(buildKey(RATE_LIMITS.SEARCH.keyPrefix, ip));
  limiter.reset(buildKey(RATE_LIMITS.SEARCH_BURST.keyPrefix, ip));
  limiter.reset(buildKey(RATE_LIMITS.STAY_DETAIL.keyPrefix, ip));
  limiter.reset(buildKey(RATE_LIMITS.GLOBAL.keyPrefix, ip));
  DAILY_USAGE.delete(ip);
}
