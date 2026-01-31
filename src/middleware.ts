import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth } from '@/lib/auth';

// Routes that require authentication
const protectedRoutes = ['/profile', '/bookings', '/payment'];

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if the current path is protected
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );

  if (isProtectedRoute) {
    const session = await auth();

    if (!session) {
      // Redirect to login with callback URL
      const url = request.nextUrl.clone();
      const callbackUrl = encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search);
      url.pathname = '/login';
      url.search = `?callbackUrl=${callbackUrl}`;
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/profile/:path*', '/bookings/:path*', '/payment/:path*'],
};
