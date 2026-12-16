import { z } from 'zod';
import { UserRole, IndustryType, CustomFieldType, SubscriptionPlanTier, SubscriptionStatus } from './enums';
import { StaffPasswordSchema } from './staff';

// ==========================================
// AUTHENTICATION SCHEMAS
// ==========================================

export const RegisterUserSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters').max(50),
  lastName: z.string().min(2, 'Last name must be at least 2 characters').max(50),
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  businessName: z.string().min(2, 'Business name must be at least 2 characters').max(100),
  industry: z.nativeEnum(IndustryType),
  phone: z.string().optional(),
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
  customDomain: z.string().trim().max(255).optional(),
  tenantSlug: z.string().trim().max(100).optional(),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// ==========================================
// TENANT SCHEMAS
// ==========================================

export const CreateTenantSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and dashes'),
  industry: z.nativeEnum(IndustryType),
  currency: z.string().length(3).default('USD'),
  timezone: z.string().default('UTC'),
});

const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;
const hostnameRegex = /^$|^(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/;
const optNullish = <T extends z.ZodTypeAny>(schema: T) =>
  schema.nullish().transform((val): z.infer<T> | undefined => (val === null ? undefined : val));

export const CustomBrandFieldScopeSchema = z.enum([
  'login',
  'sidebar',
  'portal',
  'receipt',
  'gate_pass',
  'email',
  'mobile',
]);

export const CustomBrandFieldSchema = z.object({
  id: z.string().trim().min(1).max(64),
  key: z.string().trim().min(1).max(64).regex(/^[a-zA-Z0-9_.-]+$/, 'Use alphanumeric/underscore/dash keys'),
  label: z.string().trim().min(1, 'Field label is required').max(60),
  value: z.string().trim().min(1, 'Field value is required').max(240),
  fieldType: z.enum(['text', 'link', 'badge', 'date']).default('text'),
  visibilityScopes: z.array(CustomBrandFieldScopeSchema).default(['portal', 'receipt']),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const OrganizationAddressSchema = z.object({
  line1: optNullish(z.string().trim().max(160)),
  line2: optNullish(z.string().trim().max(160)),
  city: optNullish(z.string().trim().max(80)),
  state: optNullish(z.string().trim().max(80)),
  postalCode: optNullish(z.string().trim().max(24)),
  country: optNullish(z.string().trim().max(80)),
});

export const OrganizationProfileSchema = z.object({
  legalName: optNullish(z.string().trim().max(160)),
  officialEmail: optNullish(z.string().trim().email('Invalid official email').toLowerCase().or(z.literal(''))),
  supportPhone: optNullish(z.string().trim().max(40)),
  address: optNullish(OrganizationAddressSchema),
  registrationCode: optNullish(z.string().trim().max(80)),
  affiliationCode: optNullish(z.string().trim().max(80)),
  signatoryName: optNullish(z.string().trim().max(100)),
  signatoryTitle: optNullish(z.string().trim().max(100)),
  signatoryStampUrl: optNullish(z.string().trim().max(250000)),
  customVisibleFields: z.array(CustomBrandFieldSchema).max(100).optional(),
});

export const LoginFeatureCardSchema = z.object({
  title: z.string().trim().min(1).max(60),
  description: z.string().trim().min(1).max(160),
  icon: z.string().trim().max(30).optional(),
});

export const LoginExperienceConfigSchema = z.object({
  layout: z.enum(['SPLIT', 'CENTERED', 'GLASS_HERO']).default('SPLIT'),
  themeMode: z.enum(['LIGHT', 'DARK']).default('LIGHT'),
  pageBackgroundType: z.enum(['SOLID', 'GRADIENT', 'IMAGE']).default('GRADIENT'),
  pageBackgroundColor: z.string().trim().regex(hexColorRegex).optional(),
  pageBackgroundGradient: z.string().trim().max(260).optional(),
  pageBackgroundImageUrl: z.string().trim().max(250000).optional(),
  pageBackgroundOverlayOpacity: z.number().min(0).max(90).optional(),
  cardBackgroundColor: z.string().trim().regex(hexColorRegex).optional(),
  cardTextColor: z.string().trim().regex(hexColorRegex).optional(),
  leftPanelTextColor: z.string().trim().regex(hexColorRegex).optional(),
  badgeText: z.string().trim().max(40).optional(),
  formPillText: z.string().trim().max(40).optional(),
  formHeading: z.string().trim().max(100).optional(),
  formSubtitle: z.string().trim().max(200).optional(),
  emailPlaceholder: z.string().trim().max(80).optional(),
  passwordPlaceholder: z.string().trim().max(80).optional(),
  submitButtonText: z.string().trim().max(40).optional(),
  footerLeftText: z.string().trim().max(60).optional(),
  footerRightText: z.string().trim().max(60).optional(),
  announcementBanner: z.string().trim().max(180).optional(),
  supportLinkLabel: z.string().trim().max(50).optional(),
  supportLinkUrl: z.string().trim().max(240).optional(),
  hidePlatformNavbar: z.boolean().optional(),
  showFeatureCards: z.boolean().optional(),
  featureCards: z.array(LoginFeatureCardSchema).max(4).optional(),
});

export const WhiteLabelBrandingSchema = z.object({
  enabled: z.boolean().default(true),
  appName: z.string().trim().min(2, 'App name must be 2–28 characters').max(28, 'App name max 28 characters'),
  tagline: z.string().trim().min(2, 'Tagline is required').max(160),
  customDomain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(hostnameRegex, 'Enter a valid domain hostname (e.g. portal.company.com)')
    .max(120)
    .default(''),
  domainVerified: z.boolean().optional(),
  cnameTarget: optNullish(z.string().trim().max(120)),
  verificationToken: optNullish(z.string().trim().max(120)),
  sslStatus: optNullish(z.enum(['pending', 'active', 'failed'])),
  verifiedAt: optNullish(z.string()),
  logoUrl: optNullish(z.string().trim().max(750000)),
  faviconUrl: optNullish(z.string().trim().max(750000)),
  primaryColor: z.string().trim().regex(hexColorRegex, 'Use a 6-digit hex color like #4F46E5'),
  secondaryColor: z.string().trim().regex(hexColorRegex, 'Use a 6-digit hex color like #0F172A'),
  welcomeHeadline: z.string().trim().min(2, 'Welcome headline required').max(160),
  welcomeDescription: z.string().trim().min(4, 'Business description required').max(400),
  supportEmail: z.string().trim().email('Valid support email required').toLowerCase().or(z.literal('')),
  supportPhone: optNullish(z.string().trim().max(40)),
  legalName: optNullish(z.string().trim().max(160)),
  addressSummary: optNullish(z.string().trim().max(300)),
  footerText: z.string().trim().min(2, 'Footer text required').max(200),
  terminology: z.object({
    customerLabel: z.string().trim().min(2).max(40),
    staffLabel: z.string().trim().min(2).max(40),
    workspaceLabel: z.string().trim().min(2).max(40),
  }),
  hidePlatformBadge: z.boolean().optional(),
  customVisibleFields: z.array(CustomBrandFieldSchema).max(100).optional(),
  loginExperience: optNullish(LoginExperienceConfigSchema.partial()),
});

export const VerifyCustomDomainSchema = z.object({
  customDomain: z
    .string()
    .trim()
    .toLowerCase()
    .min(4, 'Enter a domain hostname to verify')
    .regex(/^(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/, 'Enter a valid hostname (e.g. portal.company.com)'),
});

export const UpdateTenantSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  currency: z.string().length(3).optional(),
  timezone: z.string().optional(),
  logoUrl: z.string().trim().max(750000).optional(),
  customDomain: z.string().trim().toLowerCase().regex(hostnameRegex).optional(),
  website: z.string().url().or(z.literal('')).optional(),
  taxIdentifier: z.string().max(80).optional(),
  enabledModules: z.array(z.string()).optional(),
  branding: WhiteLabelBrandingSchema.partial().optional(),
  organizationProfile: OrganizationProfileSchema.partial().optional(),
  settings: z.record(z.any()).optional(),
});

export const SubscriptionFeatureFlagsSchema = z.object({
  customDomainEnabled: z.boolean().default(false),
  hidePlatformBadgeAllowed: z.boolean().default(false),
  customBrandFieldsEnabled: z.boolean().default(true),
  loginCustomizationEnabled: z.boolean().default(false),
  advancedAnalytics: z.boolean().default(false),
  multiBranchEnabled: z.boolean().default(false),
  apiWebhookAccess: z.boolean().default(false),
});

export const SubscriptionQuotasSchema = z.object({
  maxUsers: z.number().int().min(1).default(15),
  maxCustomersOrStudents: z.number().int().min(1).default(250),
  maxBranches: z.number().int().min(1).default(1),
  maxCustomBrandFields: z.number().int().min(0).default(3),
  maxStorageMb: z.number().int().min(100).default(2048),
});

export const CreateSubscriptionPlanSchema = z.object({
  code: z.string().trim().min(2).max(32).toUpperCase().regex(/^[A-Z0-9_-]+$/),
  name: z.string().trim().min(2).max(60),
  tier: z.nativeEnum(SubscriptionPlanTier),
  tagline: z.string().trim().max(140).default(''),
  priceMonthly: z.number().min(0),
  priceAnnual: z.number().min(0),
  currency: z.string().trim().length(3).default('USD'),
  isActive: z.boolean().default(true),
  isDefault: z.boolean().optional(),
  isPopular: z.boolean().optional(),
  sortOrder: z.number().int().min(0).default(0),
  industryScope: z.union([z.literal('ALL'), z.array(z.nativeEnum(IndustryType))]).default('ALL'),
  allowedModules: z.array(z.string().trim().min(1)).default(['dashboard', 'portal', 'settings']),
  featureFlags: SubscriptionFeatureFlagsSchema.default({}),
  quotas: SubscriptionQuotasSchema.default({}),
});

export const UpdateSubscriptionPlanSchema = CreateSubscriptionPlanSchema.partial();

export const AssignTenantSubscriptionSchema = z.object({
  planId: z.string().trim().min(1).optional(),
  planCode: z.string().trim().min(1).optional(),
  status: z.nativeEnum(SubscriptionStatus).optional(),
  billingCycle: z.enum(['monthly', 'annual']).optional(),
  overrides: z
    .object({
      extraModules: z.array(z.string()).optional(),
      blockedModules: z.array(z.string()).optional(),
      featureFlags: SubscriptionFeatureFlagsSchema.partial().optional(),
      quotas: SubscriptionQuotasSchema.partial().optional(),
    })
    .optional(),
});

export const CreateBranchSchema = z.object({
  name: z.string().min(2).max(100),
  code: z.string().min(2).max(20).toUpperCase(),
  isMainBranch: z.boolean().default(false),
  address: z
    .object({
      line1: z.string(),
      line2: z.string().optional(),
      city: z.string(),
      state: z.string(),
      country: z.string(),
      postalCode: z.string(),
    })
    .optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  managerFirstName: z.string().min(1).max(80).optional(),
  managerLastName: z.string().min(1).max(80).optional(),
  managerEmail: z.string().email().optional(),
  managerPassword: z.string().min(6).max(128).optional(),
});

export const UpdateBranchSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  code: z.string().min(2).max(20).toUpperCase().optional(),
  isMainBranch: z.boolean().optional(),
  isActive: z.boolean().optional(),
  address: z
    .object({
      line1: z.string().optional(),
      line2: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      country: z.string().optional(),
      postalCode: z.string().optional(),
    })
    .optional(),
  phone: z.string().optional(),
  email: z.string().email().or(z.literal('')).optional(),
});

