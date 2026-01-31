import {
  BookingSearchResponse,
  BookingPropertyDetailResponse,
  BookingRawProperty,
} from './types';
import {
  withFallback,
  isCircuitOpen,
  recordFailure,
  recordSuccess,
  logError,
  classifyError,
} from '@/backend/api/resilience';
import {
  checkSafeMode,
  recordRealApiRequest,
  isSafeModeEnabled,
  SAFE_MODE_MESSAGE,
} from '@/backend/api/config/safeMode';

const API_CONFIG = {
  baseUrl: process.env.BOOKING_API_BASE_URL || 'https://booking-com15.p.rapidapi.com/api/v1',
  timeout: parseInt(process.env.BOOKING_API_TIMEOUT || '10000', 10),
  retryAttempts: parseInt(process.env.BOOKING_API_RETRY_ATTEMPTS || '2', 10),
};

function getApiHeaders(): HeadersInit {
  const apiKey = process.env.BOOKING_API_KEY;
  const apiHost = process.env.BOOKING_API_HOST || 'booking-com15.p.rapidapi.com';

  if (!apiKey) {
    return {};
  }

  return {
    'X-RapidAPI-Key': apiKey,
    'X-RapidAPI-Host': apiHost,
    'Content-Type': 'application/json',
  };
}

function isApiConfigured(): boolean {
  return !!process.env.BOOKING_API_KEY;
}

class BookingApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public endpoint?: string
  ) {
    super(message);
    this.name = 'BookingApiError';
  }
}

