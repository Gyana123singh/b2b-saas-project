import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
const PLATFORM_DOMAIN = (process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || 'businessos.io').toLowerCase();

function extractCandidateTenantHost(req: NextRequest): string | null {
  const domainQuery = req.nextUrl.searchParams.get('domain');
  if (domainQuery) return domainQuery.trim().toLowerCase().split(':')[0];

  const rawHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  const hostname = rawHost.trim().toLowerCase().split(':')[0];
  if (!hostname) return null;

  // Bare platform hosts do not specify a white-label tenant
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === PLATFORM_DOMAIN ||
    hostname === `www.${PLATFORM_DOMAIN}` ||
    hostname === `app.${PLATFORM_DOMAIN}`
  ) {
    return null;
  }

  return hostname;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/favicon.ico' ||
    /\.(png|jpg|jpeg|gif|svg|ico|webp|css|js|map|woff2?)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const candidateHost = extractCandidateTenantHost(req);
  if (!candidateHost) {
    return NextResponse.next();
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-white-label-host', candidateHost);

  let resolvedPayload: string | null = null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(
      `${API_BASE_URL}/tenants/public/resolve?host=${encodeURIComponent(candidateHost)}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      }
    );
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      if (json?.success && json.data) {
        if (json.data.tenantSlug) {
          requestHeaders.set('x-tenant-slug', String(json.data.tenantSlug));
        }
        resolvedPayload = encodeURIComponent(JSON.stringify(json.data));
        if (resolvedPayload.length <= 3800) {
          requestHeaders.set('x-tenant-resolution', resolvedPayload);
        }
      }
    }
  } catch {
    // Backend may be unavailable during standalone frontend mode; fall back gracefully to client resolver
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  response.cookies.set('bos_wl_host', candidateHost, {
    path: '/',
    maxAge: 3600,
    sameSite: 'lax',
  });

  if (resolvedPayload && resolvedPayload.length <= 3800) {
    response.cookies.set('bos_wl_ctx', resolvedPayload, {
      path: '/',
      maxAge: 300,
      sameSite: 'lax',
    });
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