export const AssignMemberBranchesSchema = z.object({
  branchIds: z.array(z.string().min(1)).default([]),
});

// ==========================================
// CUSTOM FIELD SCHEMAS
// ==========================================

export const CreateCustomFieldSchema = z.object({
  module: z.string().min(2).max(50),
  entityName: z.string().min(2).max(50),
  name: z.string().min(2).max(100),
  fieldKey: z.string().min(2).max(50).regex(/^[a-zA-Z0-9_]+$/, 'Field key must be alphanumeric or underscore'),
  fieldType: z.nativeEnum(CustomFieldType),
  validation: z
    .object({
      required: z.boolean().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      regex: z.string().optional(),
      options: z
        .array(
          z.object({
            label: z.string(),
            value: z.string(),
          })
        )
        .optional(),
    })
    .optional(),
  defaultValue: z.any().optional(),
  order: z.number().int().default(0),
  isVisible: z.boolean().default(true),
  isFilterable: z.boolean().default(true),
});

// ==========================================
// INVITE MEMBER SCHEMA
// ==========================================

export const InviteMemberSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  firstName: z.string().min(2).max(50),
  lastName: z.string().min(2).max(50),
  role: z.nativeEnum(UserRole).refine((r) => r !== UserRole.SUPER_ADMIN, {
    message: 'Cannot invite platform super admin',
  }),
  branchIds: z.array(z.string()).default([]),
  title: z.string().optional(),
});

