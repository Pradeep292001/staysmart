import { prisma, BookingStatus } from '@/lib/prisma';
import type { Booking } from '@prisma/client';
import { Prisma } from '@prisma/client';
import {
  getMockBookings,
  getMockBookingById,
  cancelMockBooking,
  createMockBooking,
  type MockBooking,
} from '@/lib/mockData';

// ============================================
// TYPES
// ============================================
export interface CreateBookingInput {
  propertyId?: string;
  stayId: string;
  stayName: string;
  stayImage: string;
  stayCity: string;
  userId: string;
  userEmail: string;
  checkIn: Date;
  checkOut: Date;
  guests: number;
  rooms?: number;
  pricePerNight: number;
  nights: number;
  subtotal: number;
  taxes: number;
  total: number;
  currency?: string;
}

export interface CancelBookingResult {
  success: boolean;
  booking?: Booking | MockBooking;
  error?: string;
}

// Flag to track if we should use mock data
let useMockData = false;

// ============================================
// HELPER: Check database and set mock mode
// ============================================
async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    useMockData = false;
    return true;
  } catch {
    console.warn('Database unavailable, using mock data');
    useMockData = true;
    return false;
  }
}

// ============================================
// BOOKING QUERIES
// ============================================

/**
 * Get all bookings for a user
 */
export async function getUserBookings(userEmail: string): Promise<(Booking | MockBooking)[]> {
  await checkDatabaseConnection();

  if (useMockData) {
    return getMockBookings(userEmail);
  }

  try {
    return await prisma.booking.findMany({
      where: { userEmail },
      orderBy: { createdAt: 'desc' },
    });
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    // Fallback to mock data on error
    return getMockBookings(userEmail);
  }
}

/**
 * Get a single booking by ID
 */
export async function getBookingById(id: string): Promise<Booking | MockBooking | null> {
  await checkDatabaseConnection();

  if (useMockData) {
    return getMockBookingById(id);
  }

  try {
    return await prisma.booking.findUnique({
      where: { id },
    });
  } catch (error) {
    console.error('Error fetching booking:', error);
    return getMockBookingById(id);
  }
}

/**
 * Get booking by order ID
 */
export async function getBookingByOrderId(orderId: string): Promise<Booking | null> {
  await checkDatabaseConnection();

  if (useMockData) {
    return null; // Mock doesn't support this yet
  }

  try {
    return await prisma.booking.findUnique({
      where: { orderId },
    });
  } catch (error) {
    console.error('Error fetching booking by order ID:', error);
    return null;
  }
}

// ============================================
// BOOKING MUTATIONS
// ============================================

/**
 * Create a new booking with transaction safety
 */
export async function createBooking(input: CreateBookingInput): Promise<Booking | MockBooking> {
  await checkDatabaseConnection();

  if (useMockData) {
    return createMockBooking({
      propertyId: input.propertyId,
      stayId: input.stayId,
      stayName: input.stayName,
      stayImage: input.stayImage,
      stayCity: input.stayCity,
      userId: input.userId,
      userEmail: input.userEmail,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests: input.guests,
      rooms: input.rooms,
      pricePerNight: input.pricePerNight,
      nights: input.nights,
      subtotal: input.subtotal,
      taxes: input.taxes,
      total: input.total,
      currency: input.currency,
    });
  }

  const orderId = `SS${Date.now().toString().slice(-10)}`;

  return await prisma.$transaction(async (tx) => {
    // Create the booking
    const booking = await tx.booking.create({
      data: {
        orderId,
        propertyId: input.propertyId,
        stayId: input.stayId,
        stayName: input.stayName,
        stayImage: input.stayImage,
        stayCity: input.stayCity,
        userId: input.userId,
        userEmail: input.userEmail,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        guests: input.guests,
        rooms: input.rooms ?? 1,
        pricePerNight: input.pricePerNight,
        nights: input.nights,
        subtotal: input.subtotal,
        taxes: input.taxes,
        total: input.total,
        currency: input.currency ?? 'INR',
        status: BookingStatus.CONFIRMED,
      },
    });

    return booking;
  }, {
    maxWait: 5000,
    timeout: 10000,
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  });
}

