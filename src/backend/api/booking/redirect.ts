import { getStayByIdSync } from '@/backend/api/stays/route';

export interface RedirectParams {
  stayId: string;
  source?: string;
  campaign?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  currency?: string;
}

export interface TrackingParams {
  source: string;
  campaign: string;
  stayId: string;
  timestamp: number;
  sessionId: string;
}

export interface ClickEvent {
  eventId: string;
  eventType: 'BOOKING_REDIRECT';
  stayId: string;
  stayName: string;
  destination: string;
  tracking: TrackingParams;
  metadata: {
    checkIn?: string;
    checkOut?: string;
    guests?: number;
    currency: string;
    pricePerNight: number;
  };
  createdAt: string;
}

export interface RedirectResult {
  success: boolean;
  redirectUrl: string | null;
  clickEvent: ClickEvent | null;
  error?: string;
}

const BOOKING_BASE_URL = process.env.BOOKING_PARTNER_URL || 'https://www.booking.com/hotel';
const AFFILIATE_ID = process.env.BOOKING_AFFILIATE_ID || '';
const DEFAULT_SOURCE = 'staysmart';
const DEFAULT_CAMPAIGN = 'direct';

const clickEventLog: ClickEvent[] = [];

function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function generateEventId(): string {
  return `evt_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

function buildTrackingParams(
  stayId: string,
  source?: string,
  campaign?: string
): TrackingParams {
  return {
    source: source || DEFAULT_SOURCE,
    campaign: campaign || DEFAULT_CAMPAIGN,
    stayId,
    timestamp: Date.now(),
    sessionId: generateSessionId(),
  };
}

function buildBookingUrl(
  stayId: string,
  stayName: string,
  tracking: TrackingParams,
  options: {
    checkIn?: string;
    checkOut?: string;
    guests?: number;
    currency?: string;
  }
): string {
  const slug = stayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const baseUrl = `${BOOKING_BASE_URL}/${slug}`;

  const params = new URLSearchParams();

  params.set('aid', AFFILIATE_ID || 'staysmart');
  params.set('label', `${tracking.source}-${tracking.campaign}`);
  params.set('sid', tracking.sessionId);
  params.set('utm_source', tracking.source);
  params.set('utm_medium', 'referral');
  params.set('utm_campaign', tracking.campaign);
  params.set('utm_content', stayId);

  if (options.checkIn) {
    params.set('checkin', options.checkIn);
  }
  if (options.checkOut) {
    params.set('checkout', options.checkOut);
  }
  if (options.guests) {
    params.set('group_adults', options.guests.toString());
  }
  if (options.currency) {
    params.set('selected_currency', options.currency);
  }

  return `${baseUrl}?${params.toString()}`;
}

function logClickEvent(event: ClickEvent): void {
  clickEventLog.push(event);

  if (process.env.NODE_ENV === 'development') {
    console.log('[BookingRedirect] Click event logged:', {
      eventId: event.eventId,
      stayId: event.stayId,
      stayName: event.stayName,
      source: event.tracking.source,
      campaign: event.tracking.campaign,
    });
  }
}

export function generateBookingRedirect(params: RedirectParams): RedirectResult {
  const { stayId, source, campaign, checkIn, checkOut, guests, currency } = params;

  const stay = getStayByIdSync(stayId);

  if (!stay) {
    return {
      success: false,
      redirectUrl: null,
      clickEvent: null,
      error: `Stay not found: ${stayId}`,
    };
  }

  const tracking = buildTrackingParams(stayId, source, campaign);

  const redirectUrl = buildBookingUrl(stayId, stay.name, tracking, {
    checkIn,
    checkOut,
    guests,
    currency: currency || stay.currency,
  });

  const clickEvent: ClickEvent = {
    eventId: generateEventId(),
    eventType: 'BOOKING_REDIRECT',
    stayId,
    stayName: stay.name,
    destination: redirectUrl,
    tracking,
    metadata: {
      checkIn,
      checkOut,
      guests,
      currency: currency || stay.currency,
      pricePerNight: stay.pricePerNight,
    },
    createdAt: new Date().toISOString(),
  };

  logClickEvent(clickEvent);

  return {
    success: true,
    redirectUrl,
    clickEvent,
  };
}

export function getClickEventLog(): ClickEvent[] {
  return [...clickEventLog];
}

export function getClickEventsByStay(stayId: string): ClickEvent[] {
  return clickEventLog.filter((e) => e.stayId === stayId);
}

export function getClickEventStats(): {
  totalClicks: number;
  clicksBySource: Record<string, number>;
  clicksByCampaign: Record<string, number>;
  clicksByStay: Record<string, number>;
  recentClicks: ClickEvent[];
} {
  const clicksBySource: Record<string, number> = {};
  const clicksByCampaign: Record<string, number> = {};
  const clicksByStay: Record<string, number> = {};

  for (const event of clickEventLog) {
    const source = event.tracking.source;
    const campaign = event.tracking.campaign;
    const stayId = event.stayId;

    clicksBySource[source] = (clicksBySource[source] || 0) + 1;
    clicksByCampaign[campaign] = (clicksByCampaign[campaign] || 0) + 1;
    clicksByStay[stayId] = (clicksByStay[stayId] || 0) + 1;
  }

  return {
    totalClicks: clickEventLog.length,
    clicksBySource,
    clicksByCampaign,
    clicksByStay,
    recentClicks: clickEventLog.slice(-10).reverse(),
  };
}

export function clearClickEventLog(): void {
  clickEventLog.length = 0;
}