// ==========================================
// INDUSTRY BLUEPRINT & SUPER ADMIN PROVISIONING
// ==========================================

export const CreateIndustryBlueprintSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Industry code is required')
    .max(40)
    .toUpperCase()
    .regex(/^[A-Z0-9_]+$/, 'Use uppercase letters, numbers, and underscores'),
  name: z.string().trim().min(2, 'Industry name is required').max(80),
  badge: z.string().trim().min(2).max(28),
  tagline: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(400),
  accentColor: z.string().trim().regex(hexColorRegex, 'Use 6-digit hex color like #4F46E5'),
  iconName: z.string().trim().min(1).max(40).default('Building2'),
  baseIndustry: z.nativeEnum(IndustryType).default(IndustryType.CUSTOM),
  defaultCurrency: z.string().trim().length(3).default('USD'),
  defaultTimezone: z.string().trim().min(2).default('UTC'),
  complianceStandards: z.array(z.string().trim()).default([]),
  terminology: z.object({
    customerLabel: z.string().trim().min(2).max(28),
    staffLabel: z.string().trim().min(2).max(28),
    workspaceLabel: z.string().trim().min(2).max(28),
    unitLabel: z.string().trim().max(28).optional(),
    recordLabel: z.string().trim().max(28).optional(),
  }),
  modules: z
    .array(
      z.object({
        key: z.string().trim().min(1),
        label: z.string().trim().min(1),
        group: z.string().trim().min(1),
        href: z.string().trim().min(1),
        badge: z.string().trim().optional(),
        tier: z.nativeEnum(SubscriptionPlanTier).optional(),
      })
    )
    .min(1, 'Select at least one module for this industry vertical'),
  defaultCustomBrandFields: z.array(CustomBrandFieldSchema).default([]),
  entitySchemaFields: z
    .array(
      z.object({
        entityName: z.string().trim().min(2).max(40),
        name: z.string().trim().min(2).max(60),
        fieldKey: z.string().trim().min(2).max(50).regex(/^[a-zA-Z0-9_]+$/),
        fieldType: z.nativeEnum(CustomFieldType),
        required: z.boolean().default(false),
        options: z.array(z.string()).optional(),
      })
    )
    .default([]),
  defaultRoles: z
    .array(
      z.object({
        role: z.nativeEnum(UserRole),
        label: z.string().trim().min(2).max(40),
        canView: z.boolean().default(true),
        canCreate: z.boolean().default(true),
        canEdit: z.boolean().default(false),
        canDelete: z.boolean().default(false),
        canApprove: z.boolean().default(false),
        canExport: z.boolean().default(false),
      })
    )
    .default([]),
  defaultKpis: z
    .array(
      z.object({
        label: z.string().trim().min(2).max(50),
        metricHint: z.string().trim().max(80),
      })
    )
    .default([]),
  defaultPlanCode: z.string().trim().default('GROWTH'),
  version: z.string().trim().default('v1.0.0'),
  isActive: z.boolean().default(true),
});

