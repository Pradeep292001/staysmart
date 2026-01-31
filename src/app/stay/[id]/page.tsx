import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import ImageGallery from '@/components/ImageGallery';
import BookingCard from '@/components/BookingCard';
import { getStayByIdSync } from '@/backend/api/stays/route';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function StayPage({ params }: Props) {
  const { id } = await params;
  const stay = getStayByIdSync(id);

  if (!stay) {
    notFound();
  }

  return (
    <>
      <Header />
      <main className="min-h-screen page-background">
        <div className="page-accent-blob" aria-hidden="true" />
        <div className="page-warm-blob" aria-hidden="true" />
        <div className="page-rose-blob" aria-hidden="true" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

          <section className="mb-6 sm:mb-8">
            <ImageGallery images={stay.images} name={stay.name} />
          </section>

          <section className="mb-6 sm:mb-8">
            <h1 className="mb-2 text-xl sm:text-2xl lg:text-3xl font-semibold text-gray-900 dark:text-white">{stay.name}</h1>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mb-3">{stay.address}, {stay.city}</p>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4">
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="font-medium text-gray-900 dark:text-white">{stay.rating}</span>
                <span className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">({stay.reviewCount.toLocaleString()} reviews)</span>
              </div>
              <span className="text-gray-400 dark:text-gray-500 hidden sm:inline">·</span>
              <span className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">{stay.distanceFromCenter} km from center</span>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
            {/* Booking Card - Mobile first (shown at top on mobile) */}
            <div className="lg:hidden">
              <BookingCard
                stayId={stay.id}
                pricePerNight={stay.pricePerNight}
                currency={stay.currency}
                priceConfidence={stay.priceConfidence}
                demandSignal={stay.demandSignal}
              />
            </div>

            <div className="lg:col-span-2 space-y-4 sm:space-y-6">

              <section className="section-elevated rounded-lg p-4 sm:p-6">
                <h2 className="mb-3 sm:mb-4 text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Why this stay</h2>
                <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300">{stay.description}</p>
              </section>

              <section className="section-elevated rounded-lg p-4 sm:p-6">
                <h2 className="mb-3 sm:mb-4 text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">What you'll like</h2>
                <ul className="space-y-2 sm:space-y-3">
                  {stay.highlights.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 sm:gap-3">
                      <svg className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-sm sm:text-base text-gray-700 dark:text-gray-300">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="section-elevated rounded-lg p-4 sm:p-6">
                <h2 className="mb-3 sm:mb-4 text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Honest trade-offs</h2>
                <ul className="space-y-2 sm:space-y-3">
                  {stay.tradeoffs.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 sm:gap-3">
                      <svg className="w-4 h-4 text-gray-400 dark:text-gray-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-sm sm:text-base text-gray-600 dark:text-gray-400">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="section-elevated rounded-lg p-4 sm:p-6">
                <h2 className="mb-3 sm:mb-4 text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Amenities</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                  {stay.amenities.map((amenity) => (
                    <div key={amenity} className="flex items-center gap-2 text-sm sm:text-base text-gray-700 dark:text-gray-300">
                      <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Booking Card - Desktop (sticky sidebar) */}
            <div className="hidden lg:block lg:col-span-1">
              <BookingCard
                stayId={stay.id}
                pricePerNight={stay.pricePerNight}
                currency={stay.currency}
                priceConfidence={stay.priceConfidence}
                demandSignal={stay.demandSignal}
              />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
