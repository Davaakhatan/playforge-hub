import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method))
    return NextResponse.next();
  const origin = request.headers.get('origin');
  const fromOtherSite = request.headers.get('sec-fetch-site') === 'cross-site';
  const accepted = new Set([
    request.nextUrl.protocol+'//'+request.headers.get('host'),
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, ''),
  ]);
  if (fromOtherSite || (origin && !accepted.has(origin))) {
    return NextResponse.json(
      { error: 'Cross-site write blocked' },
      { status: 403 },
    );
  }
  return NextResponse.next();
}
export const config = { matcher: '/api/:path*' };
