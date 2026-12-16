import {
  formatOrganizationAddress,
  ILoginExperienceConfig,
  IndustryType,
  ITenant,
  IWhiteLabelBranding,
  ICustomBrandField,
} from '@businessos/shared';

export const DEFAULT_LOGIN_EXPERIENCE: Required<
  Pick<
    ILoginExperienceConfig,
    | 'layout'
    | 'themeMode'
    | 'pageBackgroundType'
    | 'pageBackgroundColor'
    | 'pageBackgroundGradient'
    | 'pageBackgroundImageUrl'
    | 'pageBackgroundOverlayOpacity'
    | 'cardBackgroundColor'
    | 'cardTextColor'
    | 'leftPanelTextColor'
    | 'badgeText'
    | 'formPillText'
    | 'formHeading'
    | 'formSubtitle'
    | 'emailPlaceholder'
    | 'passwordPlaceholder'
    | 'submitButtonText'
    | 'footerLeftText'
    | 'footerRightText'
    | 'announcementBanner'
    | 'supportLinkLabel'
    | 'supportLinkUrl'
    | 'hidePlatformNavbar'
    | 'showFeatureCards'
    | 'featureCards'
  >
> = {
  layout: 'SPLIT',
  themeMode: 'LIGHT',
  pageBackgroundType: 'GRADIENT',
  pageBackgroundColor: '#F8FAFC',
  pageBackgroundGradient: 'linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 55%, #E0F2FE 100%)',
  pageBackgroundImageUrl: '',
  pageBackgroundOverlayOpacity: 50,
  cardBackgroundColor: '#FFFFFF',
  cardTextColor: '#0F172A',
  leftPanelTextColor: '#FFFFFF',
  badgeText: 'Single Sign-In',
  formPillText: 'Common Sign In',
  formHeading: '',
  formSubtitle: 'Enter your email and password to access your workspace.',
  emailPlaceholder: 'you@organization.com',
  passwordPlaceholder: 'Enter your password',
  submitButtonText: 'Sign In',
  footerLeftText: 'Unified Credential Auth',
  footerRightText: 'All Portals Connected',
  announcementBanner: '',
  supportLinkLabel: '',
  supportLinkUrl: '',
  hidePlatformNavbar: false,
  showFeatureCards: true,
  featureCards: [
    {
      title: 'Role & Department Routing',
      description: 'Your credentials resolve your workspace, role permissions, and portal automatically.',
      icon: 'ShieldCheck',
    },
    {
      title: 'All Workspaces & Portals',
      description: 'Unified sign-in for administrators, staff, faculty, students, parents, and clients.',
      icon: 'Layers',
    },
    {
      title: 'White-Label Domain Aware',
      description: 'Tailored organization branding, security policies, and custom domain identity.',
      icon: 'Globe',
    },
  ],
};

export function resolveLoginExperience(
  branding?: Partial<IWhiteLabelBranding> | null,
): typeof DEFAULT_LOGIN_EXPERIENCE {
  const cfg = branding?.loginExperience || {};
  const isDark = cfg.themeMode === 'DARK';
  return {
    ...DEFAULT_LOGIN_EXPERIENCE,
    ...cfg,
    pageBackgroundColor:
      cfg.pageBackgroundColor || (isDark ? '#020617' : DEFAULT_LOGIN_EXPERIENCE.pageBackgroundColor),
    pageBackgroundGradient:
      cfg.pageBackgroundGradient ||
      (isDark
        ? 'linear-gradient(135deg, #020617 0%, #0F172A 60%, #1E1B4B 100%)'
        : DEFAULT_LOGIN_EXPERIENCE.pageBackgroundGradient),
    cardBackgroundColor:
      cfg.cardBackgroundColor || (isDark ? '#0F172A' : DEFAULT_LOGIN_EXPERIENCE.cardBackgroundColor),
    cardTextColor:
      cfg.cardTextColor || (isDark ? '#F8FAFC' : DEFAULT_LOGIN_EXPERIENCE.cardTextColor),
    leftPanelTextColor:
      cfg.leftPanelTextColor || DEFAULT_LOGIN_EXPERIENCE.leftPanelTextColor,
    featureCards:
      cfg.featureCards && cfg.featureCards.length > 0
        ? cfg.featureCards
        : DEFAULT_LOGIN_EXPERIENCE.featureCards,
  };
}

