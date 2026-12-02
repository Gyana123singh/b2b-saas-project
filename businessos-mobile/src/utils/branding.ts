import {
  CustomBrandFieldScope,
  ICustomBrandField,
  IndustryType,
  ISubscriptionPlan,
  ITenant,
  ITenantEntitlements,
  IWhiteLabelBranding,
  SubscriptionPlanTier,
} from '@/types/domain';

export const MOBILE_BRAND_PRESETS = [
  { name: 'Oxford Indigo', primary: '#4F46E5', secondary: '#1E293B' },
  { name: 'Clinical Sky', primary: '#0284C7', secondary: '#0F172A' },
  { name: 'Broker Emerald', primary: '#059669', secondary: '#064E3B' },
  { name: 'Commerce Blue', primary: '#2563EB', secondary: '#1E3A8A' },
  { name: 'Hospitality Amber', primary: '#D97706', secondary: '#78350F' },
  { name: 'Agency Violet', primary: '#7C3AED', secondary: '#4C1D95' },
  { name: 'Harvard Crimson', primary: '#BE123C', secondary: '#881337' },
  { name: 'Executive Slate', primary: '#0F172A', secondary: '#334155' },
];

const INDUSTRY_BRAND_MAP: Record<
  IndustryType,
  { primary: string; secondary: string; prefix: string; customer: string; staff: string; workspace: string }
> = {
  [IndustryType.EDUCATION]: {
    primary: '#4F46E5',
    secondary: '#1E293B',
    prefix: 'school',
    customer: 'Student',
    staff: 'Teacher',
    workspace: 'School',
  },
  [IndustryType.RESIDENTIAL_COLLEGE]: {
    primary: '#0F766E',
    secondary: '#0F172A',
    prefix: 'campus',
    customer: 'Hosteller',
    staff: 'Warden & Faculty',
    workspace: 'Campus',
  },
  [IndustryType.HEALTHCARE]: {
    primary: '#0284C7',
    secondary: '#0F172A',
    prefix: 'care',
    customer: 'Patient',
    staff: 'Physician',
    workspace: 'Clinic',
  },
  [IndustryType.REAL_ESTATE]: {
    primary: '#059669',
    secondary: '#064E3B',
    prefix: 'deals',
    customer: 'Client',
    staff: 'Broker',
    workspace: 'Brokerage',
  },
  [IndustryType.RETAIL_WHOLESALE]: {
    primary: '#2563EB',
    secondary: '#1E3A8A',
    prefix: 'shop',
    customer: 'Customer',
    staff: 'Cashier',
    workspace: 'Store',
  },
  [IndustryType.RESTAURANT_HOTEL]: {
    primary: '#D97706',
    secondary: '#78350F',
    prefix: 'stay',
    customer: 'Guest',
    staff: 'Hospitality Staff',
    workspace: 'Property',
  },
  [IndustryType.SERVICE_AGENCY]: {
    primary: '#7C3AED',
    secondary: '#4C1D95',
    prefix: 'client',
    customer: 'Client',
    staff: 'Creative',
    workspace: 'Studio',
  },
};

