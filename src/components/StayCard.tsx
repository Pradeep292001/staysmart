import Link from 'next/link';
import StayScoreBadge from './StayScoreBadge';
import PriceTrendBadge from './PriceTrendBadge';
import DemandSignalBadge from './DemandSignalBadge';
import { PriceTrend } from '@/backend/api/pricing/trends';
import { PriceConfidence, DemandSignal } from '@/backend/api/signals/trust';

interface StayCardProps {
  id: string;
  name: string;
  image: string;
  pricePerNight: number;
  currency: string;
  rating: number;
  amenities: string[];
  distanceFromCenter: number;
  city: string;
  label: 'Best Overall' | 'Best Value' | 'Closest' | 'Top Rated' | null;
  priceTrend: PriceTrend;
  priceConfidence: PriceConfidence;
  demandSignal: DemandSignal;
}

export default function StayCard({
  id,
  name,
  image,
  pricePerNight,
  currency,
  rating,
  amenities,
  distanceFromCenter,
  city,
  label,
  priceTrend,
  demandSignal,
}: StayCardProps) {
  return (
    <Link href={`/stay/${id}`}>
      <div className="group card-elevated rounded-lg overflow-hidden cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5">
        <div className="relative h-40 sm:h-48 overflow-hidden bg-gray-100 dark:bg-slate-700">
          <img
            src={image}
            alt={name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
          />
          <div className="absolute top-2 sm:top-3 left-2 sm:left-3 flex flex-col gap-1">
            {label && <StayScoreBadge label={label} />}
            <DemandSignalBadge signal={demandSignal} />
          </div>
        </div>

        <div className="p-3 sm:p-4">
          <div className="mb-3 sm:mb-4">
            <div className="mb-1 sm:mb-2">
              <span className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white transition-colors duration-150 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                {currency}{pricePerNight.toLocaleString()}
              </span>
              <span className="text-gray-500 dark:text-gray-400 ml-1 text-sm">/night</span>
            </div>
            <PriceTrendBadge trend={priceTrend} />
          </div>

          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="font-medium text-sm sm:text-base text-gray-900 dark:text-white line-clamp-1">{name}</h3>
            <div className="flex items-center gap-1 flex-shrink-0">
              <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{rating}</span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-2 sm:mb-3">
            {city} · {distanceFromCenter} km from center
          </p>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {amenities.slice(0, 3).map((amenity) => (
              <span key={amenity} className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-700 px-2 py-1 rounded transition-colors duration-150 group-hover:bg-gray-50 dark:group-hover:bg-slate-600">
                {amenity}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}
