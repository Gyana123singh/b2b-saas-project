import { TenantStatus } from '@businessos/shared';
import { env } from '../../config/env';
import { ForbiddenError } from '../errors/app-error';

const BUILTIN_PLATFORM_HOSTS = [
  'localhost',
  '127.0.0.1',
  '::1',
  'barinatech.online',
  'www.barinatech.online',
  'app.barinatech.online',
  'api.barinatech.online',
  'businessos.io',
  'www.businessos.io',
  'app.businessos.io',
];

function extractFirstHeaderValue(value?: string | string[] | null): string | null {
  if (!value) return null;
  const raw = Array.isArray(value) ? value[0] : value;
  const first = raw.split(',')[0]?.trim();
  return first || null;
}

/**
 * Normalizes a host header or URL domain string to a bare lowercase hostname without port.
 */
export function normalizeDomainHost(raw?: string | null): string | null {
  if (!raw) return null;
  let cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;

  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    try {
      cleaned = new URL(cleaned).hostname.toLowerCase();
    } catch {
      return null;
    }
  } else {
    cleaned = cleaned.split('/')[0] || '';
    if (cleaned.startsWith('[')) {
      // IPv6 host such as [::1]:3000
      const endBracket = cleaned.indexOf(']');
      cleaned = endBracket > 0 ? cleaned.slice(1, endBracket) : cleaned;
    } else {
      cleaned = cleaned.split(':')[0] || '';
    }
  }

  cleaned = cleaned.replace(/\.+$/, '').trim();
  return cleaned || null;
}

function normalizeOriginHostname(headerVal?: string | string[] | null): string | null {
  const first = extractFirstHeaderValue(headerVal);
  if (!first) return null;
  try {
    return normalizeDomainHost(new URL(first).hostname);
  } catch {
    return normalizeDomainHost(first);
  }
}

/**
 * Returns the exact set of platform-wide root domains where shared multi-tenant
 * login and Super Admin access are permitted. White-label tenant subdomains
 * (e.g. test.barinatech.online) are deliberately excluded so they isolate 1:1.
 */
export function getPlatformRootHosts(extraHosts?: Iterable<string>): Set<string> {
  const set = new Set<string>(BUILTIN_PLATFORM_HOSTS);

  for (const urlStr of [env.CLIENT_URL, env.SUPER_ADMIN_URL]) {
    const normalized = normalizeDomainHost(urlStr);
    if (normalized) {
      set.add(normalized);
    }
  }

  if (extraHosts) {
    for (const host of extraHosts) {
      const normalized = normalizeDomainHost(host);
      if (normalized) set.add(normalized);
    }
  }

  return set;
}

export function isPlatformRootHost(
  hostname?: string | null,
  extraPlatformHosts?: Iterable<string>
): boolean {
  const normalized = normalizeDomainHost(hostname);
  if (!normalized) return false;
  return getPlatformRootHosts(extraPlatformHosts).has(normalized);
}

export interface RequestCustomDomainResolution {
  scopedHost: string | null;
  browserOriginHost: string | null;
  isCustomDomain: boolean;
}

/**
 * Extracts and validates the effective custom white-label domain from an incoming request.
 * Prevents clients on white-label domain A from spoofing body/header overrides to log into domain B.
 */
export function extractRequestCustomDomain(params: {
  bodyCustomDomain?: string | null;
  xTenantHost?: string | string[] | null;
  xForwardedHost?: string | string[] | null;
  origin?: string | string[] | null;
  referer?: string | string[] | null;
  extraPlatformHosts?: Iterable<string>;
}): RequestCustomDomainResolution {
  const originHost =
    normalizeOriginHostname(params.origin) || normalizeOriginHostname(params.referer);
  const browserOriginHost =
    originHost && !isPlatformRootHost(originHost, params.extraPlatformHosts)
      ? originHost
      : null;

  const rawHeaderHost =
    normalizeDomainHost(extractFirstHeaderValue(params.xTenantHost)) ||
    normalizeDomainHost(extractFirstHeaderValue(params.xForwardedHost));
  const customHeaderHost =
    rawHeaderHost && !isPlatformRootHost(rawHeaderHost, params.extraPlatformHosts)
      ? rawHeaderHost
      : null;

  const rawBodyHost = normalizeDomainHost(params.bodyCustomDomain);
  const customBodyHost =
    rawBodyHost && !isPlatformRootHost(rawBodyHost, params.extraPlatformHosts)
      ? rawBodyHost
      : null;

  if (browserOriginHost && customHeaderHost && browserOriginHost !== customHeaderHost) {
    throw new ForbiddenError(
      `Access denied: Tenant host header '${customHeaderHost}' does not match active browser origin '${browserOriginHost}'.`
    );
  }

  if (browserOriginHost && customBodyHost && browserOriginHost !== customBodyHost) {
    throw new ForbiddenError(
      `Access denied: Requested domain '${customBodyHost}' does not match active browser origin '${browserOriginHost}'.`
    );
  }

  const scopedHost = browserOriginHost || customBodyHost || customHeaderHost || null;

  return {
    scopedHost,
    browserOriginHost,
    isCustomDomain: Boolean(scopedHost),
  };
}

export interface ScopedTenantDescriptor {
  id: string;
  slug: string;
  name: string;
  industry: string;
  status: string;
  customDomain?: string | null;
  domainVerified?: boolean;
}

