import { mockStays } from '@/services/data/mockStays';
import { Stay } from '@/domain/stay';
import { getTrustSignals, PriceConfidence, DemandSignal } from '@/backend/api/signals/trust';
import { cacheGet } from '@/backend/api/cache';
import { safeExecuteSync } from '@/backend/api/resilience';
import {
  throttleStayDetail,
  isHardCutoffActive,
  trackCost,
  getHardCutoffMessage,
} from '@/backend/api/ratelimit';

export interface StayDetail {
  id: string;
  name: string;
  images: string[];
  pricePerNight: number;
  currency: string;
  rating: number;
  reviewCount: number;
  amenities: string[];
  distanceFromCenter: number;
  city: string;
  address: string;
  description: string;
  highlights: string[];
  tradeoffs: string[];
  priceConfidence: PriceConfidence;
  demandSignal: DemandSignal;
}

function normalizeStay(stay: Stay): StayDetail {
  const trustSignals = getTrustSignals(stay.id, stay.pricePerNight, stay.location.city);
  return {
    id: stay.id,
    name: stay.name,
    images: stay.images,
    pricePerNight: stay.pricePerNight,
    currency: stay.currency,
    rating: stay.rating,
    reviewCount: stay.reviewCount,
    amenities: stay.amenities,
    distanceFromCenter: stay.distanceFromCenter,
    city: stay.location.city,
    address: stay.location.address,
    description: stay.description,
    highlights: stay.highlights,
    tradeoffs: stay.tradeoffs,
    priceConfidence: trustSignals.priceConfidence,
    demandSignal: trustSignals.demandSignal,
  };
}

function fetchStayByIdInternal(id: string): StayDetail | null {
  const stay = mockStays.find((s) => s.id === id);
  if (!stay) return null;
  return normalizeStay(stay);
}

function fetchStayById(id: string): StayDetail | null {
  const { data } = safeExecuteSync(
    () => fetchStayByIdInternal(id),
    {
      fallback: null,
      provider: 'stays-service',
      context: { stayId: id },
    }
  );
  return data;
}

export interface StayDetailResponse {
  data: StayDetail | null;
  limited: boolean;
  message: string | null;
  headers: Record<string, string>;
}

export async function getStayById(id: string): Promise<StayDetail | null> {
  return cacheGet('stay', { stayId: id }, () => fetchStayById(id));
}

export function getStayByIdSync(id: string): StayDetail | null {
  return fetchStayById(id);
}

export function getStayByIdWithRateLimit(
  id: string,
  ip: string
): StayDetailResponse {
  if (isHardCutoffActive()) {
    return {
      data: null,
      limited: true,
      message: getHardCutoffMessage(),
      headers: {},
    };
  }

  const throttle = throttleStayDetail({ ip, endpoint: 'detail' });

  if (!throttle.allowed) {
    return {
      data: null,
      limited: true,
      message: throttle.reason,
      headers: throttle.headers,
    };
  }

  trackCost('detail', ip);

  const data = fetchStayById(id);

  return {
    data,
    limited: false,
    message: null,
    headers: throttle.headers,
  };
}

export async function getStayByIdWithRateLimitAsync(
  id: string,
  ip: string
): Promise<StayDetailResponse> {
  if (isHardCutoffActive()) {
    return {
      data: null,
      limited: true,
      message: getHardCutoffMessage(),
      headers: {},
    };
  }

  const throttle = throttleStayDetail({ ip, endpoint: 'detail' });

  if (!throttle.allowed) {
    return {
      data: null,
      limited: true,
      message: throttle.reason,
      headers: throttle.headers,
    };
  }

  trackCost('detail', ip);

  const data = await getStayById(id);

  return {
    data,
    limited: false,
    message: null,
    headers: throttle.headers,
  };
}
