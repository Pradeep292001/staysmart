'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { TopNav, CategoryNav } from '@/components/navigation';
import StayCard from '@/components/StayCard';
import StayCardSkeleton from '@/components/StayCardSkeleton';
import { searchStaysSync, SearchResultStay } from '@/backend/api/search/route';

function StaysResultsSkeleton() {
  return (
    <>
      <TopNav />
      <CategoryNav />
      <main className="min-h-screen page-background">
        <div className="page-accent-blob" aria-hidden="true" />
        <div className="page-warm-blob" aria-hidden="true" />
        <div className="page-rose-blob" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <div className="h-10 w-48 bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse mb-2" />
            <div className="h-5 w-32 bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <StayCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
    </>
  );
}

function StaysResults() {
  const searchParams = useSearchParams();
  const [stays, setStays] = useState<SearchResultStay[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const location = searchParams.get('location') || '';

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      const results = searchStaysSync({ destination: location });
      setStays(results);
      setIsLoading(false);
    }, 150);
    return () => clearTimeout(timer);
  }, [location]);

  return (
    <>
      <TopNav />
      <CategoryNav />
      <main className="min-h-screen page-background">
        <div className="page-accent-blob" aria-hidden="true" />
        <div className="page-warm-blob" aria-hidden="true" />
        <div className="page-rose-blob" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            {isLoading ? (
              <>
                <div className="h-10 w-48 bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse mb-2" />
                <div className="h-5 w-32 bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
              </>
            ) : (
              <>
                <h1 className="text-3xl font-semibold text-gray-900 dark:text-white mb-2">
                  {location ? `Stays in ${location}` : 'All Stays'}
                </h1>
                <p className="text-gray-500 dark:text-gray-400">
                  {stays.length} {stays.length === 1 ? 'property' : 'properties'} available
                </p>
              </>
            )}
          </div>

          {/* Filter Bar */}
          {!isLoading && stays.length > 0 && (
            <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-2">
              <button className="px-4 py-2 text-sm font-medium bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-full hover:border-blue-500 dark:hover:border-blue-500 transition-colors whitespace-nowrap">
                Price
              </button>
              <button className="px-4 py-2 text-sm font-medium bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-full hover:border-blue-500 dark:hover:border-blue-500 transition-colors whitespace-nowrap">
                Rating
              </button>
              <button className="px-4 py-2 text-sm font-medium bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-full hover:border-blue-500 dark:hover:border-blue-500 transition-colors whitespace-nowrap">
                Distance
              </button>
              <button className="px-4 py-2 text-sm font-medium bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-full hover:border-blue-500 dark:hover:border-blue-500 transition-colors whitespace-nowrap">
                Amenities
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <StayCardSkeleton key={i} />
              ))}
            </div>
          ) : stays.length === 0 ? (
            <div className="text-center py-16 section-elevated rounded-xl">
              <svg
                className="w-16 h-16 mx-auto text-gray-300 dark:text-slate-600 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No stays found
              </h3>
              <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                {location
                  ? `We couldn't find any properties in ${location}. Try a different location.`
                  : 'No properties available at the moment. Please check back later.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {stays.map((stay) => (
                <StayCard
                  key={stay.id}
                  id={stay.id}
                  name={stay.name}
                  image={stay.image}
                  pricePerNight={stay.pricePerNight}
                  currency={stay.currency}
                  rating={stay.rating}
                  amenities={stay.amenities}
                  distanceFromCenter={stay.distanceFromCenter}
                  city={stay.city}
                  label={stay.label}
                  priceTrend={stay.priceTrend}
                  priceConfidence={stay.priceConfidence}
                  demandSignal={stay.demandSignal}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}

export default function StaysPage() {
  return (
    <Suspense fallback={<StaysResultsSkeleton />}>
      <StaysResults />
    </Suspense>
  );
}
