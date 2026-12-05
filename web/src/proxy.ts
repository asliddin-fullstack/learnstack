import { NextResponse, type NextRequest } from 'next/server';

// Cheap gate: the API still verifies the session on every request.
export function proxy(request: NextRequest) {
  if (!request.cookies.has('rm_session')) {
    const prefix = request.nextUrl.pathname.match(/^\/(ru|uz)(?=\/)/)?.[0] ?? '';
    const url = new URL(`${prefix}/login`, request.url);
    url.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/learn', '/learn/:path*', '/:lang(ru|uz)/learn', '/:lang(ru|uz)/learn/:path*'] };