async function fetchWithTimeout<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        ...getApiHeaders(),
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new BookingApiError(
        `API request failed: ${response.statusText}`,
        response.status,
        url
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new BookingApiError(`Request timeout after ${API_CONFIG.timeout}ms`, undefined, url);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchWithRetry<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= API_CONFIG.retryAttempts; attempt++) {
    try {
      return await fetchWithTimeout<T>(url, options);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (error instanceof BookingApiError && error.statusCode) {
        if (error.statusCode >= 400 && error.statusCode < 500) {
          throw error;
        }
      }

      if (attempt < API_CONFIG.retryAttempts) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

const mockPhotos = [
  {
    url_original: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
    url_max300: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=300',
    url_square60: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=60',
    photo_id: 1,
    new_order: 0,
  },
  {
    url_original: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800',
    url_max300: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=300',
    url_square60: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=60',
    photo_id: 2,
    new_order: 1,
  },
  {
    url_original: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800',
    url_max300: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=300',
    url_square60: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=60',
    photo_id: 3,
    new_order: 2,
  },
  {
    url_original: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800',
    url_max300: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=300',
    url_square60: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=60',
    photo_id: 4,
    new_order: 3,
  },
];

const mockRawProperties: BookingRawProperty[] = [
  {
    hotel_id: 1001,
    hotel_name: 'Taj Lands End',
    hotel_name_trans: 'Taj Lands End',
    address: 'Bandstand, Bandra West',
    city: 'Mumbai',
    city_trans: 'Mumbai',
    country_trans: 'India',
    zip: '400050',
    latitude: 19.0458,
    longitude: 72.8203,
    url: '/hotel/taj-lands-end',
    main_photo_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200',
    photos: mockPhotos,
    review_score: 9.2,
    review_score_word: 'Superb',
    review_nr: 2847,
    price_breakdown: {
      all_inclusive_price: 12500,
      gross_price: 10593,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '1907',
    },
    composite_price_breakdown: {
      gross_amount: { value: 12500, currency: 'INR' },
      gross_amount_per_night: { value: 12500, currency: 'INR' },
      net_amount: { value: 10593, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 1907, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 12.5,
    distance_to_cc_formatted: '12.5 km from centre',
    class: 5,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 0,
    is_mobile_deal: 0,
    hotel_facilities: 'Free WiFi,Pool,Spa,Restaurant,Gym,Room Service,Airport Shuttle,Bar,Business Center,Parking',
    hotel_facility_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    ribbon_text: '',
    checkin: { from: '14:00', until: '23:00' },
    checkout: { from: '06:00', until: '12:00' },
    min_total_price: 12500,
    urgency_message: '',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Hotel',
    selected_review_topic: null,
  },
  {
    hotel_id: 1002,
    hotel_name: 'Rambagh Palace',
    hotel_name_trans: 'Rambagh Palace',
    address: 'Bhawani Singh Road',
    city: 'Jaipur',
    city_trans: 'Jaipur',
    country_trans: 'India',
    zip: '302005',
    latitude: 26.8984,
    longitude: 75.8074,
    url: '/hotel/rambagh-palace',
    main_photo_url: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=1200',
    photos: mockPhotos,
    review_score: 9.5,
    review_score_word: 'Exceptional',
    review_nr: 1923,
    price_breakdown: {
      all_inclusive_price: 28000,
      gross_price: 23728,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '4272',
    },
    composite_price_breakdown: {
      gross_amount: { value: 28000, currency: 'INR' },
      gross_amount_per_night: { value: 28000, currency: 'INR' },
      net_amount: { value: 23728, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 4272, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 5.2,
    distance_to_cc_formatted: '5.2 km from centre',
    class: 5,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 0,
    is_mobile_deal: 0,
    hotel_facilities: 'Free WiFi,Pool,Spa,Restaurant,Gym,Room Service,Airport Shuttle,Bar,Garden,Heritage',
    hotel_facility_ids: [1, 2, 3, 4, 5, 6, 7, 8, 11, 12],
    ribbon_text: '',
    checkin: { from: '14:00', until: '23:00' },
    checkout: { from: '06:00', until: '12:00' },
    min_total_price: 28000,
    urgency_message: '',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Hotel',
    selected_review_topic: null,
  },
  {
    hotel_id: 1003,
    hotel_name: 'W Goa',
    hotel_name_trans: 'W Goa',
    address: 'Vagator Beach',
    city: 'Goa',
    city_trans: 'Goa',
    country_trans: 'India',
    zip: '403509',
    latitude: 15.6015,
    longitude: 73.7457,
    url: '/hotel/w-goa',
    main_photo_url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1200',
    photos: mockPhotos,
    review_score: 8.9,
    review_score_word: 'Excellent',
    review_nr: 3156,
    price_breakdown: {
      all_inclusive_price: 18500,
      gross_price: 15678,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '2822',
    },
    composite_price_breakdown: {
      gross_amount: { value: 18500, currency: 'INR' },
      gross_amount_per_night: { value: 18500, currency: 'INR' },
      net_amount: { value: 15678, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 2822, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 0.8,
    distance_to_cc_formatted: '0.8 km from centre',
    class: 5,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 1,
    is_mobile_deal: 0,
    hotel_facilities: 'Free WiFi,Pool,Spa,Restaurant,Gym,Room Service,Beach Access,Bar,Nightclub,Water Sports',
    hotel_facility_ids: [1, 2, 3, 4, 5, 6, 13, 8, 14, 15],
    ribbon_text: 'Genius',
    checkin: { from: '15:00', until: '23:00' },
    checkout: { from: '06:00', until: '11:00' },
    min_total_price: 18500,
    urgency_message: 'Only 2 rooms left',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Resort',
    selected_review_topic: null,
  },
  {
    hotel_id: 1004,
    hotel_name: 'The Himalayan',
    hotel_name_trans: 'The Himalayan',
    address: 'Log Huts Area, Manali',
    city: 'Manali',
    city_trans: 'Manali',
    country_trans: 'India',
    zip: '175131',
    latitude: 32.2432,
    longitude: 77.1892,
    url: '/hotel/the-himalayan',
    main_photo_url: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1200',
    photos: mockPhotos,
    review_score: 8.7,
    review_score_word: 'Excellent',
    review_nr: 1456,
    price_breakdown: {
      all_inclusive_price: 8500,
      gross_price: 7203,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '1297',
    },
    composite_price_breakdown: {
      gross_amount: { value: 8500, currency: 'INR' },
      gross_amount_per_night: { value: 8500, currency: 'INR' },
      net_amount: { value: 7203, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 1297, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 2.1,
    distance_to_cc_formatted: '2.1 km from centre',
    class: 4,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 0,
    is_mobile_deal: 1,
    hotel_facilities: 'Free WiFi,Spa,Restaurant,Room Service,Mountain View,Fireplace,Parking,Trekking Tours',
    hotel_facility_ids: [1, 3, 4, 6, 16, 17, 10, 18],
    ribbon_text: 'Mobile Deal',
    checkin: { from: '13:00', until: '22:00' },
    checkout: { from: '07:00', until: '11:00' },
    min_total_price: 8500,
    urgency_message: '',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Hotel',
    selected_review_topic: null,
  },
  {
    hotel_id: 1005,
    hotel_name: 'The Imperial',
    hotel_name_trans: 'The Imperial',
    address: 'Janpath, Connaught Place',
    city: 'Delhi',
    city_trans: 'New Delhi',
    country_trans: 'India',
    zip: '110001',
    latitude: 28.6267,
    longitude: 77.2174,
    url: '/hotel/the-imperial',
    main_photo_url: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=1200',
    photos: mockPhotos,
    review_score: 9.3,
    review_score_word: 'Superb',
    review_nr: 4231,
    price_breakdown: {
      all_inclusive_price: 22000,
      gross_price: 18644,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '3356',
    },
    composite_price_breakdown: {
      gross_amount: { value: 22000, currency: 'INR' },
      gross_amount_per_night: { value: 22000, currency: 'INR' },
      net_amount: { value: 18644, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 3356, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 0.5,
    distance_to_cc_formatted: '0.5 km from centre',
    class: 5,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 0,
    is_mobile_deal: 0,
    hotel_facilities: 'Free WiFi,Pool,Spa,Restaurant,Gym,Room Service,Airport Shuttle,Bar,Business Center,Heritage',
    hotel_facility_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 12],
    ribbon_text: '',
    checkin: { from: '14:00', until: '23:59' },
    checkout: { from: '00:00', until: '12:00' },
    min_total_price: 22000,
    urgency_message: '',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Hotel',
    selected_review_topic: null,
  },
  {
    hotel_id: 1006,
    hotel_name: 'Taj Lake Palace',
    hotel_name_trans: 'Taj Lake Palace',
    address: 'Pichola Lake',
    city: 'Udaipur',
    city_trans: 'Udaipur',
    country_trans: 'India',
    zip: '313001',
    latitude: 24.5754,
    longitude: 73.6803,
    url: '/hotel/taj-lake-palace',
    main_photo_url: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1200',
    photos: mockPhotos,
    review_score: 9.6,
    review_score_word: 'Exceptional',
    review_nr: 1876,
    price_breakdown: {
      all_inclusive_price: 45000,
      gross_price: 38135,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '6865',
    },
    composite_price_breakdown: {
      gross_amount: { value: 45000, currency: 'INR' },
      gross_amount_per_night: { value: 45000, currency: 'INR' },
      net_amount: { value: 38135, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 6865, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 1.2,
    distance_to_cc_formatted: '1.2 km from centre',
    class: 5,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 0,
    is_mobile_deal: 0,
    hotel_facilities: 'Free WiFi,Pool,Spa,Restaurant,Gym,Room Service,Boat Transfer,Bar,Heritage,Lake View',
    hotel_facility_ids: [1, 2, 3, 4, 5, 6, 19, 8, 12, 20],
    ribbon_text: '',
    checkin: { from: '14:00', until: '23:00' },
    checkout: { from: '06:00', until: '12:00' },
    min_total_price: 45000,
    urgency_message: 'Only 1 room left',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Hotel',
    selected_review_topic: null,
  },
  {
    hotel_id: 1007,
    hotel_name: 'ITC Gardenia',
    hotel_name_trans: 'ITC Gardenia',
    address: 'Residency Road',
    city: 'Bangalore',
    city_trans: 'Bengaluru',
    country_trans: 'India',
    zip: '560025',
    latitude: 12.9716,
    longitude: 77.5946,
    url: '/hotel/itc-gardenia',
    main_photo_url: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1200',
    photos: mockPhotos,
    review_score: 9.0,
    review_score_word: 'Superb',
    review_nr: 3567,
    price_breakdown: {
      all_inclusive_price: 14000,
      gross_price: 11864,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '2136',
    },
    composite_price_breakdown: {
      gross_amount: { value: 14000, currency: 'INR' },
      gross_amount_per_night: { value: 14000, currency: 'INR' },
      net_amount: { value: 11864, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 2136, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 3.5,
    distance_to_cc_formatted: '3.5 km from centre',
    class: 5,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 0,
    is_mobile_deal: 0,
    hotel_facilities: 'Free WiFi,Pool,Spa,Restaurant,Gym,Room Service,Airport Shuttle,Bar,Business Center,LEED Certified',
    hotel_facility_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 21],
    ribbon_text: '',
    checkin: { from: '14:00', until: '23:59' },
    checkout: { from: '00:00', until: '12:00' },
    min_total_price: 14000,
    urgency_message: '',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Hotel',
    selected_review_topic: null,
  },
  {
    hotel_id: 1008,
    hotel_name: 'Kumarakom Lake Resort',
    hotel_name_trans: 'Kumarakom Lake Resort',
    address: 'Kumarakom North',
    city: 'Kerala',
    city_trans: 'Kumarakom',
    country_trans: 'India',
    zip: '686563',
    latitude: 9.6175,
    longitude: 76.4301,
    url: '/hotel/kumarakom-lake-resort',
    main_photo_url: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=1200',
    photos: mockPhotos,
    review_score: 9.1,
    review_score_word: 'Superb',
    review_nr: 2134,
    price_breakdown: {
      all_inclusive_price: 16000,
      gross_price: 13559,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '2441',
    },
    composite_price_breakdown: {
      gross_amount: { value: 16000, currency: 'INR' },
      gross_amount_per_night: { value: 16000, currency: 'INR' },
      net_amount: { value: 13559, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 2441, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 1.8,
    distance_to_cc_formatted: '1.8 km from centre',
    class: 5,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 0,
    is_mobile_deal: 0,
    hotel_facilities: 'Free WiFi,Pool,Spa,Restaurant,Ayurveda,Room Service,Houseboat Tours,Lake View,Yoga,Backwater Access',
    hotel_facility_ids: [1, 2, 3, 4, 22, 6, 23, 20, 24, 25],
    ribbon_text: '',
    checkin: { from: '14:00', until: '22:00' },
    checkout: { from: '07:00', until: '11:00' },
    min_total_price: 16000,
    urgency_message: '',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Resort',
    selected_review_topic: null,
  },
  {
    hotel_id: 1009,
    hotel_name: 'Hotel Mumbai Central',
    hotel_name_trans: 'Hotel Mumbai Central',
    address: 'Dadar West',
    city: 'Mumbai',
    city_trans: 'Mumbai',
    country_trans: 'India',
    zip: '400028',
    latitude: 19.0186,
    longitude: 72.8426,
    url: '/hotel/hotel-mumbai-central',
    main_photo_url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200',
    photos: mockPhotos,
    review_score: 7.8,
    review_score_word: 'Good',
    review_nr: 892,
    price_breakdown: {
      all_inclusive_price: 3500,
      gross_price: 2966,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '534',
    },
    composite_price_breakdown: {
      gross_amount: { value: 3500, currency: 'INR' },
      gross_amount_per_night: { value: 3500, currency: 'INR' },
      net_amount: { value: 2966, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 534, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 8.2,
    distance_to_cc_formatted: '8.2 km from centre',
    class: 3,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 1,
    is_mobile_deal: 0,
    hotel_facilities: 'Free WiFi,Restaurant,Room Service,Parking,AC,TV',
    hotel_facility_ids: [1, 4, 6, 10, 26, 27],
    ribbon_text: 'Genius',
    checkin: { from: '12:00', until: '23:00' },
    checkout: { from: '06:00', until: '11:00' },
    min_total_price: 3500,
    urgency_message: '',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Hotel',
    selected_review_topic: null,
  },
  {
    hotel_id: 1010,
    hotel_name: 'Zostel Jaipur',
    hotel_name_trans: 'Zostel Jaipur',
    address: 'Near Hawa Mahal',
    city: 'Jaipur',
    city_trans: 'Jaipur',
    country_trans: 'India',
    zip: '302002',
    latitude: 26.9239,
    longitude: 75.8267,
    url: '/hotel/zostel-jaipur',
    main_photo_url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800',
    max_photo_url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1200',
    photos: mockPhotos,
    review_score: 8.4,
    review_score_word: 'Very Good',
    review_nr: 1567,
    price_breakdown: {
      all_inclusive_price: 1200,
      gross_price: 1017,
      currency: 'INR',
      has_incalculable_charges: 0,
      has_fine_print_charges: 0,
      sum_excluded_raw: '183',
    },
    composite_price_breakdown: {
      gross_amount: { value: 1200, currency: 'INR' },
      gross_amount_per_night: { value: 1200, currency: 'INR' },
      net_amount: { value: 1017, currency: 'INR' },
      included_taxes_and_charges_amount: { value: 183, currency: 'INR' },
      excluded_amount: { value: 0, currency: 'INR' },
      items: [],
      benefits: [],
    },
    currency_code: 'INR',
    distance_to_cc: 0.3,
    distance_to_cc_formatted: '0.3 km from centre',
    class: 2,
    class_is_estimated: 0,
    is_free_cancellable: 1,
    is_genius_deal: 0,
    is_mobile_deal: 1,
    hotel_facilities: 'Free WiFi,Common Area,Cafe,Lockers,Tours,Events',
    hotel_facility_ids: [1, 28, 29, 30, 31, 32],
    ribbon_text: 'Mobile Deal',
    checkin: { from: '14:00', until: '22:00' },
    checkout: { from: '08:00', until: '11:00' },
    min_total_price: 1200,
    urgency_message: 'Very popular',
    soldout: 0,
    cant_book: 0,
    accommodation_type_name: 'Hostel',
    selected_review_topic: null,
  },
];

const mockPropertyDetails: Record<number, BookingPropertyDetailResponse> = {
  1001: {
    hotel_id: 1001,
    hotel_name: 'Taj Lands End',
    hotel_name_trans: 'Taj Lands End',
    hotel_description: 'Experience luxury at its finest with breathtaking views of the Arabian Sea. Taj Lands End offers world-class amenities, exceptional dining, and the legendary Taj hospitality in the heart of Bandra.',
    hotel_important_information: 'Check-in requires a valid ID. Credit card required at check-in for incidentals.',
    address: 'Bandstand, Bandra West',
    city: 'Mumbai',
    city_trans: 'Mumbai',
    country_trans: 'India',
    zip: '400050',
    latitude: 19.0458,
    longitude: 72.8203,
    main_photo_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
    photos: mockPhotos,
    review_score: 9.2,
    review_score_word: 'Superb',
    review_nr: 2847,
    currency_code: 'INR',
    distance_to_cc: 12.5,
    class: 5,
    hotel_facilities: 'Free WiFi,Pool,Spa,Restaurant,Gym,Room Service,Airport Shuttle,Bar,Business Center,Parking',
    hotel_facility_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    checkin: { from: '14:00', until: '23:00' },
    checkout: { from: '06:00', until: '12:00' },
    rooms: [],
    top_ufi_benefits: [
      { icon: 'wifi', translated_name: 'Free WiFi' },
      { icon: 'pool', translated_name: 'Outdoor pool' },
      { icon: 'spa', translated_name: 'Full-service spa' },
    ],
    location_highlights: [
      { text: 'Excellent location in trendy Bandra neighborhood', icon: 'location' },
      { text: 'Walking distance to Bandstand Promenade', icon: 'walk' },
      { text: 'Easy access to Bandra-Kurla Complex', icon: 'business' },
    ],
    sustainability: null,
  },
};

function getMockSearchResponse(params: BookingSearchParams): BookingSearchResponse {
  let results = [...mockRawProperties];

  if (params.dest_id) {
    const destLower = params.dest_id.toLowerCase();
    results = results.filter(
      (p) =>
        p.city.toLowerCase().includes(destLower) ||
        p.city_trans.toLowerCase().includes(destLower)
    );
  }

  return {
    result: results,
    count: results.length,
    room_distribution: [],
    unfiltered_count: mockRawProperties.length,
    unfiltered_primary_count: mockRawProperties.length,
    extended_count: 0,
    search_id: `mock_search_${Date.now()}`,
    primary_count: results.length,
    total_count_with_filters: results.length,
    sort: [
      { id: 'popularity', name: 'Popularity' },
      { id: 'price', name: 'Price (lowest first)' },
      { id: 'review_score', name: 'Top reviewed' },
      { id: 'distance', name: 'Distance from center' },
    ],
    b_max_los_data: null,
  };
}

function getMockPropertyDetail(hotelId: number): BookingPropertyDetailResponse | null {
  if (mockPropertyDetails[hotelId]) {
    return mockPropertyDetails[hotelId];
  }

  const property = mockRawProperties.find((p) => p.hotel_id === hotelId);
  if (!property) {
    return null;
  }

  return {
    hotel_id: property.hotel_id,
    hotel_name: property.hotel_name,
    hotel_name_trans: property.hotel_name_trans,
    hotel_description: `Discover ${property.hotel_name} in the heart of ${property.city}. This ${property.accommodation_type_name.toLowerCase()} offers exceptional comfort and service for travelers seeking quality accommodation.`,
    hotel_important_information: 'Valid ID required at check-in. Credit card may be required for incidentals.',
    address: property.address,
    city: property.city,
    city_trans: property.city_trans,
    country_trans: property.country_trans,
    zip: property.zip,
    latitude: property.latitude,
    longitude: property.longitude,
    main_photo_url: property.main_photo_url,
    photos: property.photos,
    review_score: property.review_score,
    review_score_word: property.review_score_word,
    review_nr: property.review_nr,
    currency_code: property.currency_code,
    distance_to_cc: property.distance_to_cc,
    class: property.class,
    hotel_facilities: property.hotel_facilities,
    hotel_facility_ids: property.hotel_facility_ids,
    checkin: property.checkin,
    checkout: property.checkout,
    rooms: [],
    top_ufi_benefits: property.hotel_facilities.split(',').slice(0, 3).map((f) => ({
      icon: f.toLowerCase().replace(/\s/g, '_'),
      translated_name: f.trim(),
    })),
    location_highlights: [
      { text: `${property.distance_to_cc} km from city center`, icon: 'location' },
    ],
    sustainability: null,
  };
}

export interface BookingSearchParams {
  dest_id?: string;
  dest_type?: string;
  checkin?: string;
  checkout?: string;
  adults?: number;
  room_qty?: number;
  currency?: string;
  locale?: string;
}

const PROVIDER_NAME = 'booking-api';
const SEARCH_CACHE_TTL = 10 * 60 * 1000;
const DETAIL_CACHE_TTL = 30 * 60 * 1000;

function buildSearchCacheKey(params: BookingSearchParams): string {
  return `booking:search:${params.dest_id || 'all'}:${params.checkin || 'any'}:${params.checkout || 'any'}:${params.adults || 1}`;
}

function buildDetailCacheKey(hotelId: number): string {
  return `booking:detail:${hotelId}`;
}

export interface BookingSearchMeta {
  data: BookingSearchResponse;
  source: 'api' | 'mock' | 'cache';
  safeModeBlocked: boolean;
  message: string | null;
}

export async function fetchBookingSearch(params: BookingSearchParams): Promise<BookingSearchResponse> {
  const result = await fetchBookingSearchWithMeta(params);
  return result.data;
}

export async function fetchBookingSearchWithMeta(params: BookingSearchParams): Promise<BookingSearchMeta> {
  const cacheKey = buildSearchCacheKey(params);
  const mockFallback = getMockSearchResponse(params);

  const safeModeCheck = checkSafeMode({ isRealApi: isApiConfigured() });
  if (safeModeCheck.useMock) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return {
      data: mockFallback,
      source: 'mock',
      safeModeBlocked: true,
      message: safeModeCheck.reason,
    };
  }

  if (!isApiConfigured()) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return {
      data: mockFallback,
      source: 'mock',
      safeModeBlocked: false,
      message: 'API key not configured. Showing mock data.',
    };
  }

  if (isCircuitOpen(PROVIDER_NAME)) {
    logError(
      classifyError(new Error('Circuit breaker open'), PROVIDER_NAME),
      { operation: 'search', params }
    );
    return {
      data: mockFallback,
      source: 'mock',
      safeModeBlocked: false,
      message: 'Service temporarily unavailable. Showing mock data.',
    };
  }

  const queryParams = new URLSearchParams();
  if (params.dest_id) queryParams.set('dest_id', params.dest_id);
  if (params.dest_type) queryParams.set('dest_type', params.dest_type);
  if (params.checkin) queryParams.set('checkin', params.checkin);
  if (params.checkout) queryParams.set('checkout', params.checkout);
  if (params.adults) queryParams.set('adults', String(params.adults));
  if (params.room_qty) queryParams.set('room_qty', String(params.room_qty));
  if (params.currency) queryParams.set('currency', params.currency);
  if (params.locale) queryParams.set('locale', params.locale);

  const url = `${API_CONFIG.baseUrl}/hotels/searchHotels?${queryParams.toString()}`;

  const result = await withFallback(
    async () => {
      recordRealApiRequest(0.01);
      const response = await fetchWithRetry<BookingSearchResponse>(url);
      recordSuccess(PROVIDER_NAME);
      return response;
    },
    {
      cacheKey,
      cacheTTL: SEARCH_CACHE_TTL,
      fallbackData: mockFallback,
      provider: PROVIDER_NAME,
      context: { operation: 'search', params },
    }
  );

  if (result.error) {
    recordFailure(PROVIDER_NAME);
    return {
      data: result.data,
      source: result.source === 'stale' ? 'cache' : 'mock',
      safeModeBlocked: false,
      message: 'API request failed. Showing cached/mock data.',
    };
  }

  return {
    data: result.data,
    source: result.source === 'fresh' ? 'api' : result.source === 'stale' ? 'cache' : 'mock',
    safeModeBlocked: false,
    message: null,
  };
}

export interface BookingDetailMeta {
  data: BookingPropertyDetailResponse | null;
  source: 'api' | 'mock' | 'cache';
  safeModeBlocked: boolean;
  message: string | null;
}

export async function fetchBookingPropertyDetail(hotelId: number): Promise<BookingPropertyDetailResponse | null> {
  const result = await fetchBookingPropertyDetailWithMeta(hotelId);
  return result.data;
}

export async function fetchBookingPropertyDetailWithMeta(hotelId: number): Promise<BookingDetailMeta> {
  const cacheKey = buildDetailCacheKey(hotelId);
  const mockFallback = getMockPropertyDetail(hotelId);

  const safeModeCheck = checkSafeMode({ isRealApi: isApiConfigured() });
  if (safeModeCheck.useMock) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return {
      data: mockFallback,
      source: 'mock',
      safeModeBlocked: true,
      message: safeModeCheck.reason,
    };
  }

  if (!isApiConfigured()) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return {
      data: mockFallback,
      source: 'mock',
      safeModeBlocked: false,
      message: 'API key not configured. Showing mock data.',
    };
  }

  if (isCircuitOpen(PROVIDER_NAME)) {
    logError(
      classifyError(new Error('Circuit breaker open'), PROVIDER_NAME),
      { operation: 'detail', hotelId }
    );
    return {
      data: mockFallback,
      source: 'mock',
      safeModeBlocked: false,
      message: 'Service temporarily unavailable. Showing mock data.',
    };
  }

  const url = `${API_CONFIG.baseUrl}/hotels/getHotelDetails?hotel_id=${hotelId}`;

  const result = await withFallback(
    async () => {
      recordRealApiRequest(0.005);
      const response = await fetchWithRetry<BookingPropertyDetailResponse>(url);
      recordSuccess(PROVIDER_NAME);
      return response;
    },
    {
      cacheKey,
      cacheTTL: DETAIL_CACHE_TTL,
      fallbackData: mockFallback,
      provider: PROVIDER_NAME,
      context: { operation: 'detail', hotelId },
    }
  );

  if (result.error) {
    recordFailure(PROVIDER_NAME);
    return {
      data: result.data,
      source: result.source === 'stale' ? 'cache' : 'mock',
      safeModeBlocked: false,
      message: 'API request failed. Showing cached/mock data.',
    };
  }

  return {
    data: result.data,
    source: result.source === 'fresh' ? 'api' : result.source === 'stale' ? 'cache' : 'mock',
    safeModeBlocked: false,
    message: null,
  };
}

export { BookingApiError, isApiConfigured, isSafeModeEnabled };
