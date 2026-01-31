export interface Booking {
  id: number;
  orderId: string;
  stayId: string;
  stayName: string;
  stayImage: string;
  stayCity: string;
  userId: string;
  userEmail: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
  pricePerNight: number;
  nights: number;
  subtotal: number;
  taxes: number;
  total: number;
  currency: string;
  status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed';
  createdAt: Date;
  updatedAt: Date;
}

// Use global to persist data across hot reloads in development
declare global {
  // eslint-disable-next-line no-var
  var bookingsStore: Booking[] | undefined;
  // eslint-disable-next-line no-var
  var bookingIdCounter: number | undefined;
}

// Initialize the store
if (!global.bookingsStore) {
  global.bookingsStore = [];
}

if (!global.bookingIdCounter) {
  global.bookingIdCounter = 0;
}

const bookingsStore = global.bookingsStore;

export function getUserBookings(userEmail: string): Booking[] {
  return bookingsStore
    .filter((booking) => booking.userEmail === userEmail)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getAllBookings(): Booking[] {
  return [...bookingsStore];
}

export function getBookingById(id: number): Booking | null {
  return bookingsStore.find((booking) => booking.id === id) || null;
}

export function createBooking(booking: Omit<Booking, 'id' | 'orderId' | 'createdAt' | 'updatedAt'>): Booking {
  global.bookingIdCounter = (global.bookingIdCounter || 0) + 1;
  const timestamp = Date.now();
  const now = new Date();
  const newBooking: Booking = {
    ...booking,
    id: global.bookingIdCounter,
    orderId: `SS${timestamp.toString().slice(-8)}${global.bookingIdCounter}`,
    createdAt: now,
    updatedAt: now,
  };
  bookingsStore.push(newBooking);
  return newBooking;
}

export function updateBookingStatus(id: number, status: Booking['status']): Booking | null {
  const booking = bookingsStore.find((b) => b.id === id);
  if (booking) {
    booking.status = status;
    booking.updatedAt = new Date();
    return { ...booking };
  }
  return null;
}

export function cancelBooking(id: number, userEmail: string): Booking | null {
  const booking = bookingsStore.find((b) => b.id === id);
  if (!booking) {
    return null;
  }

  if (booking.userEmail !== userEmail) {
    return null;
  }

  if (booking.status !== 'Confirmed') {
    return null;
  }

  booking.status = 'Cancelled';
  booking.updatedAt = new Date();
  return { ...booking };
}

// Add sample bookings for a user
export function addSampleBookingsForUser(userEmail: string): void {
  // Check if user already has bookings
  const existingBookings = bookingsStore.filter(b => b.userEmail === userEmail);
  if (existingBookings.length > 0) {
    return;
  }

  const sampleBookings: Omit<Booking, 'id' | 'orderId' | 'createdAt' | 'updatedAt'>[] = [
    {
      stayId: '1',
      stayName: 'The Oberoi Grand',
      stayImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400',
      stayCity: 'Delhi',
      userId: userEmail,
      userEmail: userEmail,
      checkIn: '2026-02-15',
      checkOut: '2026-02-18',
      guests: 2,
      rooms: 1,
      pricePerNight: 8500,
      nights: 3,
      subtotal: 25500,
      taxes: 4590,
      total: 30090,
      currency: '₹',
      status: 'Confirmed',
    },
    {
      stayId: '5',
      stayName: 'Taj Lands End',
      stayImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400',
      stayCity: 'Mumbai',
      userId: userEmail,
      userEmail: userEmail,
      checkIn: '2026-01-10',
      checkOut: '2026-01-12',
      guests: 1,
      rooms: 1,
      pricePerNight: 7200,
      nights: 2,
      subtotal: 14400,
      taxes: 2592,
      total: 16992,
      currency: '₹',
      status: 'Completed',
    },
  ];

  sampleBookings.forEach((booking) => createBooking(booking));
}
