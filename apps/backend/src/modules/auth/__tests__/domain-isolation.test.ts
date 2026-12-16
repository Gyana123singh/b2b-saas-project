import assert from 'node:assert/strict';
import test from 'node:test';
import { TenantStatus } from '@businessos/shared';
import {
  assertTenantRequestDomainIsolation,
  extractRequestCustomDomain,
  isPlatformRootHost,
  normalizeDomainHost,
  resolveScopedMembershipForDomain,
  ScopedTenantDescriptor,
} from '../../../common/utils/domain-scope';

const karunasantiCollege: ScopedTenantDescriptor = {
  id: 'tenant-karunasanti',
  slug: 'karunasanti-college',
  name: 'Karunasanti College',
  industry: 'RESIDENTIAL_COLLEGE',
  status: TenantStatus.ACTIVE,
  customDomain: 'test.barinatech.online',
  domainVerified: true,
};

const nalandaCollege: ScopedTenantDescriptor = {
  id: 'tenant-nalanda',
  slug: 'nalanda-college',
  name: 'Nalanda Residential College',
  industry: 'RESIDENTIAL_COLLEGE',
  status: TenantStatus.ACTIVE,
  customDomain: 'campus.nalanda.edu',
  domainVerified: true,
};

const apexRealEstate: ScopedTenantDescriptor = {
  id: 'tenant-realestate',
  slug: 'apex-real-estate',
  name: 'Apex Real Estate Partners',
  industry: 'REAL_ESTATE',
  status: TenantStatus.ACTIVE,
  customDomain: 'deals.apexrealestate.com',
  domainVerified: true,
};

test('isPlatformRootHost separates platform portals from tenant white-label subdomains', () => {
  assert.equal(isPlatformRootHost('app.barinatech.online'), true);
  assert.equal(isPlatformRootHost('barinatech.online'), true);
  assert.equal(isPlatformRootHost('www.barinatech.online'), true);
  assert.equal(isPlatformRootHost('localhost:3000'), true);
  assert.equal(isPlatformRootHost('127.0.0.1'), true);

  assert.equal(isPlatformRootHost('test.barinatech.online'), false);
  assert.equal(isPlatformRootHost('karunasanti.barinatech.online'), false);
  assert.equal(isPlatformRootHost('campus.nalanda.edu'), false);
});

test('normalizeDomainHost strips schemes, ports, paths, and trailing dots cleanly', () => {
  assert.equal(normalizeDomainHost('HTTPS://Test.Barinatech.Online:443/login'), 'test.barinatech.online');
  assert.equal(normalizeDomainHost('test.barinatech.online:3000.'), 'test.barinatech.online');
  assert.equal(normalizeDomainHost('   '), null);
});

test('extractRequestCustomDomain detects custom origin and blocks cross-domain header/body spoofing', () => {
  const platformReq = extractRequestCustomDomain({
    origin: 'https://app.barinatech.online',
    xTenantHost: 'app.barinatech.online',
  });
  assert.equal(platformReq.isCustomDomain, false);
  assert.equal(platformReq.scopedHost, null);

  const customReq = extractRequestCustomDomain({
    origin: 'https://test.barinatech.online',
    xTenantHost: 'test.barinatech.online',
    bodyCustomDomain: 'test.barinatech.online',
  });
  assert.equal(customReq.isCustomDomain, true);
  assert.equal(customReq.scopedHost, 'test.barinatech.online');

  assert.throws(
    () =>
      extractRequestCustomDomain({
        origin: 'https://test.barinatech.online',
        bodyCustomDomain: 'campus.nalanda.edu',
      }),
    /does not match active browser origin/
  );

  assert.throws(
    () =>
      extractRequestCustomDomain({
        origin: 'https://test.barinatech.online',
        xTenantHost: 'deals.apexrealestate.com',
      }),
    /does not match active browser origin/
  );
});

test('cross-industry Real Estate and Gym accounts are rejected on Residential College white-label domain', () => {
  assert.throws(
    () =>
      resolveScopedMembershipForDomain({
        scopedHost: 'test.barinatech.online',
        boundTenant: karunasantiCollege,
        user: { id: 'usr-realestate-1', isPlatformAdmin: false },
        memberships: [{ id: 'mem-re', tenantId: apexRealEstate.id, isActive: true }],
      }),
    /not authorized for 'test.barinatech.online' \(Karunasanti College\)/
  );

  assert.throws(
    () =>
      resolveScopedMembershipForDomain({
        scopedHost: 'test.barinatech.online',
        boundTenant: karunasantiCollege,
        user: { id: 'usr-gym-1', isPlatformAdmin: false },
        memberships: [{ id: 'mem-gym', tenantId: 'tenant-gym', isActive: true }],
      }),
    /not authorized for 'test.barinatech.online'/
  );
});

