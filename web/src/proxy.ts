import { NextResponse, type NextRequest } from 'next/server';

// Cheap gate: the API still verifies the session on every request.
export function proxy(request: NextRequest) {
  if (!request.cookies.has('rm_session')) {
    const url = new URL('/login', request.url);
    url.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/learn/:path*', '/learn'] };
