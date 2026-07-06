import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth';

const PUBLIC = ['/login', '/api/auth/login'];
const STATIC = ['/_next', '/favicon.ico'];

// Routes that require specific roles
const SUPER_ADMIN_ONLY = ['/admin/roles', '/admin/webhooks', '/logs', '/api/seed', '/api/logs'];
const ADMIN_ONLY = ['/admin', '/api/admin'];

// New analytics routes - require auth (already covered by general auth check)
// analytics, upload, ai pages are accessible to all authenticated users

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC.some(p => pathname.startsWith(p)) || STATIC.some(p => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const token = getTokenFromRequest(request);
  if (!token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const user = await verifyToken(token);
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // API routes: return JSON, not redirect
  const isApi = pathname.startsWith('/api');

  // Super-admin only routes
  if (SUPER_ADMIN_ONLY.some(p => pathname.startsWith(p))) {
    if (user.role !== 'super_admin') {
      return isApi
        ? NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        : NextResponse.redirect(new URL('/', request.url));
    }
  }

  // Admin+ routes
  if (ADMIN_ONLY.some(p => pathname.startsWith(p))) {
    if (user.role !== 'super_admin' && user.role !== 'admin') {
      return isApi
        ? NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        : NextResponse.redirect(new URL('/', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
