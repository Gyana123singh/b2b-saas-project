import { SubscriptionPlanTier, SubscriptionStatus } from './enums';
import {
  CustomBrandFieldScope,
  ICustomBrandField,
  IOrganizationAddress,
  ISubscriptionFeatureFlags,
  ISubscriptionPlan,
  ISubscriptionQuotas,
  ITenant,
  ITenantEntitlements,
} from './types';

export const DEFAULT_SUBSCRIPTION_PLANS: ISubscriptionPlan[] = [
  {
    id: 'plan-starter',
    code: 'STARTER',
    name: 'Starter Plan',
    tier: SubscriptionPlanTier.STARTER,
    tagline: 'Core operations, attendance, student/customer records & essential billing.',
    priceMonthly: 49,
    priceAnnual: 490,
    currency: 'USD',
    isActive: true,
    isDefault: true,
    sortOrder: 1,
    industryScope: 'ALL',
    allowedModules: [
      'dashboard',
      'portal',
      'branches',
      'settings',
      'students',
      'attendance',
      'my-hr',
      'hrms-lifecycle',
      'payroll',
      'fees',
      'courses',
      'employees',
      'leads',
      'contacts',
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
      'gym-members',
      'gym-memberships',
      'gym-checkins',
      'apt-units',
      'apt-gate',
      'apt-maintenance',
    ],
    featureFlags: {
      customDomainEnabled: false,
      hidePlatformBadgeAllowed: false,
      customBrandFieldsEnabled: true,
      loginCustomizationEnabled: false,
      advancedAnalytics: false,
      multiBranchEnabled: false,
      apiWebhookAccess: false,
    },
    quotas: {
      maxUsers: 15,
      maxCustomersOrStudents: 250,
      maxBranches: 1,
      maxCustomBrandFields: 3,
      maxStorageMb: 2048,
    },
  },
  {
    id: 'plan-growth',
    code: 'GROWTH',
    name: 'Growth Plan',
    tier: SubscriptionPlanTier.GROWTH,
    tagline: 'Custom domain support, hostel/mess & operational suites, multi-campus scaling.',
    priceMonthly: 149,
    priceAnnual: 1490,
    currency: 'USD',
    isActive: true,
    isPopular: true,
    sortOrder: 2,
    industryScope: 'ALL',
    allowedModules: [
      'dashboard',
      'portal',
      'branches',
      'settings',
      'students',
      'attendance',
      'my-hr',
      'hrms-lifecycle',
      'payroll',
      'fees',
      'courses',
      'batches',
      'admissions',
      'college-admissions',
      'teachers',
      'teacher-workspace',
      'class-teacher-workspace',
      'timetable',
      'lms',
      'library',
      'transport',
      'hostel',
      'hostel-attendance',
      'hostel-complaints',
      'mess-management',
      'leave-approvals',
      'gate-security',
      'warden-portal',
      'student-portal',
      'parent-portal',
      'teacher-portal',
      'parent-communication',
      'finance-portal',
      'finance/accounts',
      'finance/receivables',
      'employees',
      'leads',
      'contacts',
      'companies',
      'deals',
      'properties',
      'listings',
      'site-visits',
      'rental-management',
      'commissions',
      'brokers',
      'billing',
      'patients',
      'appointments',
      'doctors',
      'consultations',
      'prescriptions',
      'medical-records',
      'medical-billing',
      'products',
      'pos',
      'orders',
      'inventory',
      'low-stock',
      'suppliers',
      'purchase-orders',
      'returns',
      'menu',
      'tables',
      'kds',
      'reservations',
      'front-office',
      'rooms',
      'bookings',
      'clients',
      'projects',
      'tasks',
      'timesheets',
      'retainers',
      'reports',
      'documents',
      'gym-members',
      'gym-memberships',
      'gym-checkins',
      'gym-classes',
      'gym-trainers',
      'gym-workouts',
      'gym-equipment',
      'gym-billing',
      'apt-units',
      'apt-gate',
      'apt-staff',
      'apt-maintenance',
      'apt-helpdesk',
      'apt-amenities',
      'apt-community',
      'apt-parking',
    ],
    featureFlags: {
      customDomainEnabled: true,
      hidePlatformBadgeAllowed: false,
      customBrandFieldsEnabled: true,
      loginCustomizationEnabled: false,
      advancedAnalytics: true,
      multiBranchEnabled: true,
      apiWebhookAccess: false,
    },
    quotas: {
      maxUsers: 100,
      maxCustomersOrStudents: 2500,
      maxBranches: 5,
      maxCustomBrandFields: 10,
      maxStorageMb: 20480,
    },
  },
  {
    id: 'plan-enterprise',
    code: 'ENTERPRISE',
    name: 'Enterprise White-Label',
    tier: SubscriptionPlanTier.ENTERPRISE,
    tagline: 'Unrestricted modules, full white-label badge removal, custom domains & API.',
    priceMonthly: 399,
    priceAnnual: 3990,
    currency: 'USD',
    isActive: true,
    sortOrder: 3,
    industryScope: 'ALL',
    allowedModules: ['*'],
    featureFlags: {
      customDomainEnabled: true,
      hidePlatformBadgeAllowed: true,
      customBrandFieldsEnabled: true,
      loginCustomizationEnabled: true,
      advancedAnalytics: true,
      multiBranchEnabled: true,
      apiWebhookAccess: true,
    },
    quotas: {
      maxUsers: 999999,
      maxCustomersOrStudents: 999999,
      maxBranches: 500,
      maxCustomBrandFields: 50,
      maxStorageMb: 204800,
    },
  },
];

