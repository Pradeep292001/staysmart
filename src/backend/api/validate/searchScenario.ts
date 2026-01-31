import { searchStaysSync, SearchResultStay } from '@/backend/api/search/route';
import { getPriceIntelligence } from '@/backend/api/pricing/trends';
import { StayScore } from '@/backend/api/ranking/score';

export interface ScenarioInput {
  city: string;
  dates?: {
    checkIn: string;
    checkOut: string;
  };
  guests?: number;
  intent?: string;
  budget?: number;
}

export interface WeightedSignals {
  priceSensitivity: number;
  locationImportance: number;
  amenityPriority: number;
}

export interface DecisionReason {
  type: 'price' | 'location' | 'rating' | 'amenity' | 'value' | 'trend';
  text: string;
  weight: number;
}

export interface ScenarioResultStay {
  id: string;
  name: string;
  image: string;
  pricePerNight: number;
  currency: string;
  rating: number;
  city: string;
  distanceFromCenter: number;
  stayScore: number;
  label: StayScore['label'];
  decisionReasons: DecisionReason[];
}

export interface ScenarioResult {
  input: ScenarioInput;
  signals: WeightedSignals;
  totalResults: number;
  stays: ScenarioResultStay[];
  executedAt: string;
}

export type AnomalyType =
  | 'HIGH_PRICE_BEST_VALUE'
  | 'FAR_DISTANCE_BEST_OVERALL'
  | 'LOW_RATING_TOP_RATED'
  | 'EXPENSIVE_BUDGET_INTENT'
  | 'FAR_LOCATION_CENTRAL_INTENT'
  | 'MISSING_AMENITY_AMENITY_INTENT'
  | 'SCORE_LABEL_MISMATCH';

export type AnomalySeverity = 'warning' | 'error';

export interface Anomaly {
  type: AnomalyType;
  severity: AnomalySeverity;
  stayId: string;
  stayName: string;
  message: string;
  details: Record<string, string | number>;
}

export interface RankComparison {
  position: number;
  stayId: string;
  stayName: string;
  stayScore: number;
  label: string | null;
  advantages: string[];
  disadvantages: string[];
}

export interface RankExplanation {
  winnerId: string;
  loserId: string;
  winnerName: string;
  loserName: string;
  reasons: string[];
  scoreDelta: number;
  metrics: {
    metric: string;
    winner: number | string;
    loser: number | string;
    advantage: 'winner' | 'loser' | 'tie';
  }[];
}

export interface DiagnosticsResult {
  scenarioId: string;
  executedAt: string;
  input: ScenarioInput;
  signals: WeightedSignals;
  topThreeComparison: RankComparison[];
  rankExplanations: RankExplanation[];
  anomalies: Anomaly[];
  summary: {
    totalResults: number;
    anomalyCount: number;
    warningCount: number;
    errorCount: number;
    qualityScore: number;
  };
}