export const WEB_BRAND_PRESETS = [
  { name: 'Oxford Indigo', primary: '#4F46E5', secondary: '#1E293B' },
  { name: 'Clinical Sky', primary: '#0284C7', secondary: '#0F172A' },
  { name: 'Broker Emerald', primary: '#059669', secondary: '#064E3B' },
  { name: 'Commerce Blue', primary: '#2563EB', secondary: '#1E3A8A' },
  { name: 'Hospitality Amber', primary: '#D97706', secondary: '#78350F' },
  { name: 'Agency Violet', primary: '#7C3AED', secondary: '#4C1D95' },
  { name: 'IronCore Crimson', primary: '#E11D48', secondary: '#18181B' },
  { name: 'Skyline Azure', primary: '#0EA5E9', secondary: '#0F172A' },
  { name: 'Harvard Crimson', primary: '#BE123C', secondary: '#881337' },
  { name: 'Executive Slate', primary: '#0F172A', secondary: '#334155' },
];

const DEFAULTS_BY_INDUSTRY: Record<
  IndustryType,
  {
    primary: string;
    secondary: string;
    domainPrefix: string;
    customerLabel: string;
    staffLabel: string;
    workspaceLabel: string;
  }
> = {
  [IndustryType.EDUCATION]: {
    primary: '#4F46E5',
    secondary: '#1E293B',
    domainPrefix: 'school',
    customerLabel: 'Student',
    staffLabel: 'Teacher',
    workspaceLabel: 'School',
  },
  [IndustryType.RESIDENTIAL_COLLEGE]: {
    primary: '#0F766E',
    secondary: '#0F172A',
    domainPrefix: 'campus',
    customerLabel: 'Hosteller',
    staffLabel: 'Warden & Faculty',
    workspaceLabel: 'Campus',
  },
  [IndustryType.HEALTHCARE]: {
    primary: '#0284C7',
    secondary: '#0F172A',
    domainPrefix: 'care',
    customerLabel: 'Patient',
    staffLabel: 'Physician',
    workspaceLabel: 'Clinic',
  },
  [IndustryType.REAL_ESTATE]: {
    primary: '#059669',
    secondary: '#064E3B',
    domainPrefix: 'deals',
    customerLabel: 'Client',
    staffLabel: 'Broker',
    workspaceLabel: 'Brokerage',
  },
  [IndustryType.RETAIL_WHOLESALE]: {
    primary: '#2563EB',
    secondary: '#1E3A8A',
    domainPrefix: 'shop',
    customerLabel: 'Customer',
    staffLabel: 'Cashier',
    workspaceLabel: 'Store',
  },
  [IndustryType.RESTAURANT_HOTEL]: {
    primary: '#D97706',
    secondary: '#78350F',
    domainPrefix: 'stay',
    customerLabel: 'Guest',
    staffLabel: 'Hospitality Staff',
    workspaceLabel: 'Property',
  },
  [IndustryType.SERVICE_AGENCY]: {
    primary: '#7C3AED',
    secondary: '#4C1D95',
    domainPrefix: 'client',
    customerLabel: 'Client',
    staffLabel: 'Creative',
    workspaceLabel: 'Studio',
  },
  [IndustryType.GYM_FITNESS]: {
    primary: '#E11D48',
    secondary: '#18181B',
    domainPrefix: 'club',
    customerLabel: 'Member',
    staffLabel: 'Coach & Trainer',
    workspaceLabel: 'Fitness Club',
  },
  [IndustryType.APARTMENT_SOCIETY]: {
    primary: '#0EA5E9',
    secondary: '#0F172A',
    domainPrefix: 'living',
    customerLabel: 'Resident',
    staffLabel: 'Facility & Security',
    workspaceLabel: 'Society',
  },
  [IndustryType.CUSTOM]: {
    primary: '#2563EB',
    secondary: '#0F172A',
    domainPrefix: 'app',
    customerLabel: 'Customer',
    staffLabel: 'Member',
    workspaceLabel: 'Workspace',
  },
};

