export interface BookingRawProperty {
  hotel_id: number;
  hotel_name: string;
  hotel_name_trans: string;
  address: string;
  city: string;
  city_trans: string;
  country_trans: string;
  zip: string;
  latitude: number;
  longitude: number;
  url: string;
  main_photo_url: string;
  max_photo_url: string;
  photos: BookingRawPhoto[];
  review_score: number;
  review_score_word: string;
  review_nr: number;
  price_breakdown: BookingRawPriceBreakdown;
  composite_price_breakdown: BookingRawCompositePriceBreakdown;
  currency_code: string;
  distance_to_cc: number;
  distance_to_cc_formatted: string;
  class: number;
  class_is_estimated: number;
  is_free_cancellable: number;
  is_genius_deal: number;
  is_mobile_deal: number;
  hotel_facilities: string;
  hotel_facility_ids: number[];
  ribbon_text: string;
  checkin: BookingRawCheckin;
  checkout: BookingRawCheckout;
  min_total_price: number;
  urgency_message: string;
  soldout: number;
  cant_book: number;
  accommodation_type_name: string;
  selected_review_topic: BookingRawReviewTopic | null;
}

export interface BookingRawPhoto {
  url_original: string;
  url_max300: string;
  url_square60: string;
  photo_id: number;
  new_order: number;
}

export interface BookingRawPriceBreakdown {
  all_inclusive_price: number;
  gross_price: number;
  currency: string;
  has_incalculable_charges: number;
  has_fine_print_charges: number;
  sum_excluded_raw: string;
}

export interface BookingRawCompositePriceBreakdown {
  gross_amount: BookingRawAmount;
  gross_amount_per_night: BookingRawAmount;
  net_amount: BookingRawAmount;
  included_taxes_and_charges_amount: BookingRawAmount;
  excluded_amount: BookingRawAmount;
  items: BookingRawPriceItem[];
  benefits: BookingRawBenefit[];
}

export interface BookingRawAmount {
  value: number;
  currency: string;
}

export interface BookingRawPriceItem {
  kind: string;
  name: string;
  item_amount: BookingRawAmount;
  base: BookingRawAmount;
  details: string;
  inclusion_type: string;
}

export interface BookingRawBenefit {
  badge_variant: string;
  name: string;
  icon: string | null;
  identifier: string;
  details: string;
}

export interface BookingRawCheckin {
  from: string;
  until: string;
}

export interface BookingRawCheckout {
  from: string;
  until: string;
}

export interface BookingRawReviewTopic {
  topic_id: number;
  topic_name: string;
  average_score: number;
  count: number;
}

export interface BookingSearchResponse {
  result: BookingRawProperty[];
  count: number;
  room_distribution: unknown[];
  unfiltered_count: number;
  unfiltered_primary_count: number;
  extended_count: number;
  search_id: string;
  primary_count: number;
  total_count_with_filters: number;
  sort: BookingRawSort[];
  b_max_los_data: unknown;
}

export interface BookingRawSort {
  id: string;
  name: string;
}

export interface BookingPropertyDetailResponse {
  hotel_id: number;
  hotel_name: string;
  hotel_name_trans: string;
  hotel_description: string;
  hotel_important_information: string;
  address: string;
  city: string;
  city_trans: string;
  country_trans: string;
  zip: string;
  latitude: number;
  longitude: number;
  main_photo_url: string;
  photos: BookingRawPhoto[];
  review_score: number;
  review_score_word: string;
  review_nr: number;
  currency_code: string;
  distance_to_cc: number;
  class: number;
  hotel_facilities: string;
  hotel_facility_ids: number[];
  checkin: BookingRawCheckin;
  checkout: BookingRawCheckout;
  rooms: BookingRawRoom[];
  top_ufi_benefits: BookingRawTopBenefit[];
  location_highlights: BookingRawLocationHighlight[];
  sustainability: BookingRawSustainability | null;
}

export interface BookingRawRoom {
  room_id: number;
  room_name: string;
  room_name_trans: string;
  room_photos: BookingRawPhoto[];
  max_occupancy: number;
  bed_configurations: BookingRawBedConfig[];
  room_facilities: string;
  min_price: BookingRawAmount;
}

export interface BookingRawBedConfig {
  bed_types: BookingRawBedType[];
}

export interface BookingRawBedType {
  bed_type: string;
  count: number;
  name: string;
  name_with_count: string;
}

export interface BookingRawTopBenefit {
  icon: string;
  translated_name: string;
}

export interface BookingRawLocationHighlight {
  text: string;
  icon: string;
}

export interface BookingRawSustainability {
  level: number;
  is_sustainable: boolean;
  sustainability_page: {
    steps: BookingRawSustainabilityStep[];
  };
}

export interface BookingRawSustainabilityStep {
  title: string;
  text: string;
}
