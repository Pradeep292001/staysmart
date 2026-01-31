export type PriceTrend = 'Good deal' | 'Average price' | 'High for this stay';

interface PriceHistory {
  averagePrice: number;
  minPrice: number;
  maxPrice: number;
  medianPrice: number;
}

const mockPriceHistories: Record<string, PriceHistory> = {
  '1': { averagePrice: 14000, minPrice: 10000, maxPrice: 18000, medianPrice: 13500 },
  '2': { averagePrice: 30000, minPrice: 24000, maxPrice: 38000, medianPrice: 29000 },
  '3': { averagePrice: 17000, minPrice: 14000, maxPrice: 22000, medianPrice: 16500 },
  '4': { averagePrice: 9500, minPrice: 7000, maxPrice: 12000, medianPrice: 9000 },
  '5': { averagePrice: 24000, minPrice: 18000, maxPrice: 30000, medianPrice: 23000 },
  '6': { averagePrice: 48000, minPrice: 40000, maxPrice: 58000, medianPrice: 46000 },
  '7': { averagePrice: 15500, minPrice: 12000, maxPrice: 19000, medianPrice: 15000 },
  '8': { averagePrice: 18000, minPrice: 14000, maxPrice: 22000, medianPrice: 17500 },
  '9': { averagePrice: 4200, minPrice: 3000, maxPrice: 5500, medianPrice: 4000 },
  '10': { averagePrice: 1500, minPrice: 900, maxPrice: 2000, medianPrice: 1400 },
};

function getDefaultPriceHistory(currentPrice: number): PriceHistory {
  return {
    averagePrice: currentPrice * 1.1,
    minPrice: currentPrice * 0.8,
    maxPrice: currentPrice * 1.4,
    medianPrice: currentPrice * 1.05,
  };
}

export function getPriceHistory(stayId: string, currentPrice: number): PriceHistory {
  return mockPriceHistories[stayId] || getDefaultPriceHistory(currentPrice);
}

export function analyzePriceTrend(currentPrice: number, history: PriceHistory): PriceTrend {
  const { averagePrice, minPrice } = history;

  const lowerThreshold = averagePrice * 0.9;
  const upperThreshold = averagePrice * 1.1;

  const nearMin = currentPrice <= minPrice * 1.15;

  if (currentPrice < lowerThreshold || nearMin) {
    return 'Good deal';
  }

  if (currentPrice > upperThreshold) {
    return 'High for this stay';
  }

  return 'Average price';
}

export function getPriceTrend(stayId: string, currentPrice: number): PriceTrend {
  const history = getPriceHistory(stayId, currentPrice);
  return analyzePriceTrend(currentPrice, history);
}

export interface PriceIntelligence {
  trend: PriceTrend;
  currentPrice: number;
  averagePrice: number;
  percentageDiff: number;
}

export function getPriceIntelligence(stayId: string, currentPrice: number): PriceIntelligence {
  const history = getPriceHistory(stayId, currentPrice);
  const trend = analyzePriceTrend(currentPrice, history);
  const percentageDiff = Math.round(((currentPrice - history.averagePrice) / history.averagePrice) * 100);

  return {
    trend,
    currentPrice,
    averagePrice: history.averagePrice,
    percentageDiff,
  };
}