function parseIntentSignals(intent?: string, budget?: number): WeightedSignals {
  const signals: WeightedSignals = {
    priceSensitivity: 0.5,
    locationImportance: 0.5,
    amenityPriority: 0.5,
  };

  if (!intent) return signals;

  const intentLower = intent.toLowerCase();

  if (
    intentLower.includes('budget') ||
    intentLower.includes('cheap') ||
    intentLower.includes('affordable') ||
    intentLower.match(/under\s*₹?\s*\d+/)
  ) {
    signals.priceSensitivity = 0.9;
  } else if (
    intentLower.includes('luxury') ||
    intentLower.includes('premium') ||
    intentLower.includes('5-star') ||
    intentLower.includes('five star')
  ) {
    signals.priceSensitivity = 0.2;
    signals.amenityPriority = 0.9;
  }

  if (budget) {
    if (budget <= 3000) {
      signals.priceSensitivity = Math.max(signals.priceSensitivity, 0.85);
    } else if (budget >= 15000) {
      signals.priceSensitivity = Math.min(signals.priceSensitivity, 0.3);
    }
  }

  if (
    intentLower.includes('central') ||
    intentLower.includes('downtown') ||
    intentLower.includes('city center') ||
    intentLower.includes('walking distance')
  ) {
    signals.locationImportance = 0.9;
  } else if (
    intentLower.includes('quiet') ||
    intentLower.includes('peaceful') ||
    intentLower.includes('secluded')
  ) {
    signals.locationImportance = 0.3;
  }

  if (
    intentLower.includes('airport') ||
    intentLower.includes('near') ||
    intentLower.includes('close to')
  ) {
    signals.locationImportance = Math.max(signals.locationImportance, 0.75);
  }

  const amenityKeywords = [
    'pool', 'spa', 'gym', 'fitness', 'beach', 'restaurant',
    'wifi', 'parking', 'breakfast', 'bar', 'business'
  ];
  const mentionedAmenities = amenityKeywords.filter(k => intentLower.includes(k));
  if (mentionedAmenities.length >= 2) {
    signals.amenityPriority = 0.85;
  } else if (mentionedAmenities.length === 1) {
    signals.amenityPriority = 0.7;
  }

  if (intentLower.includes('business')) {
    signals.amenityPriority = Math.max(signals.amenityPriority, 0.75);
    signals.locationImportance = Math.max(signals.locationImportance, 0.7);
  }

  if (intentLower.includes('family') || intentLower.includes('kids')) {
    signals.amenityPriority = Math.max(signals.amenityPriority, 0.7);
  }

  if (intentLower.includes('romantic') || intentLower.includes('honeymoon')) {
    signals.amenityPriority = 0.85;
    signals.priceSensitivity = Math.min(signals.priceSensitivity, 0.4);
  }

  return signals;
}

function generateDecisionReasons(
  stay: SearchResultStay,
  signals: WeightedSignals,
  allStays: SearchResultStay[]
): DecisionReason[] {
  const reasons: DecisionReason[] = [];

  const priceIntel = getPriceIntelligence(stay.id, stay.pricePerNight);

  if (priceIntel.trend === 'Good deal') {
    reasons.push({
      type: 'trend',
      text: `${Math.abs(priceIntel.percentageDiff)}% below average price`,
      weight: signals.priceSensitivity * 0.9,
    });
  } else if (priceIntel.trend === 'High for this stay' && signals.priceSensitivity < 0.5) {
    reasons.push({
      type: 'trend',
      text: 'Premium pricing reflects quality',
      weight: 0.3,
    });
  }

  const cheaperCount = allStays.filter(s => s.pricePerNight < stay.pricePerNight).length;
  const priceRank = cheaperCount + 1;
  if (priceRank <= 3 && signals.priceSensitivity > 0.6) {
    reasons.push({
      type: 'price',
      text: priceRank === 1 ? 'Lowest price in results' : `Top ${priceRank} most affordable`,
      weight: signals.priceSensitivity * 0.85,
    });
  } else if (priceRank > allStays.length - 3 && signals.priceSensitivity < 0.4) {
    reasons.push({
      type: 'price',
      text: 'Premium property with top-tier amenities',
      weight: (1 - signals.priceSensitivity) * 0.6,
    });
  }

  if (stay.distanceFromCenter <= 1) {
    reasons.push({
      type: 'location',
      text: 'Prime central location',
      weight: signals.locationImportance * 0.9,
    });
  } else if (stay.distanceFromCenter <= 3) {
    reasons.push({
      type: 'location',
      text: `Just ${stay.distanceFromCenter} km from center`,
      weight: signals.locationImportance * 0.7,
    });
  } else if (stay.distanceFromCenter > 8 && signals.locationImportance < 0.4) {
    reasons.push({
      type: 'location',
      text: 'Peaceful location away from crowds',
      weight: (1 - signals.locationImportance) * 0.5,
    });
  }

  if (stay.rating >= 9.0) {
    reasons.push({
      type: 'rating',
      text: `Exceptional ${stay.rating}/10 guest rating`,
      weight: 0.85,
    });
  } else if (stay.rating >= 8.5) {
    reasons.push({
      type: 'rating',
      text: `Excellent ${stay.rating}/10 rating`,
      weight: 0.7,
    });
  } else if (stay.rating >= 8.0) {
    reasons.push({
      type: 'rating',
      text: `Very good ${stay.rating}/10 rating`,
      weight: 0.55,
    });
  }

  const premiumAmenities = ['Spa', 'Pool', 'Gym', 'Restaurant', 'Bar', 'Beach Access'];
  const matchedPremium = stay.amenities.filter(a =>
    premiumAmenities.some(p => a.toLowerCase().includes(p.toLowerCase()))
  );
  if (matchedPremium.length >= 3) {
    reasons.push({
      type: 'amenity',
      text: `Full amenities: ${matchedPremium.slice(0, 3).join(', ')}`,
      weight: signals.amenityPriority * 0.8,
    });
  } else if (matchedPremium.length >= 1) {
    reasons.push({
      type: 'amenity',
      text: `Includes ${matchedPremium[0]}`,
      weight: signals.amenityPriority * 0.5,
    });
  }

  const valueRatio = stay.rating / (stay.pricePerNight / 1000);
  const avgValueRatio = allStays.reduce((sum, s) => sum + s.rating / (s.pricePerNight / 1000), 0) / allStays.length;
  if (valueRatio > avgValueRatio * 1.2) {
    reasons.push({
      type: 'value',
      text: 'Excellent value for money',
      weight: 0.75,
    });
  }

  return reasons
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3);
}

