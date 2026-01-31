export type PriceConfidence = 'Good deal' | 'Fair price' | 'High for area';
export type DemandSignal = 'Often booked' | 'Limited availability' | null;

export interface TrustSignals {
  priceConfidence: PriceConfidence;
  demandSignal: DemandSignal;
}

interface AreaPriceData {
  avgPrice: number;
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
}

interface DemandData {
  bookingRate: number;
  availabilityPercent: number;
  viewsLast7Days: number;
}

const mockAreaPrices: Record<string, AreaPriceData> = {
  'Mumbai': { avgPrice: 8500, medianPrice: 7500, minPrice: 2500, maxPrice: 25000 },
  'Jaipur': { avgPrice: 6500, medianPrice: 5500, minPrice: 1000, maxPrice: 35000 },
  'Goa': { avgPrice: 9000, medianPrice: 8000, minPrice: 3000, maxPrice: 25000 },
  'Manali': { avgPrice: 5500, medianPrice: 5000, minPrice: 2000, maxPrice: 15000 },
  'Delhi': { avgPrice: 9500, medianPrice: 8500, minPrice: 2500, maxPrice: 30000 },
  'Udaipur': { avgPrice: 12000, medianPrice: 10000, minPrice: 3000, maxPrice: 50000 },
  'Bangalore': { avgPrice: 7500, medianPrice: 6500, minPrice: 2500, maxPrice: 20000 },
  'Kerala': { avgPrice: 8000, medianPrice: 7000, minPrice: 3000, maxPrice: 22000 },
  'default': { avgPrice: 8000, medianPrice: 7000, minPrice: 2000, maxPrice: 25000 },
};

const mockDemandData: Record<string, DemandData> = {
  '1': { bookingRate: 0.72, availabilityPercent: 35, viewsLast7Days: 1250 },
  '2': { bookingRate: 0.85, availabilityPercent: 15, viewsLast7Days: 890 },
  '3': { bookingRate: 0.78, availabilityPercent: 25, viewsLast7Days: 2100 },
  '4': { bookingRate: 0.55, availabilityPercent: 60, viewsLast7Days: 450 },
  '5': { bookingRate: 0.82, availabilityPercent: 20, viewsLast7Days: 1800 },
  '6': { bookingRate: 0.91, availabilityPercent: 8, viewsLast7Days: 750 },
  '7': { bookingRate: 0.68, availabilityPercent: 45, viewsLast7Days: 980 },
  '8': { bookingRate: 0.75, availabilityPercent: 30, viewsLast7Days: 620 },
  '9': { bookingRate: 0.45, availabilityPercent: 70, viewsLast7Days: 320 },
  '10': { bookingRate: 0.88, availabilityPercent: 12, viewsLast7Days: 1450 },
};

function getAreaPriceData(city: string): AreaPriceData {
  return mockAreaPrices[city] || mockAreaPrices['default'];
}

function getDemandData(stayId: string): DemandData {
  if (mockDemandData[stayId]) {
    return mockDemandData[stayId];
  }

  const hash = stayId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return {
    bookingRate: 0.4 + (hash % 50) / 100,
    availabilityPercent: 20 + (hash % 60),
    viewsLast7Days: 200 + (hash % 1500),
  };
}

export function calculatePriceConfidence(
  price: number,
  city: string
): PriceConfidence {
  const areaData = getAreaPriceData(city);

  const priceRatio = price / areaData.medianPrice;

  if (priceRatio <= 0.85) {
    return 'Good deal';
  }

  if (priceRatio >= 1.25) {
    return 'High for area';
  }

  return 'Fair price';
}

export function calculateDemandSignal(stayId: string): DemandSignal {
  const demandData = getDemandData(stayId);

  if (demandData.bookingRate >= 0.75 && demandData.viewsLast7Days >= 800) {
    return 'Often booked';
  }

  if (demandData.availabilityPercent <= 20) {
    return 'Limited availability';
  }

  return null;
}

export function getTrustSignals(
  stayId: string,
  price: number,
  city: string
): TrustSignals {
  return {
    priceConfidence: calculatePriceConfidence(price, city),
    demandSignal: calculateDemandSignal(stayId),
  };
}

export function getDemandDetails(stayId: string): {
  bookingRate: number;
  availabilityPercent: number;
  viewsLast7Days: number;
} {
  return getDemandData(stayId);
}
