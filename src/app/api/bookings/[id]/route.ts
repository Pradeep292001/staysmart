import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getBookingById, cancelBooking } from '@/services/booking/bookingService';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized. Please log in.' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const userEmail = session.user?.email || session.user?.id || '';

    if (!id) {
      return NextResponse.json(
        { error: 'Booking ID is required' },
        { status: 400 }
      );
    }

    // Get cancellation reason from request body (optional)
    let cancelReason: string | undefined;
    try {
      const body = await request.json();
      cancelReason = body?.reason;
    } catch {
      // No body provided, that's fine
    }

    // Cancel the booking using the service (with transaction safety)
    const result = await cancelBooking(id, userEmail, cancelReason);

    if (!result.success) {
      const statusCode = result.error === 'Booking not found' ? 404
        : result.error === 'Unauthorized to cancel this booking' ? 403
        : 400;

      return NextResponse.json(
        { error: result.error },
        { status: statusCode }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Booking cancelled successfully',
      booking: result.booking,
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: 'Booking ID is required' },
        { status: 400 }
      );
    }

    const booking = await getBookingById(id);

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    const userEmail = session.user?.email || session.user?.id || '';
    if (booking.userEmail !== userEmail) {
      return NextResponse.json(
        { error: 'Unauthorized to view this booking' },
        { status: 403 }
      );
    }

    return NextResponse.json(booking);
  } catch (error) {
    console.error('Get booking error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
