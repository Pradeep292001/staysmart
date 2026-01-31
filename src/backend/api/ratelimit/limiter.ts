export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  keyPrefix: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfter: number | null;
  message: string | null;
}

interface WindowEntry {
  count: number;
  windowStart: number;
}

class SlidingWindowLimiter {
  private windows: Map<string, WindowEntry> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startCleanup();
  }

  private startCleanup(): void {
    if (this.cleanupInterval) return;
    this.cleanupInterval = setInterval(() => {
      this.evictExpired();
    }, 60000);
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.windows) {
      if (now - entry.windowStart > 5 * 60 * 1000) {
        this.windows.delete(key);
      }
    }
  }

  check(key: string, config: RateLimitConfig): RateLimitResult {
    const now = Date.now();
    const entry = this.windows.get(key);

    if (!entry || now - entry.windowStart >= config.windowMs) {
      this.windows.set(key, { count: 1, windowStart: now });
      return {
        allowed: true,
        remaining: config.maxRequests - 1,
        resetAt: now + config.windowMs,
        retryAfter: null,
        message: null,
      };
    }

    const elapsed = now - entry.windowStart;
    const remaining = config.windowMs - elapsed;

    if (entry.count >= config.maxRequests) {
      const retryAfter = Math.ceil(remaining / 1000);
      return {
        allowed: false,
        remaining: 0,
        resetAt: entry.windowStart + config.windowMs,
        retryAfter,
        message: `Too many requests. Please try again in ${retryAfter} seconds.`,
      };
    }

    entry.count++;
    this.windows.set(key, entry);

    return {
      allowed: true,
      remaining: config.maxRequests - entry.count,
      resetAt: entry.windowStart + config.windowMs,
      retryAfter: null,
      message: null,
    };
  }

  reset(key: string): void {
    this.windows.delete(key);
  }

  getUsage(key: string, config: RateLimitConfig): { count: number; remaining: number } {
    const entry = this.windows.get(key);
    const now = Date.now();

    if (!entry || now - entry.windowStart >= config.windowMs) {
      return { count: 0, remaining: config.maxRequests };
    }

    return {
      count: entry.count,
      remaining: Math.max(0, config.maxRequests - entry.count),
    };
  }

  stats(): { totalKeys: number; activeKeys: number } {
    const now = Date.now();
    let activeKeys = 0;

    for (const [, entry] of this.windows) {
      if (now - entry.windowStart < 60000) {
        activeKeys++;
      }
    }

    return {
      totalKeys: this.windows.size,
      activeKeys,
    };
  }
}

export const limiter = new SlidingWindowLimiter();

export const RATE_LIMITS = {
  SEARCH: {
    maxRequests: 30,
    windowMs: 60 * 1000,
    keyPrefix: 'search',
  } as RateLimitConfig,

  SEARCH_BURST: {
    maxRequests: 10,
    windowMs: 10 * 1000,
    keyPrefix: 'search_burst',
  } as RateLimitConfig,

  STAY_DETAIL: {
    maxRequests: 60,
    windowMs: 60 * 1000,
    keyPrefix: 'detail',
  } as RateLimitConfig,

  GLOBAL: {
    maxRequests: 100,
    windowMs: 60 * 1000,
    keyPrefix: 'global',
  } as RateLimitConfig,
} as const;
