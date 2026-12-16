import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AssignTenantSubscriptionSchema,
  OrganizationProfileSchema,
  UpdateTenantSchema,
  WhiteLabelBrandingSchema,
} from '@businessos/shared';

test('UpdateTenantSchema & WhiteLabelBrandingSchema accept full Karuna Santi white-label form payload', () => {
  const profilePayload = {
    name: 'karuna santi',
    website: '',
    taxIdentifier: '',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    organizationProfile: {
      legalName: 'karuna santi',
      officialEmail: 'karunasanti@gmail.com',
      supportPhone: '+918280057772',
      registrationCode: '',
      affiliationCode: '',
      signatoryName: '',
      signatoryTitle: '',
      address: {
        line1: 'Bhubaneswar, Odisha',
        line2: 'Khorda',
        city: '',
        state: 'Odisha',
        postalCode: '752021',
        country: 'India',
      },
      customVisibleFields: [],
    },
  };

  const brandingPayload = {
    enabled: true,
    appName: 'karuna santi',
    tagline: 'karuna santi Operations & Portal',
    customDomain: '',
    domainVerified: false,
    logoUrl: '',
    faviconUrl: '',
    primaryColor: '#4F46E5',
    secondaryColor: '#1E293B',
    welcomeHeadline: 'Welcome to karuna santi',
    welcomeDescription: 'Official workspace and client portal for karuna santi.',
    supportEmail: 'karunasanti@gmail.com',
    supportPhone: '+918280057772',
    legalName: 'karuna santi',
    footerText: '© 2026 karuna santi. All rights reserved.',
    terminology: {
      customerLabel: 'Student',
      staffLabel: 'Warden & Faculty',
      workspaceLabel: 'Campus',
    },
    hidePlatformBadge: false,
    customVisibleFields: [],
  };

  const parsedProfile = UpdateTenantSchema.parse(profilePayload);
  const parsedBranding = WhiteLabelBrandingSchema.partial().parse(brandingPayload);

  assert.equal(parsedProfile.name, 'karuna santi');
  assert.equal(parsedProfile.organizationProfile?.officialEmail, 'karunasanti@gmail.com');
  assert.equal(parsedProfile.organizationProfile?.supportPhone, '+918280057772');
  assert.equal(parsedProfile.organizationProfile?.address?.postalCode, '752021');
  assert.equal(parsedBranding.appName, 'karuna santi');
  assert.equal(parsedBranding.supportEmail, 'karunasanti@gmail.com');
});

test('WhiteLabelBrandingSchema & OrganizationProfileSchema gracefully handle nullish optional DB fields and blank supportEmail', () => {
  const parsedBrand = WhiteLabelBrandingSchema.partial().parse({
    enabled: true,
    appName: 'Karuna Santi',
    tagline: 'Karuna Santi Operations & Portal',
    supportEmail: '',
    supportPhone: null,
    legalName: null,
    logoUrl: null,
    faviconUrl: null,
    verifiedAt: null,
    sslStatus: null,
    cnameTarget: null,
    verificationToken: null,
    footerText: '© 2026 Karuna Santi. All rights reserved.',
  });

  const parsedOrg = OrganizationProfileSchema.partial().parse({
    legalName: 'karuna santi',
    officialEmail: '',
    supportPhone: null,
    address: {
      line1: 'Bhubaneswar, Odisha',
      line2: null,
      city: null,
      state: 'Odisha',
      postalCode: '752021',
      country: 'India',
    },
  });

  assert.equal(parsedBrand.supportEmail, '');
  assert.equal(parsedOrg.legalName, 'karuna santi');

  const parsedSub = AssignTenantSubscriptionSchema.parse({
    planId: 'plan-enterprise',
    planCode: 'ENTERPRISE',
    overrides: {
      featureFlags: {
        customDomainEnabled: true,
        hidePlatformBadgeAllowed: true,
      },
    },
  });
  assert.equal(parsedSub.planCode, 'ENTERPRISE');
});