export const MOBILE_DEFAULT_PLANS: ISubscriptionPlan[] = [
  {
    id: 'plan-starter',
    code: 'STARTER',
    name: 'Starter Plan',
    tier: SubscriptionPlanTier.STARTER,
    monthlyUsd: 49,
    annualUsd: 490,
    allowedModules: [
      'dashboard',
      'students',
      'attendance',
      'fees',
      'courses',
      'employees',
      'crm',
      'billing',
      'patients',
      'appointments',
      'products',
      'pos',
      'orders',
      'menu',
      'tables',
      'clients',
      'projects',
      'tasks',
      'settings',
      'branding',
    ],
    featureFlags: {
      customDomainEnabled: false,
      hidePlatformBadgeAllowed: false,
      customBrandFieldsEnabled: true,
      advancedAnalytics: false,
      multiBranchEnabled: false,
    },
    maxUsers: 15,
    maxBranches: 1,
    maxCustomBrandFields: 3,
  },
  {
    id: 'plan-growth',
    code: 'GROWTH',
    name: 'Growth Plan',
    tier: SubscriptionPlanTier.GROWTH,
    monthlyUsd: 149,
    annualUsd: 1490,
    allowedModules: [
      'dashboard',
      'students',
      'attendance',
      'fees',
      'courses',
      'batches',
      'admissions',
      'teachers',
      'timetable',
      'lms',
      'library',
      'transport',
      'hostel-dashboard',
      'hostel-buildings',
      'room-allocation',
      'hostel-attendance',
      'leave-requests',
      'gate-passes',
      'mess-management',
      'hostel-complaints',
      'gate-dashboard',
      'qr-scanner',
      'student-exit',
      'student-return',
      'visitors',
      'finance-portal',
      'employees',
      'crm',
      'reports',
      'documents',
      'branding',
      'settings',
    ],
    featureFlags: {
      customDomainEnabled: true,
      hidePlatformBadgeAllowed: false,
      customBrandFieldsEnabled: true,
      advancedAnalytics: true,
      multiBranchEnabled: true,
    },
    maxUsers: 100,
    maxBranches: 5,
    maxCustomBrandFields: 10,
  },
  {
    id: 'plan-enterprise',
    code: 'ENTERPRISE',
    name: 'Enterprise White-Label',
    tier: SubscriptionPlanTier.ENTERPRISE,
    monthlyUsd: 399,
    annualUsd: 3990,
    allowedModules: ['*'],
    featureFlags: {
      customDomainEnabled: true,
      hidePlatformBadgeAllowed: true,
      customBrandFieldsEnabled: true,
      advancedAnalytics: true,
      multiBranchEnabled: true,
    },
    maxUsers: 999999,
    maxBranches: 500,
    maxCustomBrandFields: 50,
  },
];

export function resolveMobileEntitlements(
  tenant?: ITenant | null,
  plans: ISubscriptionPlan[] = MOBILE_DEFAULT_PLANS,
): ITenantEntitlements {
  if (tenant?.entitlements) return tenant.entitlements;
  const plan =
    plans.find((p) => p.tier === tenant?.plan) ??
    plans.find((p) => p.tier === SubscriptionPlanTier.ENTERPRISE) ??
    plans[0];

  return {
    planId: plan.id,
    planCode: plan.code,
    planName: plan.name,
    tier: plan.tier,
    allowedModules: plan.allowedModules,
    allowAllModules: plan.allowedModules.includes('*'),
    featureFlags: plan.featureFlags,
    maxCustomBrandFields: plan.maxCustomBrandFields,
  };
}

export function isMobileRouteAllowedByPlan(
  route: string,
  entitlements?: ITenantEntitlements | null,
): boolean {
  if (!entitlements || entitlements.allowAllModules || entitlements.allowedModules.includes('*')) {
    return true;
  }
  const segments = route.split('/').filter(Boolean);
  const tail = segments[segments.length - 1] || '';
  return (
    entitlements.allowedModules.includes(tail) ||
    segments.some((seg) => entitlements.allowedModules.includes(seg))
  );
}