/**
 * Cancel a booking with transaction safety
 */
export async function cancelBooking(
  bookingId: string,
  userEmail: string,
  reason?: string
): Promise<CancelBookingResult> {
  await checkDatabaseConnection();

  if (useMockData) {
    return cancelMockBooking(bookingId, userEmail, reason);
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Get the booking with a lock
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
      });

      if (!booking) {
        return { success: false, error: 'Booking not found' };
      }

      // Verify ownership
      if (booking.userEmail !== userEmail) {
        return { success: false, error: 'Unauthorized to cancel this booking' };
      }

      // Check if cancellable
      if (booking.status !== BookingStatus.CONFIRMED) {
        return {
          success: false,
          error: `Cannot cancel booking with status: ${booking.status}`
        };
      }

      // Update the booking status
      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
          cancelReason: reason ?? 'Cancelled by user',
        },
      });

      return { success: true, booking: updatedBooking };
    }, {
      maxWait: 5000,
      timeout: 10000,
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });

    return result;
  } catch (error) {
    console.error('Error cancelling booking:', error);
    // Try mock data as fallback
    return cancelMockBooking(bookingId, userEmail, reason);
  }
}

/**
 * Update booking status
 */
export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus
): Promise<Booking | null> {
  await checkDatabaseConnection();

  if (useMockData) {
    return null; // Mock doesn't support this
  }

  try {
    return await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status,
        ...(status === BookingStatus.CANCELLED && { cancelledAt: new Date() }),
        ...(status === BookingStatus.COMPLETED && { checkOut: new Date() }),
      },
    });
  } catch (error) {
    console.error('Error updating booking status:', error);
    return null;
  }
}

/**
 * Mark booking as paid
 */
export async function markBookingAsPaid(
  bookingId: string,
  paymentId: string,
  paymentMethod: string
): Promise<Booking | null> {
  await checkDatabaseConnection();

  if (useMockData) {
    return null; // Mock doesn't support this
  }

  try {
    return await prisma.booking.update({
      where: { id: bookingId },
      data: {
        paymentId,
        paymentMethod,
        paidAt: new Date(),
        status: BookingStatus.CONFIRMED,
      },
    });
  } catch (error) {
    console.error('Error marking booking as paid:', error);
    return null;
  }
}

/**
 * Process refund for a cancelled booking
 */
export async function processRefund(
  bookingId: string,
  refundAmount: number
): Promise<Booking | null> {
  await checkDatabaseConnection();

  if (useMockData) {
    return null; // Mock doesn't support this
  }

  try {
    return await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.REFUNDED,
        refundAmount,
        refundedAt: new Date(),
      },
    });
  } catch (error) {
    console.error('Error processing refund:', error);
    return null;
  }
}

// ============================================
// ADMIN QUERIES
// ============================================

/**
 * Get all bookings (admin)
 */
export async function getAllBookings(options?: {
  status?: BookingStatus;
  limit?: number;
  offset?: number;
}): Promise<Booking[]> {
  await checkDatabaseConnection();

  if (useMockData) {
    return []; // Mock doesn't support admin queries
  }

  try {
    return await prisma.booking.findMany({
      where: options?.status ? { status: options.status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: options?.limit ?? 50,
      skip: options?.offset ?? 0,
    });
  } catch (error) {
    console.error('Error fetching all bookings:', error);
    return [];
  }
}

/**
 * Get booking statistics
 */
export async function getBookingStats() {
  await checkDatabaseConnection();

  if (useMockData) {
    return { total: 0, confirmed: 0, cancelled: 0, completed: 0 };
  }

  try {
    const [total, confirmed, cancelled, completed] = await Promise.all([
      prisma.booking.count(),
      prisma.booking.count({ where: { status: BookingStatus.CONFIRMED } }),
      prisma.booking.count({ where: { status: BookingStatus.CANCELLED } }),
      prisma.booking.count({ where: { status: BookingStatus.COMPLETED } }),
    ]);

    return { total, confirmed, cancelled, completed };
  } catch (error) {
    console.error('Error fetching booking stats:', error);
    return { total: 0, confirmed: 0, cancelled: 0, completed: 0 };
  }
}