const DEFAULT_CUSTOM_FIELDS_BY_INDUSTRY: Partial<Record<IndustryType, ICustomBrandField[]>> = {
  [IndustryType.RESIDENTIAL_COLLEGE]: [
    {
      id: 'wl-aishe',
      key: 'aishe_code',
      label: 'AISHE / UGC Code',
      value: 'C-2026-NALANDA',
      fieldType: 'badge',
      visibilityScopes: ['login', 'portal', 'receipt', 'gate_pass', 'email', 'mobile'],
      sortOrder: 1,
      isActive: true,
    },
    {
      id: 'wl-warden-desk',
      key: 'warden_helpline',
      label: '24x7 Chief Warden Helpline',
      value: '+91 98001 44550',
      fieldType: 'text',
      visibilityScopes: ['login', 'sidebar', 'portal', 'gate_pass', 'mobile'],
      sortOrder: 2,
      isActive: true,
    },
  ],
  [IndustryType.EDUCATION]: [
    {
      id: 'wl-udise',
      key: 'affiliation_code',
      label: 'Board Affiliation No.',
      value: 'CBSE-2026-8812',
      fieldType: 'badge',
      visibilityScopes: ['login', 'portal', 'receipt', 'email', 'mobile'],
      sortOrder: 1,
      isActive: true,
    },
  ],
  [IndustryType.HEALTHCARE]: [
    {
      id: 'wl-nabh',
      key: 'nabh_code',
      label: 'Clinical Reg / NABH',
      value: 'NABH-CLINIC-9941',
      fieldType: 'badge',
      visibilityScopes: ['login', 'portal', 'receipt', 'mobile'],
      sortOrder: 1,
      isActive: true,
    },
  ],
  [IndustryType.GYM_FITNESS]: [
    {
      id: 'wl-gym-access',
      key: 'access_hours',
      label: '24/7 QR Access Desk',
      value: 'OPEN 24x7 • SMART TURNSTILE',
      fieldType: 'badge',
      visibilityScopes: ['login', 'portal', 'gate_pass', 'mobile'],
      sortOrder: 1,
      isActive: true,
    },
  ],
  [IndustryType.APARTMENT_SOCIETY]: [
    {
      id: 'wl-rwa-reg',
      key: 'rwa_reg_no',
      label: 'RWA Society Reg. No.',
      value: 'RWA-OD-2026-480',
      fieldType: 'badge',
      visibilityScopes: ['login', 'portal', 'receipt', 'gate_pass', 'mobile'],
      sortOrder: 1,
      isActive: true,
    },
  ],
};

export function buildDefaultTenantBranding(
  tenant?: Partial<
    Pick<ITenant, 'name' | 'slug' | 'industry' | 'logoUrl' | 'customDomain' | 'organizationProfile'>
  > | null,
): IWhiteLabelBranding {
  const industry = (tenant?.industry as IndustryType) || IndustryType.EDUCATION;
  const cfg = DEFAULTS_BY_INDUSTRY[industry] || DEFAULTS_BY_INDUSTRY[IndustryType.CUSTOM];
  const name = tenant?.name || 'Beacon Academy & Institute';
  const slug = tenant?.slug || 'beacon-academy';
  const cleanDomainHost = `${slug.replace(/-/g, '')}.com`;

  const defaultFields = DEFAULT_CUSTOM_FIELDS_BY_INDUSTRY[industry] || [];

  return {
    enabled: true,
    appName: name.slice(0, 28),
    tagline: `${cfg.workspaceLabel} Self-Service & Operations`,
    customDomain: tenant?.customDomain || `${cfg.domainPrefix}.${cleanDomainHost}`,
    domainVerified: true,
    cnameTarget: 'cname.businessos.io',
    verificationToken: `bos-verify=${slug}`,
    sslStatus: 'active',
    logoUrl: tenant?.logoUrl || '',
    faviconUrl: tenant?.logoUrl || '',
    primaryColor: cfg.primary,
    secondaryColor: cfg.secondary,
    welcomeHeadline: `Welcome to ${name}`,
    welcomeDescription: `Sign in to view your personalized ${cfg.workspaceLabel.toLowerCase()} dashboard, schedules, documents, and updates.`,
    supportEmail: tenant?.organizationProfile?.officialEmail || `support@${cleanDomainHost}`,
    supportPhone: tenant?.organizationProfile?.supportPhone || '+91 80 4120 8899',
    legalName: tenant?.organizationProfile?.legalName || name,
    addressSummary:
      formatOrganizationAddress(tenant?.organizationProfile?.address) ||
      `${name} Main Campus & Administrative Block`,
    footerText: `© ${new Date().getFullYear()} ${name}. Powered securely on custom portal domain.`,
    terminology: {
      customerLabel: cfg.customerLabel,
      staffLabel: cfg.staffLabel,
      workspaceLabel: cfg.workspaceLabel,
    },
    hidePlatformBadge: false,
    customVisibleFields:
      tenant?.organizationProfile?.customVisibleFields || defaultFields,
  };
}

