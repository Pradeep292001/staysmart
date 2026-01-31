// Mock data for development when PostgreSQL is not available
// This allows the app to run and be tested without a database connection

export interface MockBooking {
  id: string;
  orderId: string;
  propertyId: string | null;
  stayId: string;
  stayName: string;
  stayImage: string;
  stayCity: string;
  userId: string;
  userEmail: string;
  checkIn: Date;
  checkOut: Date;
  guests: number;
  rooms: number;
  pricePerNight: number;
  nights: number;
  subtotal: number;
  taxes: number;
  total: number;
  currency: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'REFUNDED' | 'NO_SHOW';
  paymentId: string | null;
  paymentMethod: string | null;
  paidAt: Date | null;
  cancelledAt: Date | null;
  cancelReason: string | null;
  refundAmount: number | null;
  refundedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// Use global to persist data across hot reloads in development
const globalForMock = globalThis as unknown as {
  mockBookings: MockBooking[];
};

// Initialize mock bookings
if (!globalForMock.mockBookings) {
  globalForMock.mockBookings = [
    {
      id: 'mock-booking-1',
      orderId: 'SS1234567890',
      propertyId: 'property-1',
      stayId: 'stay-1',
      stayName: 'Grand Palace Hotel',
      stayImage: '/placeholder-hotel.jpg',
      stayCity: 'Mumbai',
      userId: 'user-1',
      userEmail: 'test@example.com',
      checkIn: new Date('2025-02-15'),
      checkOut: new Date('2025-02-18'),
      guests: 2,
      rooms: 1,
      pricePerNight: 4500,
      nights: 3,
      subtotal: 13500,
      taxes: 2430,
      total: 15930,
      currency: 'INR',
      status: 'CONFIRMED',
      paymentId: 'pay_12345',
      paymentMethod: 'card',
      paidAt: new Date('2025-01-25'),
      cancelledAt: null,
      cancelReason: null,
      refundAmount: null,
      refundedAt: null,
      createdAt: new Date('2025-01-25'),
      updatedAt: new Date('2025-01-25'),
    },
    {
      id: 'mock-booking-2',
      orderId: 'SS0987654321',
      propertyId: 'property-2',
      stayId: 'stay-2',
      stayName: 'Seaside Resort',
      stayImage: '/placeholder-hotel.jpg',
      stayCity: 'Goa',
      userId: 'user-1',
      userEmail: 'test@example.com',
      checkIn: new Date('2025-03-10'),
      checkOut: new Date('2025-03-14'),
      guests: 4,
      rooms: 2,
      pricePerNight: 7500,
      nights: 4,
      subtotal: 30000,
      taxes: 5400,
      total: 35400,
      currency: 'INR',
      status: 'CONFIRMED',
      paymentId: 'pay_67890',
      paymentMethod: 'upi',
      paidAt: new Date('2025-01-28'),
      cancelledAt: null,
      cancelReason: null,
      refundAmount: null,
      refundedAt: null,
      createdAt: new Date('2025-01-28'),
      updatedAt: new Date('2025-01-28'),
    },
    {
      id: 'mock-booking-3',
      orderId: 'SS1122334455',
      propertyId: 'property-3',
      stayId: 'stay-3',
      stayName: 'Mountain View Lodge',
      stayImage: '/placeholder-hotel.jpg',
      stayCity: 'Manali',
      userId: 'user-1',
      userEmail: 'test@example.com',
      checkIn: new Date('2025-01-05'),
      checkOut: new Date('2025-01-08'),
      guests: 2,
      rooms: 1,
      pricePerNight: 3500,
      nights: 3,
      subtotal: 10500,
      taxes: 1890,
      total: 12390,
      currency: 'INR',
      status: 'COMPLETED',
      paymentId: 'pay_11111',
      paymentMethod: 'card',
      paidAt: new Date('2024-12-20'),
      cancelledAt: null,
      cancelReason: null,
      refundAmount: null,
      refundedAt: null,
      createdAt: new Date('2024-12-20'),
      updatedAt: new Date('2025-01-08'),
    },
  ];
}

export const mockBookings = globalForMock.mockBookings;

// Mock CRUD operations
export function getMockBookings(userEmail: string): MockBooking[] {
  // In development, return all bookings mapped to the current user
  // This ensures mock data works regardless of logged-in user
  if (process.env.NODE_ENV === 'development') {
    return mockBookings.map(b => ({ ...b, userEmail }));
  }
  return mockBookings.filter(b => b.userEmail === userEmail);
}

export function getMockBookingById(id: string): MockBooking | null {
  return mockBookings.find(b => b.id === id) || null;
}

export function cancelMockBooking(
  bookingId: string,
  userEmail: string,
  reason?: string
): { success: boolean; booking?: MockBooking; error?: string } {
  const bookingIndex = mockBookings.findIndex(b => b.id === bookingId);

  if (bookingIndex === -1) {
    return { success: false, error: 'Booking not found' };
  }

  const booking = mockBookings[bookingIndex];

  // In development, allow any logged-in user to cancel mock bookings
  if (process.env.NODE_ENV !== 'development' && booking.userEmail !== userEmail) {
    return { success: false, error: 'Unauthorized to cancel this booking' };
  }

  if (booking.status !== 'CONFIRMED') {
    return { success: false, error: `Cannot cancel booking with status: ${booking.status}` };
  }

  // Update the booking
  mockBookings[bookingIndex] = {
    ...booking,
    status: 'CANCELLED',
    cancelledAt: new Date(),
    cancelReason: reason || 'Cancelled by user',
    updatedAt: new Date(),
  };

  return { success: true, booking: mockBookings[bookingIndex] };
}

export function createMockBooking(data: Partial<MockBooking>): MockBooking {
  const newBooking: MockBooking = {
    id: `mock-booking-${Date.now()}`,
    orderId: `SS${Date.now().toString().slice(-10)}`,
    propertyId: data.propertyId || null,
    stayId: data.stayId || '',
    stayName: data.stayName || 'Unknown Property',
    stayImage: data.stayImage || '/placeholder-hotel.jpg',
    stayCity: data.stayCity || 'Unknown',
    userId: data.userId || '',
    userEmail: data.userEmail || '',
    checkIn: data.checkIn || new Date(),
    checkOut: data.checkOut || new Date(),
    guests: data.guests || 1,
    rooms: data.rooms || 1,
    pricePerNight: data.pricePerNight || 0,
    nights: data.nights || 1,
    subtotal: data.subtotal || 0,
    taxes: data.taxes || 0,
    total: data.total || 0,
    currency: data.currency || 'INR',
    status: 'CONFIRMED',
    paymentId: null,
    paymentMethod: null,
    paidAt: null,
    cancelledAt: null,
    cancelReason: null,
    refundAmount: null,
    refundedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  mockBookings.push(newBooking);
  return newBooking;
}
