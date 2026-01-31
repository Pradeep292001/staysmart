import { Stay } from '@/domain/stay';
import { fetchBookingSearchWithMeta, BookingSearchParams } from '@/services/booking/client';
import { mapBookingSearchResultsToStays } from '@/services/booking/mapper';
import { SearchParams, SearchResultStay } from './route';
import { rankStays } from '@/backend/api/ranking/score';
import { getPriceTrend } from '@/backend/api/pricing/trends';
import { getTrustSignals } from '@/backend/api/signals/trust';
import {
  throttleSearch,
  isHardCutoffActive,
  trackCost,
  getHardCutoffMessage,
  getCostSummary,
  getUsageStats,
} from '@/backend/api/ratelimit';
import {
  checkSafeMode,
  isSafeModeEnabled,
  getSafeModeStats,
  SAFE_MODE_MESSAGE,
} from '@/backend/api/config/safeMode';

export interface BookingSearchResult {
  results: SearchResultStay[];
  source: 'booking' | 'mock' | 'cache';
  rateLimited: boolean;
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

function mapParamsToBooking(params: SearchParams): BookingSearchParams {
  return {
    dest_id: params.destination,
    checkin: params.checkIn,
    checkout: params.checkOut,
    adults: params.guests,
    currency: 'INR',
    locale: 'en-gb',
  };
}

function mapStaysToResults(stays: Stay[], intent?: string): SearchResultStay[] {
  const ranked = rankStays(stays, intent);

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

export async function searchWithBooking(
  params: SearchParams,
  ip: string
): Promise<BookingSearchResult> {
  const usageStats = getUsageStats(ip);
  const costSummary = getCostSummary();
  const safeModeStats = getSafeModeStats();

  const buildStats = () => ({
    requestCount: usageStats.search.count,
    dailyRemaining: usageStats.daily.remaining,
    costToday: costSummary.today,
    costRemaining: costSummary.dailyRemaining,
    safeModeEnabled: isSafeModeEnabled(),
    safeModeLimits: {
      remainingRequests: safeModeStats.remainingRequests,
      remainingCostINR: safeModeStats.remainingCostINR,
    },
  });

  if (isHardCutoffActive()) {
    return {
      results: [],
      source: 'mock',
      rateLimited: false,
      costProtected: true,
      safeModeActive: false,
      message: getHardCutoffMessage(),
      stats: buildStats(),
    };
  }

  const throttle = throttleSearch({ ip, endpoint: 'search' });

  if (!throttle.allowed) {
    return {
      results: [],
      source: 'mock',
      rateLimited: true,
      costProtected: false,
      safeModeActive: false,
      message: throttle.reason,
      stats: buildStats(),
    };
  }

  trackCost('search', ip);

  const bookingParams = mapParamsToBooking(params);

  const searchResult = await fetchBookingSearchWithMeta(bookingParams);
  const stays = mapBookingSearchResultsToStays(searchResult.data.result);
  const mappedResults = mapStaysToResults(stays, params.intent);

  const updatedUsageStats = getUsageStats(ip);
  const updatedCostSummary = getCostSummary();
  const updatedSafeModeStats = getSafeModeStats();

  let source: 'booking' | 'mock' | 'cache' = 'mock';
  if (searchResult.source === 'api') {
    source = 'booking';
  } else if (searchResult.source === 'cache') {
    source = 'cache';
  }

  return {
    results: mappedResults,
    source,
    rateLimited: false,
    costProtected: false,
    safeModeActive: searchResult.safeModeBlocked,
    message: searchResult.message,
    stats: {
      requestCount: updatedUsageStats.search.count,
      dailyRemaining: updatedUsageStats.daily.remaining,
      costToday: updatedCostSummary.today,
      costRemaining: updatedCostSummary.dailyRemaining,
      safeModeEnabled: isSafeModeEnabled(),
      safeModeLimits: {
        remainingRequests: updatedSafeModeStats.remainingRequests,
        remainingCostINR: updatedSafeModeStats.remainingCostINR,
      },
    },
  };
}
