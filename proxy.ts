import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);

// Role-based route protection mapping
const ROLE_ROUTES: Record<string, string[]> = {
  '/admin': ['admin', 'superadmin'],
  '/seller': ['seller'],
  '/organizer': ['organizer'],
  '/dashboard': ['buyer', 'seller', 'admin', 'superadmin', 'organizer'],
};

export async function proxy(request: NextRequest) {
  const session = request.cookies.get('session')?.value;
  const pathname = request.nextUrl.pathname;

  // 1. Check if session cookie exists
  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 2. Verify JWT token is valid
  try {
    if (!JWT_SECRET || JWT_SECRET.length === 0) {
      console.error('[Proxy] JWT_SECRET is not configured');
      return NextResponse.redirect(new URL('/login', request.url));
    }

    const { payload } = await jwtVerify(session, JWT_SECRET, {
      algorithms: ['HS256'],
    });

    const userRole = payload.role as string;

    // 3. Role-based access control
    for (const [routePrefix, allowedRoles] of Object.entries(ROLE_ROUTES)) {
      if (pathname.startsWith(routePrefix)) {
        if (!allowedRoles.includes(userRole)) {
          // Redirect unauthorized roles to their appropriate dashboard
          if (userRole === 'buyer') {
            return NextResponse.redirect(new URL('/dashboard', request.url));
          } else if (userRole === 'seller') {
            return NextResponse.redirect(new URL('/seller', request.url));
          } else if (userRole === 'admin' || userRole === 'superadmin') {
            return NextResponse.redirect(new URL('/admin', request.url));
          }
          return NextResponse.redirect(new URL('/login', request.url));
        }
        break;
      }
    }

    // 4. Pass user info via headers for downstream use
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', payload.userId as string);
    requestHeaders.set('x-user-role', userRole);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  } catch (error) {
    // Invalid or expired JWT — clear cookie and redirect to login
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('session');
    return response;
  }
}

export const config = {
  matcher: ['/dashboard/:path*', '/seller/:path*', '/admin/:path*', '/organizer/:path*'],
};
