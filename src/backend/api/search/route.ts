import { mockStays } from '@/services/data/mockStays';
import { Stay } from '@/domain/stay';
import { rankStays, StayScore } from '@/backend/api/ranking/score';
import { getPriceTrend, PriceTrend } from '@/backend/api/pricing/trends';
import { getTrustSignals, PriceConfidence, DemandSignal } from '@/backend/api/signals/trust';
import { cacheGet, buildCacheKey } from '@/backend/api/cache';
import { safeExecuteSync, logError, classifyError } from '@/backend/api/resilience';
import {
  throttleSearch,
  isHardCutoffActive,
  trackCost,
  getHardCutoffMessage,
  type ThrottleResult,
} from '@/backend/api/ratelimit';
import { isBookingEnabled } from '@/backend/api/config/dataSource';
import { searchWithBooking, BookingSearchResult } from './bookingSearch';

export interface SearchParams {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  intent?: string;
}

export interface SearchResultStay {
  id: string;
  name: string;
  image: string;
  pricePerNight: number;
  currency: string;
  rating: number;
  amenities: string[];
  distanceFromCenter: number;
  city: string;
  label: StayScore['label'];
  priceTrend: PriceTrend;
  priceConfidence: PriceConfidence;
  demandSignal: DemandSignal;
}

function filterByDestination(stays: Stay[], destination: string): Stay[] {
  const query = destination.toLowerCase();
  return stays.filter(
    (stay) =>
      stay.location.city.toLowerCase().includes(query) ||
      stay.location.address.toLowerCase().includes(query)
  );
}

function filterByIntent(stays: Stay[], intent: string): Stay[] {
  const query = intent.toLowerCase();
  let filtered = [...stays];

  const priceMatch = query.match(/under\s*₹?\s*(\d+)/i);
  if (priceMatch) {
    const maxPrice = parseInt(priceMatch[1]);
    filtered = filtered.filter((stay) => stay.pricePerNight <= maxPrice);
  }

  if (query.includes('budget') || query.includes('cheap')) {
    filtered = filtered.filter((stay) => stay.pricePerNight <= 4000);
  }

  if (query.includes('luxury') || query.includes('premium')) {
    filtered = filtered.filter((stay) => stay.pricePerNight >= 7000);
  }

  if (query.includes('business')) {
    filtered = filtered.filter((stay) =>
      stay.amenities.some((a) => a.toLowerCase().includes('business'))
    );
  }

  if (query.includes('airport')) {
    filtered = filtered.filter(
      (stay) =>
        stay.amenities.some((a) => a.toLowerCase().includes('airport')) ||
        stay.location.address.toLowerCase().includes('airport')
    );
  }

  if (query.includes('beach')) {
    filtered = filtered.filter(
      (stay) =>
        stay.amenities.some((a) => a.toLowerCase().includes('beach')) ||
        stay.description.toLowerCase().includes('beach')
    );
  }

  if (query.includes('pool')) {
    filtered = filtered.filter((stay) =>
      stay.amenities.some((a) => a.toLowerCase().includes('pool'))
    );
  }

  if (query.includes('spa')) {
    filtered = filtered.filter((stay) =>
      stay.amenities.some((a) => a.toLowerCase().includes('spa'))
    );
  }

  return filtered;
}

function executeSearchInternal(params: SearchParams): SearchResultStay[] {
  let results = [...mockStays];

  if (params.destination) {
    results = filterByDestination(results, params.destination);
  }

  if (params.intent) {
    results = filterByIntent(results, params.intent);
  }

  const ranked = rankStays(results, params.intent);

  return ranked.map(({ stay, score }) => {
    const trustSignals = getTrustSignals(stay.id, stay.pricePerNight, stay.location.city);
    return {
      id: stay.id,
      name: stay.name,
      image: stay.images[0],
      pricePerNight: stay.pricePerNight,
      currency: stay.currency,
      rating: stay.rating,
      amenities: stay.amenities.slice(0, 4),
      distanceFromCenter: stay.distanceFromCenter,
      city: stay.location.city,
      label: score.label,
      priceTrend: getPriceTrend(stay.id, stay.pricePerNight),
      priceConfidence: trustSignals.priceConfidence,
      demandSignal: trustSignals.demandSignal,
    };
  });
}