export function runSearchScenario(input: ScenarioInput): ScenarioResult {
  const signals = parseIntentSignals(input.intent, input.budget);

  let effectiveIntent = input.intent || '';
  if (input.budget && !effectiveIntent.match(/under\s*₹?\s*\d+/i)) {
    effectiveIntent = effectiveIntent
      ? `${effectiveIntent} under ₹${input.budget}`
      : `under ₹${input.budget}`;
  }

  const searchResults = searchStaysSync({
    destination: input.city,
    checkIn: input.dates?.checkIn,
    checkOut: input.dates?.checkOut,
    guests: input.guests,
    intent: effectiveIntent,
  });

  const stays: ScenarioResultStay[] = searchResults.map((result) => ({
    id: result.id,
    name: result.name,
    image: result.image,
    pricePerNight: result.pricePerNight,
    currency: result.currency,
    rating: result.rating,
    city: result.city,
    distanceFromCenter: result.distanceFromCenter,
    stayScore: calculateDisplayScore(result, signals),
    label: result.label,
    decisionReasons: generateDecisionReasons(result, signals, searchResults),
  }));

  return {
    input,
    signals,
    totalResults: stays.length,
    stays,
    executedAt: new Date().toISOString(),
  };
}

function calculateDisplayScore(
  result: SearchResultStay,
  signals: WeightedSignals
): number {
  const baseScore = result.rating;

  let adjustment = 0;

  if (signals.priceSensitivity > 0.7 && result.pricePerNight < 5000) {
    adjustment += 0.3;
  }
  if (signals.locationImportance > 0.7 && result.distanceFromCenter < 3) {
    adjustment += 0.2;
  }
  if (signals.amenityPriority > 0.7 && result.amenities.length >= 4) {
    adjustment += 0.2;
  }

  return Math.round((baseScore + adjustment) * 10) / 10;
}

