import { cookies, headers } from 'next/headers';
import { IPublicTenantResolution } from '@businessos/shared';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export async function getServerResolvedTenant(): Promise<IPublicTenantResolution | null> {
  try {
    const reqHeaders = await headers();
    const headerPayload = reqHeaders.get('x-tenant-resolution');
    if (headerPayload) {
      return JSON.parse(decodeURIComponent(headerPayload)) as IPublicTenantResolution;
    }

    const reqCookies = await cookies();
    const cookiePayload = reqCookies.get('bos_wl_ctx')?.value;
    if (cookiePayload) {
      return JSON.parse(decodeURIComponent(cookiePayload)) as IPublicTenantResolution;
    }

    const hostHint =
      reqHeaders.get('x-white-label-host') || reqCookies.get('bos_wl_host')?.value;
    if (!hostHint) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1000);
    const res = await fetch(
      `${API_BASE_URL}/tenants/public/resolve?host=${encodeURIComponent(hostHint)}`,
      {
        signal: controller.signal,
        cache: 'no-store',
      }
    );
    clearTimeout(timer);

    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? (json.data as IPublicTenantResolution) : null;
  } catch {
    return null;
  }
}
