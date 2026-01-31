import { Stay } from '@/domain/stay';

export type StayLabel = 'Best Overall' | 'Best Value' | 'Closest' | 'Top Rated';

export interface StayScore {
  stayId: string;
  stayScore: number;
  label: StayLabel | null;
}

const PRICE_MIN = 1500;
const PRICE_MAX = 10000;
const DISTANCE_MAX = 20;

function normalizeRating(rating: number): number {
  return Math.min(10, Math.max(0, rating));
}

function normalizePriceValue(price: number): number {
  const clamped = Math.min(PRICE_MAX, Math.max(PRICE_MIN, price));
  const normalized = (PRICE_MAX - clamped) / (PRICE_MAX - PRICE_MIN);
  return Math.round(normalized * 100) / 10;
}

function normalizeLocationScore(distance: number): number {
  const clamped = Math.min(DISTANCE_MAX, Math.max(0, distance));
  const normalized = (DISTANCE_MAX - clamped) / DISTANCE_MAX;
  return Math.round(normalized * 100) / 10;
}

function calculateAmenityMatch(amenities: string[], intent?: string): number {
  if (!intent) return 5;

  const intentLower = intent.toLowerCase();
  const intentWords = intentLower.split(/\s+/);
  let score = 0;

  const keywords = [
    'wifi', 'pool', 'spa', 'gym', 'restaurant', 'bar',
    'airport', 'shuttle', 'business', 'beach', 'view',
    'parking', 'breakfast', 'laundry'
  ];

  for (const amenity of amenities) {
    const amenityLower = amenity.toLowerCase();
    for (const word of intentWords) {
      if (amenityLower.includes(word) && keywords.some(k => word.includes(k))) {
        score += 2;
      }
    }
    for (const keyword of keywords) {
      if (amenityLower.includes(keyword) && intentLower.includes(keyword)) {
        score += 1.5;
      }
    }
  }

  return Math.min(10, Math.max(0, score + 3));
}

function calculateStayScoreValue(
  stay: Stay,
  intent?: string
): number {
  const rating = normalizeRating(stay.rating);
  const priceValue = normalizePriceValue(stay.pricePerNight);
  const locationScore = normalizeLocationScore(stay.distanceFromCenter);
  const amenityMatch = calculateAmenityMatch(stay.amenities, intent);

  const score =
    (rating * 0.4) +
    (priceValue * 0.3) +
    (locationScore * 0.2) +
    (amenityMatch * 0.1);

  return Math.round(score * 10) / 10;
}

function determineLabel(
  stay: Stay,
  allStays: Stay[],
  stayScore: number,
  allScores: Map<string, number>
): StayLabel | null {
  const dominated = [...allScores.entries()].sort((a, b) => b[1] - a[1]);
  if (dominated[0]?.[0] === stay.id) {
    return 'Best Overall';
  }

  const sortedByRating = [...allStays].sort((a, b) => b.rating - a.rating);
  if (sortedByRating[0]?.id === stay.id) {
    return 'Top Rated';
  }

  const sortedByDistance = [...allStays].sort(
    (a, b) => a.distanceFromCenter - b.distanceFromCenter
  );
  if (sortedByDistance[0]?.id === stay.id) {
    return 'Closest';
  }

  const sortedByValue = [...allStays].sort((a, b) => {
    const valueA = a.rating / a.pricePerNight;
    const valueB = b.rating / b.pricePerNight;
    return valueB - valueA;
  });
  if (sortedByValue[0]?.id === stay.id) {
    return 'Best Value';
  }

  return null;
}

export function calculateStayScore(
  stay: Stay,
  allStays: Stay[],
  intent?: string
): StayScore {
  const allScores = new Map<string, number>();
  for (const s of allStays) {
    allScores.set(s.id, calculateStayScoreValue(s, intent));
  }

  const stayScore = allScores.get(stay.id) || 0;
  const label = determineLabel(stay, allStays, stayScore, allScores);

  return {
    stayId: stay.id,
    stayScore,
    label,
  };
}

export function rankStays(
  stays: Stay[],
  intent?: string
): { stay: Stay; score: StayScore }[] {
  const allScores = new Map<string, number>();
  for (const stay of stays) {
    allScores.set(stay.id, calculateStayScoreValue(stay, intent));
  }

  const ranked = stays.map((stay) => {
    const stayScore = allScores.get(stay.id) || 0;
    const label = determineLabel(stay, stays, stayScore, allScores);
    return {
      stay,
      score: {
        stayId: stay.id,
        stayScore,
        label,
      },
    };
  });

  return ranked.sort((a, b) => b.score.stayScore - a.score.stayScore);
}
