import { memoryCache } from './memory';
import { requestDeduplicator } from './dedup';

export const TTL = {
  SEARCH: 10 * 60 * 1000,
  STAY_DETAILS: 30 * 60 * 1000,
} as const;

export type CacheNamespace = 'search' | 'stay';

interface CacheKeyParams {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  intent?: string;
  stayId?: string;
}

function hashIntent(intent: string | undefined): string {
  if (!intent) return 'none';
  let hash = 0;
  for (let i = 0; i < intent.length; i++) {
    const char = intent.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export function buildCacheKey(namespace: CacheNamespace, params: CacheKeyParams): string {
  if (namespace === 'stay' && params.stayId) {
    return `stay:${params.stayId}`;
  }

  const parts = [
    namespace,
    params.destination || 'all',
    params.checkIn || 'any',
    params.checkOut || 'any',
    params.guests?.toString() || '1',
    hashIntent(params.intent),
  ];

  return parts.join(':');
}

function getTTL(namespace: CacheNamespace): number {
  return namespace === 'search' ? TTL.SEARCH : TTL.STAY_DETAILS;
}

export async function cacheGet<T>(
  namespace: CacheNamespace,
  params: CacheKeyParams,
  fetcher: () => T | Promise<T>
): Promise<T> {
  const key = buildCacheKey(namespace, params);
  const ttl = getTTL(namespace);

  const cached = memoryCache.get<T>(key);
  if (cached !== null) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Cache] L1 HIT: ${key}`);
    }
    return cached;
  }

  const result = await requestDeduplicator.dedupe(key, async () => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Cache] L2 DEDUPE: ${key}`);
    }

    const fetcherResult = fetcher();
    const data = fetcherResult instanceof Promise ? await fetcherResult : fetcherResult;

    memoryCache.set(key, data, ttl);

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Cache] SET: ${key} (TTL: ${ttl / 1000}s)`);
    }

    return data;
  });

  return result;
}

export function cacheInvalidate(namespace: CacheNamespace, params: CacheKeyParams): void {
  const key = buildCacheKey(namespace, params);
  memoryCache.delete(key);

  if (process.env.NODE_ENV === 'development') {
    console.log(`[Cache] INVALIDATE: ${key}`);
  }
}

export function cacheInvalidatePattern(pattern: string): number {
  const stats = memoryCache.stats();
  let invalidated = 0;

  for (const key of stats.keys) {
    if (key.includes(pattern)) {
      memoryCache.delete(key);
      invalidated++;
    }
  }

  if (process.env.NODE_ENV === 'development') {
    console.log(`[Cache] INVALIDATE PATTERN: ${pattern} (${invalidated} keys)`);
  }

  return invalidated;
}

export function cacheClear(): void {
  memoryCache.clear();
  requestDeduplicator.clear();

  if (process.env.NODE_ENV === 'development') {
    console.log('[Cache] CLEARED');
  }
}

export function cacheStats(): {
  l1: { size: number; keys: string[] };
  l2: { pending: number; keys: string[] };
} {
  return {
    l1: memoryCache.stats(),
    l2: requestDeduplicator.stats(),
  };
}

export { memoryCache } from './memory';
export { requestDeduplicator } from './dedup';
