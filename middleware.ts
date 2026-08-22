import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/api/')) return NextResponse.next();

  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const superAdmin = request.cookies.get('superAdmin')?.value;
    if (superAdmin !== 'true') {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }

  if (pathname.match(/\/[^/]+\/admin/) && !pathname.endsWith('/admin/login')) {
    const slug = pathname.split('/')[1];
    const adminSession = request.cookies.get(`isAdmin_${slug}`)?.value;
    if (adminSession !== 'true') {
      return NextResponse.redirect(new URL(`/${slug}/admin/login`, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/:slug/admin/:path*'],
};