test('same-industry tenant isolation: Nalanda College user cannot sign into Karunasanti College domain', () => {
  assert.throws(
    () =>
      resolveScopedMembershipForDomain({
        scopedHost: 'test.barinatech.online',
        boundTenant: karunasantiCollege,
        user: { id: 'usr-nalanda-principal', isPlatformAdmin: false },
        memberships: [{ id: 'mem-nalanda', tenantId: nalandaCollege.id, isActive: true }],
      }),
    /not authorized for 'test.barinatech.online'/
  );
});

test('Super Admin and unverified/suspended domains are blocked on custom white-label hosts', () => {
  assert.throws(
    () =>
      resolveScopedMembershipForDomain({
        scopedHost: 'test.barinatech.online',
        boundTenant: karunasantiCollege,
        user: { id: 'usr-sa', isPlatformAdmin: true },
        memberships: [],
      }),
    /Platform Super Admin login is restricted to the main portal/
  );

  assert.throws(
    () =>
      resolveScopedMembershipForDomain({
        scopedHost: 'pending.barinatech.online',
        boundTenant: {
          ...karunasantiCollege,
          customDomain: 'pending.barinatech.online',
          domainVerified: false,
        },
        user: { id: 'usr-k1', isPlatformAdmin: false },
        memberships: [{ id: 'mem-k1', tenantId: karunasantiCollege.id, isActive: true }],
      }),
    /has not completed DNS verification/
  );

  assert.throws(
    () =>
      resolveScopedMembershipForDomain({
        scopedHost: 'test.barinatech.online',
        boundTenant: { ...karunasantiCollege, status: TenantStatus.SUSPENDED },
        user: { id: 'usr-k1', isPlatformAdmin: false },
        memberships: [{ id: 'mem-k1', tenantId: karunasantiCollege.id, isActive: true }],
      }),
    /currently suspended/
  );
});

test('authorized member of Karunasanti College is strictly scoped to Karunasanti College on test.barinatech.online', () => {
  const result = resolveScopedMembershipForDomain({
    scopedHost: 'test.barinatech.online',
    boundTenant: karunasantiCollege,
    user: { id: 'usr-k-warden', isPlatformAdmin: false },
    memberships: [
      { id: 'mem-other-college', tenantId: nalandaCollege.id, isActive: true },
      { id: 'mem-k-warden', tenantId: karunasantiCollege.id, isActive: true },
    ],
  });

  assert.equal(result.boundTenantId, karunasantiCollege.id);
  assert.equal(result.matchedMembershipId, 'mem-k-warden');
  assert.equal(result.boundCustomDomain, 'test.barinatech.online');
});

test('assertTenantRequestDomainIsolation blocks cross-tenant JWT token replay and mismatched Origin requests', () => {
  assert.throws(
    () =>
      assertTenantRequestDomainIsolation({
        requestCustomDomain: 'test.barinatech.online',
        jwtBoundCustomDomain: 'test.barinatech.online',
        jwtBoundTenantId: karunasantiCollege.id,
        targetTenant: {
          id: apexRealEstate.id,
          customDomain: apexRealEstate.customDomain,
          domainVerified: true,
        },
      }),
    /strictly bound to its issuing organization/
  );

  assert.throws(
    () =>
      assertTenantRequestDomainIsolation({
        requestCustomDomain: 'test.barinatech.online',
        targetTenant: {
          id: nalandaCollege.id,
          customDomain: nalandaCollege.customDomain,
          domainVerified: true,
        },
      }),
    /does not own verified white-label domain/
  );

  assert.doesNotThrow(() =>
    assertTenantRequestDomainIsolation({
      requestCustomDomain: 'test.barinatech.online',
      jwtBoundCustomDomain: 'test.barinatech.online',
      jwtBoundTenantId: karunasantiCollege.id,
      targetTenant: {
        id: karunasantiCollege.id,
        customDomain: karunasantiCollege.customDomain,
        domainVerified: true,
      },
    })
  );
});