export interface ScopedMembershipCandidate {
  id: string;
  tenantId: string;
  isActive: boolean;
}

export interface ScopedDomainAuthorizationResult {
  matchedMembershipId: string | null;
  boundTenantId: string | null;
  boundCustomDomain: string | null;
}

/**
 * Enforces strict 1:1 Tenant <-> White-Label Custom Domain authorization during
 * login, session refresh, and /auth/me resolution.
 */
export function resolveScopedMembershipForDomain(params: {
  scopedHost?: string | null;
  scopedTenantSlug?: string | null;
  boundTenant: ScopedTenantDescriptor | null;
  user: { id: string; isPlatformAdmin: boolean };
  memberships: ScopedMembershipCandidate[];
}): ScopedDomainAuthorizationResult {
  const scopedHost = normalizeDomainHost(params.scopedHost);
  const scopedSlug = params.scopedTenantSlug?.trim().toLowerCase() || null;

  if (!scopedHost && !scopedSlug) {
    return {
      matchedMembershipId: null,
      boundTenantId: null,
      boundCustomDomain: null,
    };
  }

  const tenant = params.boundTenant;

  if (scopedHost) {
    if (!tenant) {
      throw new ForbiddenError(
        `Access denied: White-label domain '${scopedHost}' is not registered to any active organization.`
      );
    }

    if (tenant.status === TenantStatus.SUSPENDED) {
      throw new ForbiddenError(
        `Access denied: '${tenant.name}' workspace for domain '${scopedHost}' is currently suspended.`
      );
    }

    if (tenant.status === TenantStatus.ARCHIVED) {
      throw new ForbiddenError(
        `Access denied: '${tenant.name}' workspace for domain '${scopedHost}' has been archived.`
      );
    }

    if (!tenant.domainVerified) {
      throw new ForbiddenError(
        `Access denied: Custom domain '${scopedHost}' has not completed DNS verification.`
      );
    }

    const boundDomain = normalizeDomainHost(tenant.customDomain);
    if (!boundDomain || boundDomain !== scopedHost) {
      throw new ForbiddenError(
        `Access denied: Domain '${scopedHost}' does not match verified organization domain.`
      );
    }

    const matchedMembership = params.memberships.find(
      (m) => m.isActive && m.tenantId === tenant.id
    );

    if (!matchedMembership) {
      if (params.user.isPlatformAdmin) {
        throw new ForbiddenError(
          `Access denied: Platform Super Admin login is restricted to the main portal (app.barinatech.online) and cannot access custom domain '${scopedHost}'.`
        );
      }
      throw new ForbiddenError(
        `Access denied: Your credentials belong to another organization or industry and are not authorized for '${scopedHost}' (${tenant.name}).`
      );
    }

    return {
      matchedMembershipId: matchedMembership.id,
      boundTenantId: tenant.id,
      boundCustomDomain: scopedHost,
    };
  }

  // Explicit tenantSlug scope (e.g. ?tenant=slug on platform portal)
  if (!tenant) {
    throw new ForbiddenError(
      `Access denied: Target workspace '${scopedSlug}' was not found.`
    );
  }

  if (tenant.status === TenantStatus.SUSPENDED || tenant.status === TenantStatus.ARCHIVED) {
    throw new ForbiddenError(
      `Access denied: Workspace '${tenant.name}' is currently inactive.`
    );
  }

  const matchedMembership = params.memberships.find(
    (m) => m.isActive && m.tenantId === tenant.id
  );

  if (!matchedMembership) {
    throw new ForbiddenError(
      `Access denied: Your account does not have active membership in '${tenant.name}'.`
    );
  }

  return {
    matchedMembershipId: matchedMembership.id,
    boundTenantId: tenant.id,
    boundCustomDomain: null,
  };
}

/**
 * Validates that every authenticated tenant-scoped API request and JWT session
 * stays strictly confined to the verified custom domain of that single tenant.
 */
export function assertTenantRequestDomainIsolation(params: {
  requestCustomDomain?: string | null;
  jwtBoundCustomDomain?: string | null;
  jwtBoundTenantId?: string | null;
  targetTenant: {
    id: string;
    customDomain?: string | null;
    domainVerified?: boolean;
  };
}): void {
  const reqHost = normalizeDomainHost(params.requestCustomDomain);
  const jwtHost = normalizeDomainHost(params.jwtBoundCustomDomain);
  const tenantHost = normalizeDomainHost(params.targetTenant.customDomain);

  if (jwtHost) {
    if (params.jwtBoundTenantId && params.targetTenant.id !== params.jwtBoundTenantId) {
      throw new ForbiddenError(
        'Access denied: This white-label session token is strictly bound to its issuing organization.'
      );
    }

    if (!params.targetTenant.domainVerified || !tenantHost || tenantHost !== jwtHost) {
      throw new ForbiddenError(
        `Access denied: Organization domain binding for '${jwtHost}' is no longer verified.`
      );
    }

    if (reqHost && reqHost !== jwtHost) {
      throw new ForbiddenError(
        `Access denied: Session bound to '${jwtHost}' cannot be used from domain '${reqHost}'.`
      );
    }
  }

  if (reqHost) {
    if (!params.targetTenant.domainVerified || !tenantHost || tenantHost !== reqHost) {
      throw new ForbiddenError(
        `Access denied: Organization does not own verified white-label domain '${reqHost}'.`
      );
    }
  }
}
