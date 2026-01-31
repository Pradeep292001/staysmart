'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import StayCard from '@/components/StayCard';
import StayCardSkeleton from '@/components/StayCardSkeleton';
import { searchStaysSync, SearchResultStay } from '@/backend/api/search/route';

function SearchResultsSkeleton() {
  return (
    <>
      <Header />
      <main className="min-h-screen page-background">
        <div className="page-accent-blob" aria-hidden="true" />
        <div className="page-warm-blob" aria-hidden="true" />
        <div className="page-rose-blob" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="mb-6 sm:mb-8">
            <div className="h-8 sm:h-10 w-48 sm:w-52 bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse mb-2" />
            <div className="h-5 w-32 sm:w-36 bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <StayCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
    </>
  );
}

function SearchResults() {
  const searchParams = useSearchParams();
  const [stays, setStays] = useState<SearchResultStay[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const destination = searchParams.get('destination') || '';
  const intent = searchParams.get('intent') || '';

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      const results = searchStaysSync({ destination, intent });
      setStays(results.slice(0, 8));
      setIsLoading(false);
    }, 150);
    return () => clearTimeout(timer);
  }, [destination, intent]);

  return (
    <>
      <Header />
      <main className="min-h-screen page-background">
        <div className="page-accent-blob" aria-hidden="true" />
        <div className="page-warm-blob" aria-hidden="true" />
        <div className="page-rose-blob" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="mb-6 sm:mb-8">
            {isLoading ? (
              <>
                <div className="h-8 sm:h-10 w-48 sm:w-52 bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse mb-2" />
                <div className="h-5 w-32 sm:w-36 bg-gray-200/60 dark:bg-slate-700/60 rounded animate-pulse" />
              </>
            ) : (
              <>
                <h1 className="mb-2 text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-white">
                  {destination ? `Stays in ${destination}` : 'All Stays'}
                </h1>
                <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
                  {stays.length} {stays.length === 1 ? 'property' : 'properties'} found
                  {intent && ` for "${intent}"`}
                </p>
              </>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <StayCardSkeleton key={i} />
              ))}
            </div>
          ) : stays.length === 0 ? (
            <div className="text-center py-10 sm:py-12 section-elevated rounded-lg">
              <p className="text-gray-500 dark:text-gray-400">No stays found. Try a different search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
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

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchResultsSkeleton />}>
      <SearchResults />
    </Suspense>
  );
}