export const UpdateIndustryBlueprintSchema = CreateIndustryBlueprintSchema.partial();

export const CreateSuperAdminTenantSchema = z.object({
  // Step 1: Core Identity & Vertical
  name: z.string().trim().min(2, 'Company / organization name is required').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens only'),
  industry: z.nativeEnum(IndustryType),
  industryBlueprintCode: z.string().trim().max(50).optional(),
  branchName: z.string().trim().min(2).max(80).default('Main Headquarters'),
  branchCode: z.string().trim().min(2).max(16).toUpperCase().default('HQ'),

  // Step 2: Legal Identity, Mail, Phone, Registration & Address
  legalName: z.string().trim().min(2).max(160).optional(),
  officialEmail: z.string().trim().email('Valid official contact email required').toLowerCase(),
  supportPhone: z.string().trim().max(40).optional(),
  website: z.string().trim().optional(),
  taxIdentifier: z.string().trim().max(80).optional(),
  affiliationCode: z.string().trim().max(80).optional(),
  signatoryName: z.string().trim().max(100).optional(),
  signatoryTitle: z.string().trim().max(100).optional(),
  currency: z.string().trim().length(3).default('USD'),
  timezone: z.string().trim().min(2).default('UTC'),
  address: OrganizationAddressSchema.optional(),

  // Step 3: White-Label Domain, Theme & Custom Visible Fields
  customDomain: z.string().trim().toLowerCase().max(120).optional(),
  appName: z.string().trim().min(2).max(28).optional(),
  tagline: z.string().trim().max(80).optional(),
  primaryColor: z.string().trim().regex(hexColorRegex).optional(),
  secondaryColor: z.string().trim().regex(hexColorRegex).optional(),
  logoUrl: z.string().trim().max(750000).optional(),
  hidePlatformBadge: z.boolean().optional(),
  customVisibleFields: z.array(CustomBrandFieldSchema).optional(),

  // Step 4: Primary Owner & Security Policy
  ownerFirstName: z.string().trim().min(2).max(50),
  ownerLastName: z.string().trim().min(1).max(50),
  ownerEmail: z.string().trim().email('Valid owner login email required').toLowerCase(),
  ownerPassword: z.string().min(8, 'Initial password must be at least 8 characters'),
  securityPolicy: z
    .object({
      dataRegion: z.string().trim().default('ap-south-1'),
      companySize: z.string().trim().default('50-250'),
      mfaRequired: z.boolean().default(false),
      ssoEnabled: z.boolean().default(false),
      allowedEmailDomain: z.string().trim().optional(),
    })
    .optional(),

  // Step 5: Subscription Plan & Module Overrides
  planId: z.string().trim().optional(),
  planCode: z.string().trim().default('GROWTH'),
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
  subscriptionStatus: z.nativeEnum(SubscriptionStatus).default(SubscriptionStatus.ACTIVE),
  allowCustomDomainOverride: z.boolean().optional(),
  allowHideBadgeOverride: z.boolean().optional(),
});

export const UpdateSuperAdminCredentialsSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    email: z.string().trim().email('Valid email address is required').toLowerCase().optional(),
    name: z.string().trim().min(2, 'Display name must be at least 2 characters').max(80).optional(),
    newPassword: StaffPasswordSchema.optional(),
  })
  .refine((data) => Boolean(data.email || data.name || data.newPassword), {
    message: 'Provide a new email, name, or password to update',
  });
