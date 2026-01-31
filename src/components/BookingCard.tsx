'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import DemandSignalBadge from './DemandSignalBadge';
import type { DemandSignal } from '@/backend/api/signals/trust';

interface BookingCardProps {
  stayId: string;
  pricePerNight: number;
  currency: string;
  priceConfidence: string;
  demandSignal: DemandSignal;
}

export default function BookingCard({
  stayId,
  pricePerNight,
  currency,
  priceConfidence,
  demandSignal,
}: BookingCardProps) {
  const { data: session } = useSession();
  const router = useRouter();

  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(2);

  // Calculate nights based on dates
  const calculateNights = () => {
    if (!checkIn || !checkOut) return 3; // Default
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 3;
  };

  const nights = calculateNights();
  const subtotal = pricePerNight * nights;
  const taxes = Math.round(subtotal * 0.18);
  const total = subtotal + taxes;

  const handleReserve = () => {
    const params = new URLSearchParams({
      stayId,
      checkIn: checkIn || new Date().toISOString().split('T')[0],
      checkOut: checkOut || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      guests: guests.toString(),
    });

    const paymentUrl = `/payment?${params.toString()}`;

    if (session) {
      router.push(paymentUrl);
    } else {
      const callbackUrl = encodeURIComponent(paymentUrl);
      router.push(`/login?callbackUrl=${callbackUrl}`);
    }
  };

  return (
    <div className="section-elevated rounded-lg p-4 sm:p-6 lg:sticky lg:top-6">
      <div className="mb-4">
        <div className="mb-2">
          <span className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            {currency}{pricePerNight.toLocaleString()}
          </span>
          <span className="text-gray-500 dark:text-gray-400 ml-1 text-sm">/night</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs px-2 py-1 rounded ${
            priceConfidence === 'Good deal' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' :
            priceConfidence === 'High for area' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400' :
            'bg-gray-50 dark:bg-slate-700 text-gray-600 dark:text-gray-300'
          }`}>
            {priceConfidence}
          </span>
          <DemandSignalBadge signal={demandSignal} />
        </div>
      </div>

      <div className="space-y-3 mb-4 sm:mb-6">
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <div>
            <label className="block text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-1">Check-in</label>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-2 sm:px-3 py-2 border border-gray-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-1">Check-out</label>
            <input
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              min={checkIn || new Date().toISOString().split('T')[0]}
              className="w-full px-2 sm:px-3 py-2 border border-gray-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-1">Guests</label>
          <select
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="w-full px-2 sm:px-3 py-2 border border-gray-200 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n} {n === 1 ? 'guest' : 'guests'}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="border-t border-gray-100 dark:border-slate-700 pt-4 mb-4 sm:mb-6">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">{currency}{pricePerNight.toLocaleString()} × {nights} nights</span>
            <span className="text-gray-900 dark:text-white">{currency}{subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Taxes & fees</span>
            <span className="text-gray-900 dark:text-white">{currency}{taxes.toLocaleString()}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-gray-100 dark:border-slate-700 font-semibold">
            <span className="text-gray-900 dark:text-white">Total</span>
            <span className="text-gray-900 dark:text-white">{currency}{total.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <button
        onClick={handleReserve}
        className="w-full py-3 bg-blue-600 dark:bg-blue-500 text-white font-medium rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
      >
        Reserve
      </button>
      <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-2">You won't be charged yet</p>
    </div>
  );
}
