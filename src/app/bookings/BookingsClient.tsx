'use client';

import { useState } from 'react';
import Link from 'next/link';
import { TopNav, CategoryNav } from '@/components/navigation';
import type { Session } from 'next-auth';

// Unified booking type that works with both Prisma Booking and MockBooking
interface BookingData {
  id: string;
  orderId: string;
  propertyId?: string | null;
  stayId: string;
  stayName: string;
  stayImage: string;
  stayCity: string;
  userId: string;
  userEmail: string;
  checkIn: Date | string;
  checkOut: Date | string;
  guests: number;
  rooms: number;
  pricePerNight: number | { toNumber?: () => number };
  nights: number;
  subtotal: number | { toNumber?: () => number };
  taxes: number | { toNumber?: () => number };
  total: number | { toNumber?: () => number };
  currency: string;
  status: string;
  paymentId?: string | null;
  paymentMethod?: string | null;
  paidAt?: Date | string | null;
  cancelledAt?: Date | string | null;
  cancelReason?: string | null;
  refundAmount?: number | { toNumber?: () => number } | null;
  refundedAt?: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

interface BookingsClientProps {
  session: Session;
  bookings: BookingData[];
}

export default function BookingsClient({ session, bookings: initialBookings }: BookingsClientProps) {
  // Ensure bookings is always an array
  const [bookings, setBookings] = useState<BookingData[]>(initialBookings || []);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleCancelClick = (booking: BookingData) => {
    if (!booking) return;
    setSelectedBooking(booking);
    setShowConfirmDialog(true);
    setError(null);
    setSuccessMessage(null);
  };

  const handleConfirmCancel = async () => {
    if (!selectedBooking?.id) return;

    setCancellingId(selectedBooking.id);
    setError(null);

    try {
      const response = await fetch(`/api/bookings/${selectedBooking.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data?.error || 'Failed to cancel booking');
        setCancellingId(null);
        return;
      }

      // Update local state to reflect the cancelled booking
      setBookings(prevBookings =>
        (prevBookings || []).map(booking =>
          booking?.id === selectedBooking.id
            ? { ...booking, status: 'CANCELLED', cancelledAt: new Date() }
            : booking
        )
      );

      // Show success message
      setSuccessMessage(`Booking for ${selectedBooking?.stayName || 'this property'} has been cancelled successfully.`);

      // Close the dialog
      setShowConfirmDialog(false);
      setSelectedBooking(null);

      // Clear success message after 5 seconds
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleCloseDialog = () => {
    setShowConfirmDialog(false);
    setSelectedBooking(null);
    setError(null);
  };

  const getStatusColor = (status: string | undefined | null) => {
    switch (status) {
      case 'CONFIRMED':
        return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
      case 'PENDING':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400';
      case 'CANCELLED':
        return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
      case 'COMPLETED':
        return 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300';
      case 'REFUNDED':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400';
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400';
    }
  };

  const formatStatus = (status: string | undefined | null) => {
    if (!status) return 'Unknown';
    return status.charAt(0) + status.slice(1).toLowerCase();
  };

  const formatDate = (date: Date | string | undefined | null) => {
    if (!date) return 'N/A';
    try {
      const d = typeof date === 'string' ? new Date(date) : date;
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatCurrency = (amount: number | string | { toNumber?: () => number } | null | undefined, currency: string = '₹') => {
    if (amount === null || amount === undefined) return `${currency}0`;
    let num: number;
    if (typeof amount === 'string') {
      num = parseFloat(amount);
    } else if (typeof amount === 'object' && amount.toNumber) {
      // Handle Prisma Decimal type
      num = amount.toNumber();
    } else {
      num = amount as number;
    }
    return `${currency}${num.toLocaleString()}`;
  };

  // Safe array for mapping
  const safeBookings = Array.isArray(bookings) ? bookings : [];

  return (
    <>
      <TopNav />
      <CategoryNav />
      <main className="min-h-screen page-background">
        <div className="page-accent-blob" aria-hidden="true" />
        <div className="page-warm-blob" aria-hidden="true" />
        <div className="page-rose-blob" aria-hidden="true" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-white mb-2">
            My Bookings
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mb-8">
            {safeBookings.length > 0
              ? `You have ${safeBookings.length} booking${safeBookings.length === 1 ? '' : 's'}`
              : 'Manage your reservations'}
          </p>

          {/* Success Message */}
          {successMessage && (
            <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-xl flex items-center gap-3">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>{successMessage}</span>
              <button
                onClick={() => setSuccessMessage(null)}
                className="ml-auto text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}

          {safeBookings.length === 0 ? (
            /* Empty State */
            <div className="section-elevated rounded-2xl p-8 sm:p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-gray-100 dark:bg-slate-700 flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-gray-400 dark:text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                No bookings yet
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">
                When you book a stay, your reservations will appear here.
              </p>
              <Link
                href="/stays"
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                Find a stay
              </Link>
            </div>
          ) : (
            /* Bookings List */
            <div className="space-y-4">
              {safeBookings.map((booking, index) => {
                // Skip invalid bookings
                if (!booking) return null;

                return (
                  <div
                    key={booking.id ?? index}
                    className="section-elevated rounded-2xl overflow-hidden"
                  >
                    <div className="flex flex-col sm:flex-row">
                      {/* Image */}
                      <div className="sm:w-48 h-40 sm:h-auto flex-shrink-0">
                        <img
                          src={booking.stayImage || '/placeholder-hotel.jpg'}
                          alt={booking.stayName || 'Hotel'}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Details */}
                      <div className="flex-1 p-4 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">
                              {booking.stayName || 'Unknown Property'}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {booking.stayCity || 'Unknown Location'}
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                              booking.status
                            )}`}
                          >
                            {formatStatus(booking.status)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mb-4">
                          <div>
                            <p className="text-gray-500 dark:text-gray-400">Check-in</p>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {formatDate(booking.checkIn)}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500 dark:text-gray-400">Check-out</p>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {formatDate(booking.checkOut)}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500 dark:text-gray-400">Guests</p>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {booking.guests ?? 0} {(booking.guests ?? 0) === 1 ? 'guest' : 'guests'}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500 dark:text-gray-400">Total</p>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {formatCurrency(booking.total, booking.currency)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-slate-700">
                          <p className="text-xs text-gray-400 dark:text-gray-500">
                            Booking ID: {booking.orderId || 'N/A'}
                          </p>
                          <div className="flex items-center gap-4">
                            {booking.status === 'CONFIRMED' && (
                              <button
                                onClick={() => handleCancelClick(booking)}
                                disabled={cancellingId === booking.id}
                                className="text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                              </button>
                            )}
                            <Link
                              href={`/stay/${booking.stayId || ''}`}
                              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              View property
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Cancel Confirmation Dialog */}
      {showConfirmDialog && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={handleCloseDialog}
          />

          {/* Dialog */}
          <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Cancel Booking?
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              Are you sure you want to cancel your booking at{' '}
              <span className="font-medium text-gray-700 dark:text-gray-200">
                {selectedBooking.stayName || 'this property'}
              </span>
              ?
            </p>

            <div className="bg-gray-50 dark:bg-slate-700/50 rounded-xl p-4 mb-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Check-in</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {formatDate(selectedBooking.checkIn)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Check-out</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {formatDate(selectedBooking.checkOut)}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-500 dark:text-gray-400">Total Amount</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(selectedBooking.total, selectedBooking.currency)}
                  </p>
                </div>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-sm rounded-lg">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleCloseDialog}
                className="flex-1 px-4 py-3 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
              >
                Keep Booking
              </button>
              <button
                onClick={handleConfirmCancel}
                disabled={cancellingId !== null}
                className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-medium rounded-xl transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {cancellingId !== null ? (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>Cancelling...</span>
                  </>
                ) : (
                  'Yes, Cancel'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