export function getMobileCustomVisibleFields(
  tenant?: ITenant | null,
  scope?: CustomBrandFieldScope,
): ICustomBrandField[] {
  const fields =
    tenant?.organizationProfile?.customVisibleFields ??
    tenant?.branding?.customVisibleFields ??
    [];
  return fields
    .filter((f) => f && f.isActive && f.value.trim().length > 0)
    .filter((f) => !scope || f.visibilityScopes.includes(scope))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function buildDefaultMobileBranding(
  tenant?: Partial<Pick<ITenant, 'name' | 'slug' | 'industry' | 'logoUri' | 'customDomain' | 'organizationProfile'>> | null,
): IWhiteLabelBranding {
  const industry = tenant?.industry ?? IndustryType.EDUCATION;
  const cfg = INDUSTRY_BRAND_MAP[industry] ?? INDUSTRY_BRAND_MAP[IndustryType.EDUCATION];
  const name = tenant?.name ?? 'Beacon Academy & Institute';
  const slug = tenant?.slug ?? 'beacon-academy';
  const domainRoot = `${slug.replace(/-/g, '')}.com`;

  const defaultFields: ICustomBrandField[] =
    industry === IndustryType.RESIDENTIAL_COLLEGE
      ? [
          {
            id: 'mob-aishe',
            key: 'aishe_code',
            label: 'AISHE Code',
            value: 'C-2026-NALANDA',
            fieldType: 'badge',
            visibilityScopes: ['login', 'portal', 'gate_pass', 'receipt', 'mobile'],
            sortOrder: 1,
            isActive: true,
          },
          {
            id: 'mob-warden',
            key: 'warden_helpline',
            label: '24x7 Warden Helpline',
            value: '+91 98001 44550',
            fieldType: 'text',
            visibilityScopes: ['login', 'portal', 'gate_pass', 'mobile'],
            sortOrder: 2,
            isActive: true,
          },
        ]
      : [];

  return {
    enabled: true,
    appName: name.slice(0, 28),
    tagline: `${cfg.workspace} Portal & Operations`,
    customDomain: tenant?.customDomain || `${cfg.prefix}.${domainRoot}`,
    domainVerified: Boolean(tenant?.customDomain),
    cnameTarget: 'cname.businessos.io',
    verificationToken: `bos-verify=${slug}`,
    logoUri: tenant?.logoUri,
    primaryColor: cfg.primary,
    secondaryColor: cfg.secondary,
    welcomeHeadline: `Welcome to ${name}`,
    welcomeDescription: `Sign in to access personalized ${cfg.workspace.toLowerCase()} workflows, schedules, receipts, and updates.`,
    supportEmail: tenant?.organizationProfile?.officialEmail || `support@${domainRoot}`,
    supportPhone: tenant?.organizationProfile?.supportPhone || '+91 80 4120 8899',
    legalName: tenant?.organizationProfile?.legalName || name,
    addressSummary:
      tenant?.organizationProfile?.address?.city
        ? `${tenant.organizationProfile.address.line1 || ''}, ${tenant.organizationProfile.address.city}`
        : `${name} Main Campus`,
    footerText: `© 2026 ${name}. Secure client workspace.`,
    terminology: {
      customerLabel: cfg.customer,
      staffLabel: cfg.staff,
      workspaceLabel: cfg.workspace,
    },
    hidePlatformBadge: false,
    customVisibleFields: tenant?.organizationProfile?.customVisibleFields ?? defaultFields,
  };
}

export function resolveMobileBranding(tenant?: ITenant | null): IWhiteLabelBranding {
  const defaults = buildDefaultMobileBranding(tenant);
  if (!tenant?.branding) return defaults;
  const entitlements = resolveMobileEntitlements(tenant);
  return {
    ...defaults,
    ...tenant.branding,
    customDomain: tenant.branding.customDomain ?? tenant.customDomain ?? defaults.customDomain,
    legalName: tenant.branding.legalName ?? tenant.organizationProfile?.legalName ?? defaults.legalName,
    supportPhone: tenant.branding.supportPhone ?? tenant.organizationProfile?.supportPhone ?? defaults.supportPhone,
    customVisibleFields:
      tenant.branding.customVisibleFields ??
      tenant.organizationProfile?.customVisibleFields ??
      defaults.customVisibleFields,
    hidePlatformBadge:
      Boolean(tenant.branding.hidePlatformBadge) &&
      Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed),
    terminology: {
      ...defaults.terminology,
      ...(tenant.branding.terminology ?? {}),
    },
  };
}
