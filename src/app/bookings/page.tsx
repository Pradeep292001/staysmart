import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getUserBookings } from '@/services/booking/bookingService';
import BookingsClient from './BookingsClient';

export default async function BookingsPage() {
  const session = await auth();

  if (!session) {
    redirect('/login');
  }

  const userEmail = session.user?.email || session.user?.id || '';

  // Fetch bookings from PostgreSQL (or mock data if DB unavailable)
  const bookings = await getUserBookings(userEmail);

  // Ensure bookings is always an array and cast to any for flexibility
  // The BookingsClient component handles both Prisma Booking and MockBooking types
  const safeBookings = Array.isArray(bookings) ? bookings : [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <BookingsClient session={session} bookings={safeBookings as any} />;
}