function executeSearch(params: SearchParams): SearchResultStay[] {
  const { data } = safeExecuteSync(
    () => executeSearchInternal(params),
    {
      fallback: [],
      provider: 'search-service',
      context: { params },
    }
  );
  return data;
}

export interface SearchResponse {
  results: SearchResultStay[];
  limited: boolean;
  message: string | null;
  headers: Record<string, string>;
}

export async function searchStays(params: SearchParams): Promise<SearchResultStay[]> {
  return cacheGet('search', {
    destination: params.destination,
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    guests: params.guests,
    intent: params.intent,
  }, () => executeSearch(params));
}

export function searchStaysSync(params: SearchParams): SearchResultStay[] {
  return executeSearch(params);
}

export function searchStaysWithRateLimit(
  params: SearchParams,
  ip: string
): SearchResponse {
  if (isHardCutoffActive()) {
    return {
      results: [],
      limited: true,
      message: getHardCutoffMessage(),
      headers: {},
    };
  }

  const throttle = throttleSearch({ ip, endpoint: 'search' });

  if (!throttle.allowed) {
    return {
      results: [],
      limited: true,
      message: throttle.reason,
      headers: throttle.headers,
    };
  }

  trackCost('search', ip);

  const results = executeSearch(params);

  return {
    results,
    limited: false,
    message: null,
    headers: throttle.headers,
  };
}

export async function searchStaysWithRateLimitAsync(
  params: SearchParams,
  ip: string
): Promise<SearchResponse> {
  if (isHardCutoffActive()) {
    return {
      results: [],
      limited: true,
      message: getHardCutoffMessage(),
      headers: {},
    };
  }

  const throttle = throttleSearch({ ip, endpoint: 'search' });

  if (!throttle.allowed) {
    return {
      results: [],
      limited: true,
      message: throttle.reason,
      headers: throttle.headers,
    };
  }

  trackCost('search', ip);

  const results = await searchStays(params);

  return {
    results,
    limited: false,
    message: null,
    headers: throttle.headers,
  };
}

export interface UnifiedSearchResponse {
  results: SearchResultStay[];
  source: 'mock' | 'booking' | 'cache';
  limited: boolean;
  costProtected: boolean;
  safeModeActive: boolean;
  message: string | null;
  stats: {
    requestCount: number;
    dailyRemaining: number;
    costToday: number;
    costRemaining: number;
    safeModeEnabled: boolean;
    safeModeLimits: {
      remainingRequests: number;
      remainingCostINR: number;
    };
  };
}

export async function unifiedSearch(
  params: SearchParams,
  ip: string
): Promise<UnifiedSearchResponse> {
  if (isBookingEnabled()) {
    const bookingResult = await searchWithBooking(params, ip);
    return {
      results: bookingResult.results,
      source: bookingResult.source,
      limited: bookingResult.rateLimited,
      costProtected: bookingResult.costProtected,
      safeModeActive: bookingResult.safeModeActive,
      message: bookingResult.message,
      stats: bookingResult.stats,
    };
  }

  const mockResponse = searchStaysWithRateLimit(params, ip);
  return {
    results: mockResponse.results,
    source: 'mock',
    limited: mockResponse.limited,
    costProtected: false,
    safeModeActive: false,
    message: mockResponse.message,
    stats: {
      requestCount: 0,
      dailyRemaining: 0,
      costToday: 0,
      costRemaining: 0,
      safeModeEnabled: false,
      safeModeLimits: {
        remainingRequests: 0,
        remainingCostINR: 0,
      },
    },
  };
}
