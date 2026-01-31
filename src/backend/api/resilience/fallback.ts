import { ProviderError, logError, classifyError } from './errors';

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
  staleAt: number;
};

class StaleCache {
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private readonly staleTTLMultiplier = 6;

  get<T>(key: string): { value: T; isStale: boolean } | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;

    const now = Date.now();
    const isStale = now > entry.staleAt;

    return { value: entry.value, isStale };
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlMs * this.staleTTLMultiplier,
      staleAt: Date.now() + ttlMs,
    });
  }

  getStale<T>(key: string): T | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }
}

export const staleCache = new StaleCache();

export interface FallbackResult<T> {
  data: T;
  source: 'fresh' | 'stale' | 'fallback';
  error?: ProviderError;
}

export interface FallbackOptions<T> {
  cacheKey: string;
  cacheTTL: number;
  fallbackData: T;
  provider: string;
  context?: Record<string, unknown>;
}

export async function withFallback<T>(
  fetcher: () => T | Promise<T>,
  options: FallbackOptions<T>
): Promise<FallbackResult<T>> {
  const { cacheKey, cacheTTL, fallbackData, provider, context = {} } = options;

  try {
    const result = fetcher();
    const data = result instanceof Promise ? await result : result;

    staleCache.set(cacheKey, data, cacheTTL);

    return {
      data,
      source: 'fresh',
    };
  } catch (error) {
    const providerError = classifyError(error, provider);
    logError(providerError, { cacheKey, ...context });

    const staleData = staleCache.getStale<T>(cacheKey);
    if (staleData !== null) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[Fallback] Serving stale cache for: ${cacheKey}`);
      }

      return {
        data: staleData,
        source: 'stale',
        error: providerError,
      };
    }

    if (process.env.NODE_ENV === 'development') {
      console.warn(`[Fallback] Serving fallback data for: ${cacheKey}`);
    }

    return {
      data: fallbackData,
      source: 'fallback',
      error: providerError,
    };
  }
}

export function withFallbackSync<T>(
  fetcher: () => T,
  options: FallbackOptions<T>
): FallbackResult<T> {
  const { cacheKey, cacheTTL, fallbackData, provider, context = {} } = options;

  try {
    const data = fetcher();

    staleCache.set(cacheKey, data, cacheTTL);

    return {
      data,
      source: 'fresh',
    };
  } catch (error) {
    const providerError = classifyError(error, provider);
    logError(providerError, { cacheKey, ...context });

    const staleData = staleCache.getStale<T>(cacheKey);
    if (staleData !== null) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[Fallback] Serving stale cache for: ${cacheKey}`);
      }

      return {
        data: staleData,
        source: 'stale',
        error: providerError,
      };
    }

    if (process.env.NODE_ENV === 'development') {
      console.warn(`[Fallback] Serving fallback data for: ${cacheKey}`);
    }

    return {
      data: fallbackData,
      source: 'fallback',
      error: providerError,
    };
  }
}

export interface CircuitState {
  failures: number;
  lastFailure: number;
  isOpen: boolean;
}

const circuits: Map<string, CircuitState> = new Map();
const FAILURE_THRESHOLD = 5;
const RECOVERY_TIME = 30000;

export function getCircuitState(provider: string): CircuitState {
  const state = circuits.get(provider);
  if (!state) {
    return { failures: 0, lastFailure: 0, isOpen: false };
  }

  if (state.isOpen && Date.now() - state.lastFailure > RECOVERY_TIME) {
    state.isOpen = false;
    state.failures = 0;
    circuits.set(provider, state);
  }

  return state;
}

export function recordFailure(provider: string): void {
  const state = getCircuitState(provider);
  state.failures++;
  state.lastFailure = Date.now();

  if (state.failures >= FAILURE_THRESHOLD) {
    state.isOpen = true;
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[Circuit Breaker] Circuit opened for: ${provider}`);
    }
  }

  circuits.set(provider, state);
}

export function recordSuccess(provider: string): void {
  const state = circuits.get(provider);
  if (state) {
    state.failures = Math.max(0, state.failures - 1);
    circuits.set(provider, state);
  }
}

export function isCircuitOpen(provider: string): boolean {
  return getCircuitState(provider).isOpen;
}

export function resetCircuit(provider: string): void {
  circuits.delete(provider);
}
