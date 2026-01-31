import { NextRequest, NextResponse } from 'next/server';
import { sendEmailOtp, sendMobileOtp } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, identifier } = body;

    if (!type || !identifier) {
      return NextResponse.json(
        { error: 'Missing type or identifier' },
        { status: 400 }
      );
    }

    if (type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(identifier)) {
        return NextResponse.json(
          { error: 'Invalid email format' },
          { status: 400 }
        );
      }

      const result = await sendEmailOtp(identifier);

      if (result.success) {
        // In development, return OTP for testing
        const isDev = process.env.NODE_ENV === 'development';
        return NextResponse.json({
          success: true,
          message: 'OTP sent to email',
          ...(isDev && { otp: result.otp }), // Only in dev mode
        });
      }
    }

    if (type === 'phone') {
      const phoneRegex = /^[+]?[\d\s-]{10,}$/;
      if (!phoneRegex.test(identifier)) {
        return NextResponse.json(
          { error: 'Invalid phone number format' },
          { status: 400 }
        );
      }

      const result = await sendMobileOtp(identifier);

      if (result.success) {
        // In development, return OTP for testing
        const isDev = process.env.NODE_ENV === 'development';
        return NextResponse.json({
          success: true,
          message: 'OTP sent to phone',
          ...(isDev && { otp: result.otp }), // Only in dev mode
        });
      }
    }

    return NextResponse.json(
      { error: 'Invalid type. Use "email" or "phone"' },
      { status: 400 }
    );
  } catch (error) {
    console.error('OTP send error:', error);
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    );
  }
}