export function resolveTenantBranding(tenant?: ITenant | null): IWhiteLabelBranding {
  const defaults = buildDefaultTenantBranding(tenant);
  const customFields =
    tenant?.branding?.customVisibleFields ||
    tenant?.organizationProfile?.customVisibleFields ||
    defaults.customVisibleFields ||
    [];
  const addressSummary =
    formatOrganizationAddress(tenant?.organizationProfile?.address) ||
    tenant?.branding?.addressSummary ||
    defaults.addressSummary;

  if (!tenant?.branding) {
    return {
      ...defaults,
      addressSummary,
      customVisibleFields: customFields,
    };
  }

  const hideAllowed =
    tenant?.entitlements?.featureFlags?.hidePlatformBadgeAllowed ?? true;

  return {
    ...defaults,
    ...tenant.branding,
    customDomain: tenant.branding.customDomain ?? tenant.customDomain ?? defaults.customDomain,
    legalName:
      tenant.branding.legalName || tenant.organizationProfile?.legalName || tenant.name || defaults.legalName,
    supportPhone:
      tenant.branding.supportPhone || tenant.organizationProfile?.supportPhone || defaults.supportPhone,
    addressSummary,
    hidePlatformBadge: Boolean(tenant.branding.hidePlatformBadge) && hideAllowed,
    customVisibleFields: customFields,
    terminology: {
      ...defaults.terminology,
      ...(tenant.branding.terminology || {}),
    },
    loginExperience: tenant.branding.loginExperience,
  };
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

export function getRelativeLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0.2;
  const [r, g, b] = rgb.map((ch) => {
    const s = ch / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastTextColor(hex: string): '#FFFFFF' | '#0F172A' {
  return getRelativeLuminance(hex) > 0.45 ? '#0F172A' : '#FFFFFF';
}

export function hexToRgba(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return `rgba(79, 70, 229, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

export function normalizeClientHost(raw?: string | null): string {
  if (!raw) return '';
  let cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';

  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    try {
      cleaned = new URL(cleaned).hostname.toLowerCase();
    } catch {
      return '';
    }
  } else {
    cleaned = cleaned.split('/')[0] || '';
    cleaned = cleaned.split(':')[0] || '';
  }

  return cleaned.replace(/\.+$/, '').trim();
}

export function isPlatformRootHostClient(hostname?: string | null): boolean {
  const clean = normalizeClientHost(hostname);
  if (!clean) return true;

  const configuredPlatform = normalizeClientHost(process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || 'barinatech.online');
  const roots = new Set<string>([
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
  ]);

  if (configuredPlatform) {
    roots.add(configuredPlatform);
    roots.add(`www.${configuredPlatform}`);
    roots.add(`app.${configuredPlatform}`);
  }

  return roots.has(clean);
}

export function getScopedCustomDomainFromBrowser(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const domainQuery = normalizeClientHost(params.get('domain'));
    if (domainQuery && !isPlatformRootHostClient(domainQuery)) {
      return domainQuery;
    }
  } catch {
    // Ignore malformed query string cleanly
  }

  const host = normalizeClientHost(window.location.hostname);
  if (host && !isPlatformRootHostClient(host)) {
    return host;
  }

  return null;
}

export function doesTenantMatchScopedDomain(
  tenant: ITenant | null | undefined,
  scopedDomain?: string | null,
  scopedSlug?: string | null
): boolean {
  const cleanDomain = normalizeClientHost(scopedDomain);
  const cleanSlug = (scopedSlug || '').trim().toLowerCase();

  if (cleanDomain) {
    if (!tenant) return false;
    const tenantDomain = normalizeClientHost(
      tenant.customDomain || tenant.branding?.customDomain
    );
    return Boolean(tenantDomain && tenantDomain === cleanDomain);
  }

  if (cleanSlug) {
    if (!tenant) return false;
    return tenant.slug?.toLowerCase() === cleanSlug;
  }

  return true;
}
