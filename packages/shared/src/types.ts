import {
  UserRole,
  IndustryType,
  SubscriptionPlanTier,
  SubscriptionStatus,
  TenantStatus,
  CustomFieldType,
  PermissionAction,
} from './enums';

export interface IUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  isPlatformAdmin: boolean;
  avatarUrl?: string;
  isActive: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ITenantMembership {
  id: string;
  tenantId: string;
  userId: string;
  role: UserRole;
  branchIds: string[]; // Branch access restriction: empty means all branches
  departmentId?: string;
  title?: string;
  isActive: boolean;
  joinedAt: string;
}

export type CustomBrandFieldScope =
  | 'login'
  | 'sidebar'
  | 'portal'
  | 'receipt'
  | 'gate_pass'
  | 'email'
  | 'mobile';

export interface ICustomBrandField {
  id: string;
  key: string;
  label: string;
  value: string;
  fieldType: 'text' | 'link' | 'badge' | 'date';
  visibilityScopes: CustomBrandFieldScope[];
  sortOrder: number;
  isActive: boolean;
}

export interface IOrganizationAddress {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface IOrganizationProfile {
  legalName?: string;
  officialEmail?: string;
  supportPhone?: string;
  address?: IOrganizationAddress;
  registrationCode?: string;
  affiliationCode?: string;
  signatoryName?: string;
  signatoryTitle?: string;
  signatoryStampUrl?: string;
  customVisibleFields?: ICustomBrandField[];
}

export interface IWhiteLabelTerminology {
  customerLabel: string;
  staffLabel: string;
  workspaceLabel: string;
}

export type LoginLayoutPreset = 'SPLIT' | 'CENTERED' | 'GLASS_HERO';
export type LoginThemeMode = 'LIGHT' | 'DARK';
export type LoginPageBgType = 'SOLID' | 'GRADIENT' | 'IMAGE';

export interface ILoginFeatureCard {
  title: string;
  description: string;
  icon?: string;
}

export interface ILoginExperienceConfig {
  layout?: LoginLayoutPreset;
  themeMode?: LoginThemeMode;
  pageBackgroundType?: LoginPageBgType;
  pageBackgroundColor?: string;
  pageBackgroundGradient?: string;
  pageBackgroundImageUrl?: string;
  pageBackgroundOverlayOpacity?: number;
  cardBackgroundColor?: string;
  cardTextColor?: string;
  leftPanelTextColor?: string;
  badgeText?: string;
  formPillText?: string;
  formHeading?: string;
  formSubtitle?: string;
  emailPlaceholder?: string;
  passwordPlaceholder?: string;
  submitButtonText?: string;
  footerLeftText?: string;
  footerRightText?: string;
  announcementBanner?: string;
  supportLinkLabel?: string;
  supportLinkUrl?: string;
  hidePlatformNavbar?: boolean;
  showFeatureCards?: boolean;
  featureCards?: ILoginFeatureCard[];
}

export interface IWhiteLabelBranding {
  enabled: boolean;
  appName: string;
  tagline: string;
  customDomain: string;
  domainVerified: boolean;
  cnameTarget: string;
  verificationToken: string;
  sslStatus?: 'pending' | 'active' | 'failed';
  verifiedAt?: string;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  welcomeHeadline: string;
  welcomeDescription: string;
  supportEmail: string;
  supportPhone?: string;
  legalName?: string;
  addressSummary?: string;
  footerText: string;
  terminology: IWhiteLabelTerminology;
  hidePlatformBadge?: boolean;
  customVisibleFields?: ICustomBrandField[];
  loginExperience?: ILoginExperienceConfig;
}

export interface ISubscriptionFeatureFlags {
  customDomainEnabled: boolean;
  hidePlatformBadgeAllowed: boolean;
  customBrandFieldsEnabled: boolean;
  loginCustomizationEnabled?: boolean;
  advancedAnalytics: boolean;
  multiBranchEnabled: boolean;
  apiWebhookAccess: boolean;
}

export interface ISubscriptionQuotas {
  maxUsers: number;
  maxCustomersOrStudents: number;
  maxBranches: number;
  maxCustomBrandFields: number;
  maxStorageMb: number;
}

export interface ISubscriptionPlan {
  id: string;
  code: string;
  name: string;
  tier: SubscriptionPlanTier;
  tagline: string;
  priceMonthly: number;
  priceAnnual: number;
  currency: string;
  isActive: boolean;
  isDefault?: boolean;
  isPopular?: boolean;
  sortOrder: number;
  industryScope: 'ALL' | IndustryType[];
  allowedModules: string[];
  featureFlags: ISubscriptionFeatureFlags;
  quotas: ISubscriptionQuotas;
  createdAt?: string;
  updatedAt?: string;
}

export interface ITenantSubscriptionOverrides {
  extraModules?: string[];
  blockedModules?: string[];
  featureFlags?: Partial<ISubscriptionFeatureFlags>;
  quotas?: Partial<ISubscriptionQuotas>;
}

export interface ITenantSubscription {
  planId: string;
  planCode: string;
  planName?: string;
  tier?: SubscriptionPlanTier;
  status: SubscriptionStatus;
  billingCycle: 'monthly' | 'annual';
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  overrides?: ITenantSubscriptionOverrides;
}

export interface ITenantEntitlements {
  planId: string;
  planCode: string;
  planName: string;
  tier: SubscriptionPlanTier;
  status: SubscriptionStatus;
  allowedModules: string[];
  blockedModules?: string[];
  allowAllModules: boolean;
  featureFlags: ISubscriptionFeatureFlags;
  quotas: ISubscriptionQuotas;
}

export interface IPublicTenantResolution {
  tenantId?: string;
  tenantSlug: string;
  tenantName: string;
  industry: IndustryType;
  status: TenantStatus;
  website?: string;
  organizationProfile?: Pick<
    IOrganizationProfile,
    'legalName' | 'officialEmail' | 'supportPhone' | 'address' | 'registrationCode' | 'affiliationCode'
  >;
  branding: IWhiteLabelBranding;
  customVisibleFields: ICustomBrandField[];
  allowHidePlatformBadge?: boolean;
  allowLoginCustomization?: boolean;
}

export interface ITenantSecurityPolicy {
  dataRegion?: string;
  companySize?: string;
  mfaRequired?: boolean;
  ssoEnabled?: boolean;
  allowedEmailDomain?: string;
}

export interface IIndustryBlueprintModuleItem {
  key: string;
  label: string;
  group: string;
  href: string;
  badge?: string;
  tier?: SubscriptionPlanTier;
}

export interface IIndustryBlueprintEntityField {
  entityName: string;
  name: string;
  fieldKey: string;
  fieldType: CustomFieldType;
  required: boolean;
  options?: string[];
}

export interface IIndustryBlueprintRoleTemplate {
  role: UserRole;
  label: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canExport: boolean;
}

export interface ICustomIndustryBlueprint {
  id: string;
  code: string;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  accentColor: string;
  iconName: string;
  baseIndustry: IndustryType;
  defaultCurrency: string;
  defaultTimezone: string;
  complianceStandards: string[];
  terminology: IWhiteLabelTerminology & {
    unitLabel?: string;
    recordLabel?: string;
  };
  modules: IIndustryBlueprintModuleItem[];
  defaultCustomBrandFields: ICustomBrandField[];
  entitySchemaFields: IIndustryBlueprintEntityField[];
  defaultRoles: IIndustryBlueprintRoleTemplate[];
  defaultKpis: { label: string; metricHint: string }[];
  defaultPlanCode: string;
  version: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ITenant {
  id: string;
  name: string;
  slug: string;
  industry: IndustryType;
  industryBlueprintCode?: string;
  ownerId: string;
  status: TenantStatus;
  statusReason?: string;
  logoUrl?: string;
  customDomain?: string;
  website?: string;
  taxIdentifier?: string;
  currency: string;
  timezone: string;
  enabledModules: string[];
  branding?: IWhiteLabelBranding;
  organizationProfile?: IOrganizationProfile;
  subscription?: ITenantSubscription;
  entitlements?: ITenantEntitlements;
  securityPolicy?: ITenantSecurityPolicy;
  settings: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface IBranch {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  isMainBranch: boolean;
  address?: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  phone?: string;
  email?: string;
  isActive: boolean;
  createdAt: string;
}

export interface IBranchOverviewItem {
  branchId: string;
  name: string;
  code: string;
  isMainBranch: boolean;
  isActive: boolean;
  membersCount: number;
  staffCount: number;
  studentAccountsCount: number;
  totalFeeCollected: number;
  totalExpensesBooked: number;
}

export interface IPermission {
  module: string;
  resource: string;
  actions: PermissionAction[];
}

export interface IRoleDefinition {
  id: string;
  tenantId?: string; // null for platform system roles
  name: string;
  description?: string;
  role: UserRole;
  permissions: IPermission[];
  isCustom: boolean;
}

export interface ICustomFieldOption {
  label: string;
  value: string;
}

export interface ICustomFieldValidation {
  required?: boolean;
  min?: number;
  max?: number;
  regex?: string;
  options?: ICustomFieldOption[];
}

export interface ICustomField {
  id: string;
  tenantId: string;
  module: string;
  entityName: string;
  name: string;
  fieldKey: string;
  fieldType: CustomFieldType;
  validation?: ICustomFieldValidation;
  defaultValue?: any;
  order: number;
  isVisible: boolean;
  isFilterable: boolean;
  createdAt: string;
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface IAuthenticatedUserSession {
  user: IUser;
  activeMembership?: ITenantMembership;
  activeTenant?: ITenant;
  availableTenants: {
    tenant: ITenant;
    membership: ITenantMembership;
  }[];
  tokens: IAuthTokens;
}

export interface ITenantContext {
  tenantId: string;
  branchId?: string;
  userId: string;
  role: UserRole;
  permissions: IPermission[];
}

export interface IApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}
