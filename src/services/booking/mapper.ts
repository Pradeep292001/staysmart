import { Stay } from '@/domain/stay';
import {
  BookingRawProperty,
  BookingPropertyDetailResponse,
} from './types';

function extractAmenities(facilitiesString: string): string[] {
  if (!facilitiesString) return [];
  return facilitiesString
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);
}

function extractHighlights(property: BookingRawProperty | BookingPropertyDetailResponse): string[] {
  const highlights: string[] = [];

  if (property.review_score >= 9.0) {
    highlights.push(`Exceptional ${property.review_score_word} rating from ${property.review_nr.toLocaleString()} guests`);
  } else if (property.review_score >= 8.0) {
    highlights.push(`${property.review_score_word} rating from ${property.review_nr.toLocaleString()} guests`);
  }

  if (property.class >= 5) {
    highlights.push('5-star luxury property');
  } else if (property.class === 4) {
    highlights.push('4-star quality accommodation');
  }

  if (property.distance_to_cc <= 1) {
    highlights.push('Prime central location');
  } else if (property.distance_to_cc <= 3) {
    highlights.push('Conveniently located near city center');
  }

  const amenities = extractAmenities(property.hotel_facilities);
  if (amenities.includes('Free WiFi')) {
    highlights.push('Complimentary high-speed WiFi');
  }
  if (amenities.includes('Pool')) {
    highlights.push('Swimming pool available');
  }
  if (amenities.includes('Spa')) {
    highlights.push('On-site spa and wellness facilities');
  }
  if (amenities.includes('Restaurant')) {
    highlights.push('In-house dining options');
  }

  return highlights.slice(0, 5);
}

function extractTradeoffs(property: BookingRawProperty | BookingPropertyDetailResponse): string[] {
  const tradeoffs: string[] = [];

  const priceBreakdown = 'price_breakdown' in property ? property.price_breakdown : null;
  if (priceBreakdown && priceBreakdown.all_inclusive_price > 20000) {
    tradeoffs.push('Premium pricing - best suited for luxury travelers');
  }

  if (property.distance_to_cc > 10) {
    tradeoffs.push('Located outside central area - transport may be needed');
  } else if (property.distance_to_cc > 5) {
    tradeoffs.push('Moderate distance from city center');
  }

  if (property.class <= 3) {
    tradeoffs.push('Basic amenities - ideal for budget-conscious travelers');
  }

  const amenities = extractAmenities(property.hotel_facilities);
  if (!amenities.includes('Pool')) {
    tradeoffs.push('No swimming pool on premises');
  }
  if (!amenities.includes('Gym')) {
    tradeoffs.push('No fitness center available');
  }
  if (!amenities.includes('Spa')) {
    tradeoffs.push('No spa facilities');
  }

  if ('is_free_cancellable' in property && !property.is_free_cancellable) {
    tradeoffs.push('Non-refundable booking policy');
  }

  return tradeoffs.slice(0, 4);
}

function mapCurrencyCode(code: string): string {
  const currencyMap: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'د.إ',
  };
  return currencyMap[code] || code;
}

export function mapBookingPropertyToStay(property: BookingRawProperty): Stay {
  const images = property.photos.length > 0
    ? property.photos.map((p) => p.url_original)
    : [property.main_photo_url];

  return {
    id: property.hotel_id.toString(),
    name: property.hotel_name_trans || property.hotel_name,
    images,
    pricePerNight: property.price_breakdown.all_inclusive_price,
    currency: mapCurrencyCode(property.currency_code),
    rating: property.review_score,
    reviewCount: property.review_nr,
    amenities: extractAmenities(property.hotel_facilities),
    distanceFromCenter: property.distance_to_cc,
    location: {
      city: property.city_trans || property.city,
      address: property.address,
    },
    description: `Discover ${property.hotel_name} in ${property.city}. This ${property.accommodation_type_name.toLowerCase()} offers quality accommodation with ${property.hotel_facilities.split(',').slice(0, 3).join(', ').toLowerCase()}.`,
    highlights: extractHighlights(property),
    tradeoffs: extractTradeoffs(property),
  };
}

export function mapBookingDetailToStay(detail: BookingPropertyDetailResponse, pricePerNight: number): Stay {
  const images = detail.photos.length > 0
    ? detail.photos.map((p) => p.url_original)
    : [detail.main_photo_url];

  const highlights = extractHighlights(detail);
  if (detail.top_ufi_benefits) {
    detail.top_ufi_benefits.forEach((benefit) => {
      if (!highlights.some((h) => h.toLowerCase().includes(benefit.translated_name.toLowerCase()))) {
        highlights.push(benefit.translated_name);
      }
    });
  }
  if (detail.location_highlights) {
    detail.location_highlights.forEach((loc) => {
      if (!highlights.some((h) => h.toLowerCase().includes(loc.text.toLowerCase()))) {
        highlights.push(loc.text);
      }
    });
  }

  const tradeoffs = extractTradeoffs(detail);

  return {
    id: detail.hotel_id.toString(),
    name: detail.hotel_name_trans || detail.hotel_name,
    images,
    pricePerNight,
    currency: mapCurrencyCode(detail.currency_code),
    rating: detail.review_score,
    reviewCount: detail.review_nr,
    amenities: extractAmenities(detail.hotel_facilities),
    distanceFromCenter: detail.distance_to_cc,
    location: {
      city: detail.city_trans || detail.city,
      address: detail.address,
    },
    description: detail.hotel_description,
    highlights: highlights.slice(0, 6),
    tradeoffs: tradeoffs.slice(0, 4),
  };
}

export function mapBookingSearchResultsToStays(properties: BookingRawProperty[]): Stay[] {
  return properties.map(mapBookingPropertyToStay);
}