/**
 * Normalizes a Next.js route href or module key (strips leading slash and query string).
 */
export function normalizeModuleKey(hrefOrKey: string): string {
  return (hrefOrKey || '')
    .trim()
    .split('?')[0]
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

/**
 * Formats an organization address object into a clean single-line summary.
 */
export function formatOrganizationAddress(address?: IOrganizationAddress): string {
  if (!address) return '';
  return [address.line1, address.line2, address.city, address.state, address.postalCode, address.country]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(', ');
}

/**
 * Resolves effective module access, white-label feature flags, and quotas for a tenant
 * by merging the Super-Admin-assigned subscription plan with any per-tenant overrides.
 */
export function resolveTenantEntitlements(
  tenant?: Partial<Pick<ITenant, 'subscription' | 'entitlements' | 'settings'>> | null,
  plan?: ISubscriptionPlan | null,
  plansCatalog: ISubscriptionPlan[] = DEFAULT_SUBSCRIPTION_PLANS,
): ITenantEntitlements {
  const matchedPlan =
    plan ||
    plansCatalog.find(
      (p) =>
        (tenant?.subscription?.planId && p.id === tenant.subscription.planId) ||
        (tenant?.subscription?.planCode &&
          p.code.toUpperCase() === tenant.subscription.planCode.toUpperCase()),
    ) ||
    plansCatalog.find((p) => {
      const legacyName = String(tenant?.settings?.plan || '').toLowerCase();
      if (!legacyName) return false;
      return (
        p.code.toLowerCase() === legacyName ||
        p.name.toLowerCase().includes(legacyName) ||
        (legacyName.includes('institutional') && p.tier === SubscriptionPlanTier.ENTERPRISE)
      );
    }) ||
    plansCatalog.find((p) => p.tier === SubscriptionPlanTier.ENTERPRISE) ||
    plansCatalog[0];

  const overrides = tenant?.subscription?.overrides;
  const blocked = new Set((overrides?.blockedModules || []).map(normalizeModuleKey));
  const extra = (overrides?.extraModules || []).map(normalizeModuleKey);
  const baseModules = (matchedPlan.allowedModules || []).map((m) => (m === '*' ? '*' : normalizeModuleKey(m)));
  const allowAllModules = (baseModules.includes('*') || extra.includes('*')) && !blocked.has('*');

  const combinedModules = Array.from(new Set([...baseModules, ...extra])).filter(
    (m) => m !== '*' && !blocked.has(m),
  );

  const featureFlags: ISubscriptionFeatureFlags = {
    ...matchedPlan.featureFlags,
    ...(overrides?.featureFlags || {}),
    loginCustomizationEnabled: Boolean(
      overrides?.featureFlags?.loginCustomizationEnabled ??
        matchedPlan.featureFlags.loginCustomizationEnabled ??
        matchedPlan.tier === SubscriptionPlanTier.ENTERPRISE,
    ),
  };

  const quotas: ISubscriptionQuotas = {
    ...matchedPlan.quotas,
    ...(overrides?.quotas || {}),
  };

  return {
    planId: matchedPlan.id,
    planCode: matchedPlan.code,
    planName: matchedPlan.name,
    tier: matchedPlan.tier,
    status: tenant?.subscription?.status || SubscriptionStatus.ACTIVE,
    allowedModules: allowAllModules ? ['*'] : combinedModules,
    blockedModules: Array.from(blocked),
    allowAllModules,
    featureFlags,
    quotas,
  };
}

/**
 * Checks whether a route path or module key is permitted by the tenant's Super Admin subscription plan.
 */
export function isModuleAllowedByEntitlements(
  hrefOrKey: string,
  entitlements?: ITenantEntitlements | null,
): boolean {
  if (!entitlements) return true;
  const normalized = normalizeModuleKey(hrefOrKey);
  if (!normalized) return true;

  const blocked = (entitlements.blockedModules || []).map(normalizeModuleKey);
  if (blocked.some((b) => b === normalized || normalized.startsWith(`${b}/`))) {
    return false;
  }

  const allowed = (entitlements.allowedModules || []).map((m) =>
    m === '*' ? '*' : normalizeModuleKey(m),
  );
  if (entitlements.allowAllModules || allowed.includes('*')) {
    return true;
  }

  return allowed.some((entry) => entry === normalized || normalized.startsWith(`${entry}/`));
}

/**
 * Returns active custom visible branding fields for a tenant filtered by surface scope.
 */
export function getCustomVisibleFields(
  tenant?: Partial<Pick<ITenant, 'branding' | 'organizationProfile'>> | null,
  scope?: CustomBrandFieldScope,
): ICustomBrandField[] {
  const fields =
    tenant?.organizationProfile?.customVisibleFields ||
    tenant?.branding?.customVisibleFields ||
    [];

  return fields
    .filter((f) => f && f.isActive && f.value?.trim())
    .filter((f) => !scope || (f.visibilityScopes || []).includes(scope))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}
