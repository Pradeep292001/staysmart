export interface Stay {
  id: string;
  name: string;
  images: string[];
  pricePerNight: number;
  currency: string;
  rating: number;
  reviewCount: number;
  amenities: string[];
  distanceFromCenter: number;
  location: {
    city: string;
    address: string;
  };
  description: string;
  highlights: string[];
  tradeoffs: string[];
}

export interface StayScore {
  stayId: string;
  stayScore: number;
  label: 'Best Overall' | 'Best Value' | 'Closest' | 'Top Rated' | null;
}