export function validateScenario(input: ScenarioInput): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!input.city || input.city.trim().length === 0) {
    errors.push('City is required');
  }

  if (input.dates) {
    const checkIn = new Date(input.dates.checkIn);
    const checkOut = new Date(input.dates.checkOut);

    if (isNaN(checkIn.getTime())) {
      errors.push('Invalid check-in date');
    }
    if (isNaN(checkOut.getTime())) {
      errors.push('Invalid check-out date');
    }
    if (checkIn >= checkOut) {
      errors.push('Check-out must be after check-in');
    }
  }

  if (input.guests !== undefined && (input.guests < 1 || input.guests > 10)) {
    errors.push('Guests must be between 1 and 10');
  }

  if (input.budget !== undefined && input.budget < 0) {
    errors.push('Budget must be positive');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

function detectAnomalies(
  stays: ScenarioResultStay[],
  signals: WeightedSignals,
  input: ScenarioInput
): Anomaly[] {
  const anomalies: Anomaly[] = [];

  if (stays.length === 0) return anomalies;

  const avgPrice = stays.reduce((sum, s) => sum + s.pricePerNight, 0) / stays.length;
  const avgDistance = stays.reduce((sum, s) => sum + s.distanceFromCenter, 0) / stays.length;
  const avgRating = stays.reduce((sum, s) => sum + s.rating, 0) / stays.length;
  const maxRating = Math.max(...stays.map(s => s.rating));
  const minPrice = Math.min(...stays.map(s => s.pricePerNight));

  for (const stay of stays) {
    if (stay.label === 'Best Value' && stay.pricePerNight > avgPrice * 1.3) {
      anomalies.push({
        type: 'HIGH_PRICE_BEST_VALUE',
        severity: 'warning',
        stayId: stay.id,
        stayName: stay.name,
        message: `"${stay.name}" labeled Best Value but price (${stay.currency}${stay.pricePerNight}) is ${Math.round((stay.pricePerNight / avgPrice - 1) * 100)}% above average`,
        details: {
          price: stay.pricePerNight,
          avgPrice: Math.round(avgPrice),
          percentAbove: Math.round((stay.pricePerNight / avgPrice - 1) * 100),
        },
      });
    }

    if (stay.label === 'Best Overall' && stay.distanceFromCenter > avgDistance * 1.5) {
      anomalies.push({
        type: 'FAR_DISTANCE_BEST_OVERALL',
        severity: 'warning',
        stayId: stay.id,
        stayName: stay.name,
        message: `"${stay.name}" labeled Best Overall but distance (${stay.distanceFromCenter} km) is ${Math.round((stay.distanceFromCenter / avgDistance - 1) * 100)}% above average`,
        details: {
          distance: stay.distanceFromCenter,
          avgDistance: Math.round(avgDistance * 10) / 10,
          percentAbove: Math.round((stay.distanceFromCenter / avgDistance - 1) * 100),
        },
      });
    }

    if (stay.label === 'Top Rated' && stay.rating < maxRating) {
      anomalies.push({
        type: 'LOW_RATING_TOP_RATED',
        severity: 'error',
        stayId: stay.id,
        stayName: stay.name,
        message: `"${stay.name}" labeled Top Rated but rating (${stay.rating}) is not highest (${maxRating})`,
        details: {
          rating: stay.rating,
          maxRating,
          gap: Math.round((maxRating - stay.rating) * 10) / 10,
        },
      });
    }

    if (stay.label === 'Closest') {
      const minDistance = Math.min(...stays.map(s => s.distanceFromCenter));
      if (stay.distanceFromCenter > minDistance) {
        anomalies.push({
          type: 'SCORE_LABEL_MISMATCH',
          severity: 'error',
          stayId: stay.id,
          stayName: stay.name,
          message: `"${stay.name}" labeled Closest but distance (${stay.distanceFromCenter} km) is not minimum (${minDistance} km)`,
          details: {
            distance: stay.distanceFromCenter,
            minDistance,
          },
        },
        );
      }
    }
  }

  if (signals.priceSensitivity > 0.7 || input.budget) {
    const topStay = stays[0];
    if (topStay && topStay.pricePerNight > minPrice * 2) {
      anomalies.push({
        type: 'EXPENSIVE_BUDGET_INTENT',
        severity: 'warning',
        stayId: topStay.id,
        stayName: topStay.name,
        message: `Top result "${topStay.name}" (${topStay.currency}${topStay.pricePerNight}) is 2x+ more expensive than cheapest option (${topStay.currency}${minPrice}) despite budget-conscious intent`,
        details: {
          topPrice: topStay.pricePerNight,
          minPrice,
          ratio: Math.round((topStay.pricePerNight / minPrice) * 10) / 10,
        },
      });
    }
  }

  if (signals.locationImportance > 0.7) {
    const topStay = stays[0];
    const minDistance = Math.min(...stays.map(s => s.distanceFromCenter));
    if (topStay && topStay.distanceFromCenter > minDistance * 2 && topStay.distanceFromCenter > 3) {
      anomalies.push({
        type: 'FAR_LOCATION_CENTRAL_INTENT',
        severity: 'warning',
        stayId: topStay.id,
        stayName: topStay.name,
        message: `Top result "${topStay.name}" (${topStay.distanceFromCenter} km) is far from center despite location-focused intent`,
        details: {
          distance: topStay.distanceFromCenter,
          minDistance,
        },
      });
    }
  }

  const intentLower = (input.intent || '').toLowerCase();
  const amenityKeywords = ['pool', 'spa', 'gym', 'beach', 'restaurant', 'bar'];
  const requestedAmenities = amenityKeywords.filter(k => intentLower.includes(k));

  if (requestedAmenities.length > 0) {
    const topStay = stays[0];
    if (topStay) {
      const topAmenitiesLower = topStay.decisionReasons
        .filter(r => r.type === 'amenity')
        .map(r => r.text.toLowerCase());
      const stayAmenities = topStay.decisionReasons.map(r => r.text.toLowerCase()).join(' ');

      for (const requested of requestedAmenities) {
        const hasAmenity = stayAmenities.includes(requested) ||
          topAmenitiesLower.some(a => a.includes(requested));

        if (!hasAmenity) {
          anomalies.push({
            type: 'MISSING_AMENITY_AMENITY_INTENT',
            severity: 'warning',
            stayId: topStay.id,
            stayName: topStay.name,
            message: `Top result "${topStay.name}" may not have requested amenity: ${requested}`,
            details: {
              requestedAmenity: requested,
              stayId: topStay.id,
            },
          });
        }
      }
    }
  }

  return anomalies;
}

function compareStays(
  stay1: ScenarioResultStay,
  stay2: ScenarioResultStay,
  signals: WeightedSignals
): RankExplanation {
  const reasons: string[] = [];
  const metrics: RankExplanation['metrics'] = [];

  const scoreDelta = Math.round((stay1.stayScore - stay2.stayScore) * 10) / 10;

  metrics.push({
    metric: 'StayScore',
    winner: stay1.stayScore,
    loser: stay2.stayScore,
    advantage: stay1.stayScore > stay2.stayScore ? 'winner' : stay1.stayScore < stay2.stayScore ? 'loser' : 'tie',
  });

  if (stay1.rating > stay2.rating) {
    reasons.push(`Higher rating (${stay1.rating} vs ${stay2.rating})`);
  } else if (stay1.rating < stay2.rating) {
    reasons.push(`Lower rating but compensated by other factors`);
  }
  metrics.push({
    metric: 'Rating',
    winner: stay1.rating,
    loser: stay2.rating,
    advantage: stay1.rating > stay2.rating ? 'winner' : stay1.rating < stay2.rating ? 'loser' : 'tie',
  });

  if (signals.priceSensitivity > 0.5) {
    if (stay1.pricePerNight < stay2.pricePerNight) {
      const savings = stay2.pricePerNight - stay1.pricePerNight;
      reasons.push(`More affordable (saves ${stay1.currency}${savings})`);
    }
  } else {
    if (stay1.pricePerNight > stay2.pricePerNight) {
      reasons.push(`Premium pricing reflects higher quality`);
    }
  }
  metrics.push({
    metric: 'Price',
    winner: stay1.pricePerNight,
    loser: stay2.pricePerNight,
    advantage: stay1.pricePerNight < stay2.pricePerNight ? 'winner' : stay1.pricePerNight > stay2.pricePerNight ? 'loser' : 'tie',
  });

  if (signals.locationImportance > 0.5) {
    if (stay1.distanceFromCenter < stay2.distanceFromCenter) {
      reasons.push(`Better location (${stay1.distanceFromCenter} km vs ${stay2.distanceFromCenter} km from center)`);
    }
  }
  metrics.push({
    metric: 'Distance',
    winner: stay1.distanceFromCenter,
    loser: stay2.distanceFromCenter,
    advantage: stay1.distanceFromCenter < stay2.distanceFromCenter ? 'winner' : stay1.distanceFromCenter > stay2.distanceFromCenter ? 'loser' : 'tie',
  });

  if (stay1.label && !stay2.label) {
    reasons.push(`Has distinction: ${stay1.label}`);
  } else if (stay1.label && stay2.label && stay1.label !== stay2.label) {
    reasons.push(`${stay1.label} vs ${stay2.label}`);
  }
  metrics.push({
    metric: 'Label',
    winner: stay1.label || 'None',
    loser: stay2.label || 'None',
    advantage: stay1.label && !stay2.label ? 'winner' : !stay1.label && stay2.label ? 'loser' : 'tie',
  });

  const valueRatio1 = stay1.rating / (stay1.pricePerNight / 1000);
  const valueRatio2 = stay2.rating / (stay2.pricePerNight / 1000);
  if (valueRatio1 > valueRatio2 * 1.1) {
    reasons.push(`Better value ratio`);
  }
  metrics.push({
    metric: 'Value Ratio',
    winner: Math.round(valueRatio1 * 100) / 100,
    loser: Math.round(valueRatio2 * 100) / 100,
    advantage: valueRatio1 > valueRatio2 ? 'winner' : valueRatio1 < valueRatio2 ? 'loser' : 'tie',
  });

  if (reasons.length === 0) {
    reasons.push('Marginal differences in overall scoring');
  }

  return {
    winnerId: stay1.id,
    loserId: stay2.id,
    winnerName: stay1.name,
    loserName: stay2.name,
    reasons,
    scoreDelta,
    metrics,
  };
}

function buildTopThreeComparison(
  stays: ScenarioResultStay[],
  allStays: ScenarioResultStay[]
): RankComparison[] {
  const topThree = stays.slice(0, 3);

  return topThree.map((stay, index) => {
    const advantages: string[] = [];
    const disadvantages: string[] = [];

    const avgPrice = allStays.reduce((sum, s) => sum + s.pricePerNight, 0) / allStays.length;
    const avgRating = allStays.reduce((sum, s) => sum + s.rating, 0) / allStays.length;
    const avgDistance = allStays.reduce((sum, s) => sum + s.distanceFromCenter, 0) / allStays.length;

    if (stay.rating >= avgRating * 1.05) {
      advantages.push(`Above-average rating (${stay.rating})`);
    } else if (stay.rating < avgRating * 0.95) {
      disadvantages.push(`Below-average rating (${stay.rating})`);
    }

    if (stay.pricePerNight <= avgPrice * 0.9) {
      advantages.push(`Below-average price (${stay.currency}${stay.pricePerNight})`);
    } else if (stay.pricePerNight > avgPrice * 1.1) {
      disadvantages.push(`Above-average price (${stay.currency}${stay.pricePerNight})`);
    }

    if (stay.distanceFromCenter <= avgDistance * 0.7) {
      advantages.push(`Close to center (${stay.distanceFromCenter} km)`);
    } else if (stay.distanceFromCenter > avgDistance * 1.3) {
      disadvantages.push(`Far from center (${stay.distanceFromCenter} km)`);
    }

    if (stay.label) {
      advantages.push(`Labeled: ${stay.label}`);
    }

    return {
      position: index + 1,
      stayId: stay.id,
      stayName: stay.name,
      stayScore: stay.stayScore,
      label: stay.label,
      advantages,
      disadvantages,
    };
  });
}

export function runDiagnostics(input: ScenarioInput): DiagnosticsResult {
  const scenarioResult = runSearchScenario(input);
  const { stays, signals } = scenarioResult;

  const anomalies = detectAnomalies(stays, signals, input);

  const topThreeComparison = buildTopThreeComparison(stays, stays);

  const rankExplanations: RankExplanation[] = [];
  if (stays.length >= 2) {
    rankExplanations.push(compareStays(stays[0], stays[1], signals));
  }
  if (stays.length >= 3) {
    rankExplanations.push(compareStays(stays[0], stays[2], signals));
  }

  const warningCount = anomalies.filter(a => a.severity === 'warning').length;
  const errorCount = anomalies.filter(a => a.severity === 'error').length;

  const qualityScore = Math.max(0, 100 - (warningCount * 5) - (errorCount * 15));

  return {
    scenarioId: `diag_${Date.now()}`,
    executedAt: new Date().toISOString(),
    input,
    signals,
    topThreeComparison,
    rankExplanations,
    anomalies,
    summary: {
      totalResults: stays.length,
      anomalyCount: anomalies.length,
      warningCount,
      errorCount,
      qualityScore,
    },
  };
}
