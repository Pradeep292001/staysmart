'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { TopNav, CategoryNav } from '@/components/navigation';
import { getStayByIdSync } from '@/backend/api/stays/route';
import type { Session } from 'next-auth';

interface PaymentClientProps {
  session: Session;
}

function PaymentForm({ session }: PaymentClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const stayId = searchParams.get('stayId') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const guests = searchParams.get('guests') || '2';

  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const stay = stayId ? getStayByIdSync(stayId) : null;

  // Calculate nights
  const calculateNights = () => {
    if (!checkIn || !checkOut) return 3;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 3;
  };

  const nights = calculateNights();
  const subtotal = stay ? stay.pricePerNight * nights : 0;
  const taxes = Math.round(subtotal * 0.18);
  const total = subtotal + taxes;

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\D/g, '').slice(0, 16);
    const parts = [];
    for (let i = 0; i < v.length; i += 4) {
      parts.push(v.slice(i, i + 4));
    }
    return parts.join(' ');
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 2) {
      return v.slice(0, 2) + '/' + v.slice(2);
    }
    return v;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    // Simulate payment processing
    await new Promise((resolve) => setTimeout(resolve, 2000));

    setIsProcessing(false);
    setIsComplete(true);
  };

  if (!stay) {
    return (
      <>
        <TopNav />
        <CategoryNav />
        <main className="min-h-screen page-background flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Stay not found
            </h1>
            <Link href="/stays" className="text-blue-600 dark:text-blue-400 hover:underline">
              Browse all stays
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (isComplete) {
    return (
      <>
        <TopNav />
        <CategoryNav />
        <main className="min-h-screen page-background">
          <div className="page-accent-blob" aria-hidden="true" />
          <div className="page-warm-blob" aria-hidden="true" />
          <div className="max-w-2xl mx-auto px-4 py-16 text-center">
            <div className="section-elevated rounded-2xl p-8">
              <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                Booking Confirmed!
              </h1>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Your reservation at {stay.name} has been confirmed.
              </p>
              <div className="bg-gray-50 dark:bg-slate-700/50 rounded-xl p-4 mb-6 text-left">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-medium">Confirmation #:</span> SS{Date.now().toString().slice(-8)}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-medium">Check-in:</span> {checkIn}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-medium">Check-out:</span> {checkOut}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-medium">Guests:</span> {guests}
                </p>
              </div>
              <Link
                href="/"
                className="inline-block px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <TopNav />
      <CategoryNav />
      <main className="min-h-screen page-background">
        <div className="page-accent-blob" aria-hidden="true" />
        <div className="page-warm-blob" aria-hidden="true" />
        <div className="page-rose-blob" aria-hidden="true" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-white mb-8">
            Complete your booking
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Payment Form */}
            <div className="lg:col-span-2">
              <div className="section-elevated rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                  Payment Details
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="John Doe"
                      required
                      className="w-full h-11 px-4 border border-gray-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">
                      Card Number
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder="1234 5678 9012 3456"
                      required
                      maxLength={19}
                      className="w-full h-11 px-4 border border-gray-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">
                        Expiry Date
                      </label>
                      <input
                        type="text"
                        value={expiry}
                        onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                        placeholder="MM/YY"
                        required
                        maxLength={5}
                        className="w-full h-11 px-4 border border-gray-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5">
                        CVV
                      </label>
                      <input
                        type="text"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                        placeholder="123"
                        required
                        maxLength={3}
                        className="w-full h-11 px-4 border border-gray-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 font-mono"
                      />
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="w-full h-12 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      {isProcessing ? (
                        <>
                          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <span>Processing...</span>
                        </>
                      ) : (
                        `Confirm Payment · ${stay.currency}${total.toLocaleString()}`
                      )}
                    </button>
                  </div>

                  <p className="text-center text-xs text-gray-400 dark:text-gray-500">
                    This is a demo. No actual payment will be processed.
                  </p>
                </form>
              </div>
            </div>

            {/* Booking Summary */}
            <div className="lg:col-span-1">
              <div className="section-elevated rounded-2xl p-6 lg:sticky lg:top-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Booking Summary
                </h2>

                {/* Stay Info */}
                <div className="flex gap-4 pb-4 border-b border-gray-100 dark:border-slate-700">
                  <img
                    src={stay.images[0]}
                    alt={stay.name}
                    className="w-20 h-20 rounded-lg object-cover"
                  />
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white text-sm">
                      {stay.name}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {stay.city}
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      <svg className="w-3 h-3 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span className="text-xs text-gray-600 dark:text-gray-300">{stay.rating}</span>
                    </div>
                  </div>
                </div>

                {/* Trip Details */}
                <div className="py-4 border-b border-gray-100 dark:border-slate-700 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Check-in</span>
                    <span className="text-gray-900 dark:text-white">{checkIn || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Check-out</span>
                    <span className="text-gray-900 dark:text-white">{checkOut || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Guests</span>
                    <span className="text-gray-900 dark:text-white">{guests}</span>
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="py-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">
                      {stay.currency}{stay.pricePerNight.toLocaleString()} × {nights} nights
                    </span>
                    <span className="text-gray-900 dark:text-white">
                      {stay.currency}{subtotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">Taxes & fees</span>
                    <span className="text-gray-900 dark:text-white">
                      {stay.currency}{taxes.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold pt-2 border-t border-gray-100 dark:border-slate-700">
                    <span className="text-gray-900 dark:text-white">Total</span>
                    <span className="text-gray-900 dark:text-white">
                      {stay.currency}{total.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Guest Info */}
                <div className="pt-4 border-t border-gray-100 dark:border-slate-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Booking as</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {session.user?.name || session.user?.email}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

export default function PaymentClient({ session }: PaymentClientProps) {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    }>
      <PaymentForm session={session} />
    </Suspense>
  );
}
