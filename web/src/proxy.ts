import { NextResponse, type NextRequest } from 'next/server';
import { needsAccount } from './lib/access';

// Cheap gate for account-only pages (see lib/access.ts); course and lesson pages are public.
// The API still verifies the session on every request.
export function proxy(request: NextRequest) {
  const prefix = request.nextUrl.pathname.match(/^\/(ru|uz)(?=\/|$)/)?.[0] ?? '';
  if (!needsAccount(request.nextUrl.pathname.slice(prefix.length) || '/')) return NextResponse.next();
  if (!request.cookies.has('rm_session')) {
    const url = new URL(`${prefix}/login`, request.url);
    url.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/learn', '/learn/:path*', '/:lang(ru|uz)/learn', '/:lang(ru|uz)/learn/:path*'] };
