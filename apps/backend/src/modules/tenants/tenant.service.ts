import bcrypt from 'bcryptjs';
import dns from 'node:dns/promises';
import { TenantModel } from '../../database/models/tenant.model';
import { BranchModel } from '../../database/models/branch.model';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import { UserModel } from '../../database/models/user.model';
import { CustomFieldModel } from '../../database/models/custom-field.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { PlanEntitlementService } from '../super-admin/plan-entitlement.service';
import {
  NotFoundError,
  ConflictError,
  ForbiddenError,
  ValidationError,
} from '../../common/errors/app-error';
import { env } from '../../config/env';
import {
  UpdateTenantSchema,
  CreateBranchSchema,
  InviteMemberSchema,
  CreateCustomFieldSchema,
  WhiteLabelBrandingSchema,
  IWhiteLabelBranding,
  IPublicTenantResolution,
  IndustryType,
  formatOrganizationAddress,
  getCustomVisibleFields,
} from '@businessos/shared';
import { z } from 'zod';

const DEFAULT_BRAND_BY_INDUSTRY: Record<
  IndustryType,
  { accent: string; customerLabel: string; staffLabel: string; workspaceLabel: string }
> = {
  [IndustryType.EDUCATION]: { accent: '#4F46E5', customerLabel: 'Student', staffLabel: 'Teacher', workspaceLabel: 'School' },
  [IndustryType.RESIDENTIAL_COLLEGE]: { accent: '#0F766E', customerLabel: 'Hosteller', staffLabel: 'Warden & Faculty', workspaceLabel: 'Campus' },
  [IndustryType.HEALTHCARE]: { accent: '#0284C7', customerLabel: 'Patient', staffLabel: 'Physician', workspaceLabel: 'Clinic' },
  [IndustryType.REAL_ESTATE]: { accent: '#059669', customerLabel: 'Client', staffLabel: 'Broker', workspaceLabel: 'Brokerage' },
  [IndustryType.RETAIL_WHOLESALE]: { accent: '#2563EB', customerLabel: 'Customer', staffLabel: 'Cashier', workspaceLabel: 'Storefront' },
  [IndustryType.RESTAURANT_HOTEL]: { accent: '#D97706', customerLabel: 'Guest', staffLabel: 'Host & Chef', workspaceLabel: 'Property' },
  [IndustryType.SERVICE_AGENCY]: { accent: '#7C3AED', customerLabel: 'Client', staffLabel: 'Specialist', workspaceLabel: 'Studio' },
  [IndustryType.CUSTOM]: { accent: '#2563EB', customerLabel: 'Customer', staffLabel: 'Member', workspaceLabel: 'Workspace' },
};

function buildDefaultBranding(tenant: {
  name: string;
  slug: string;
  industry: IndustryType;
  logoUrl?: string;
  customDomain?: string;
}): IWhiteLabelBranding {
  const ind = DEFAULT_BRAND_BY_INDUSTRY[tenant.industry] || DEFAULT_BRAND_BY_INDUSTRY[IndustryType.CUSTOM];
  return {
    enabled: false,
    appName: tenant.name.slice(0, 28),
    tagline: `${ind.workspaceLabel} Portal`,
    customDomain: tenant.customDomain || '',
    domainVerified: false,
    cnameTarget: 'cname.businessos.io',
    verificationToken: `bos-verify=${tenant.slug}`,
    logoUrl: tenant.logoUrl || '',
    primaryColor: ind.accent,
    secondaryColor: '#0F172A',
    welcomeHeadline: `Welcome to ${tenant.name}`,
    welcomeDescription: `Sign in to access your ${ind.workspaceLabel.toLowerCase()} records, updates, and services.`,
    supportEmail: `support@${tenant.slug}.com`,
    footerText: `© ${new Date().getFullYear()} ${tenant.name}. All rights reserved.`,
    terminology: {
      customerLabel: ind.customerLabel,
      staffLabel: ind.staffLabel,
      workspaceLabel: ind.workspaceLabel,
    },
    hidePlatformBadge: false,
  };
}

const RESERVED_PLATFORM_DOMAINS = new Set([
  'localhost',
  '127.0.0.1',
  'businessos.io',
  'www.businessos.io',
  'app.businessos.io',
  'cname.businessos.io',
]);

export class TenantService {
  public static async getProfile(tenantId: string) {
    const tenant = await TenantModel.findById(tenantId);
    if (!tenant) throw new NotFoundError('Tenant workspace not found');
    const entitlements = await PlanEntitlementService.resolveForTenant(tenant);
    return {
      ...tenant.toObject(),
      id: tenant._id.toString(),
      entitlements,
    };
  }

  public static async getContext(tenantId: string) {
    const tenant = await TenantModel.findById(tenantId);
    if (!tenant) throw new NotFoundError('Tenant workspace not found');
    const [entitlements, usersCount, branchesCount] = await Promise.all([
      PlanEntitlementService.resolveForTenant(tenant),
      TenantMembershipModel.countDocuments({ tenantId, isActive: true }),
      BranchModel.countDocuments({ tenantId, isActive: true }),
    ]);

    const customFields =
      tenant.organizationProfile?.customVisibleFields || tenant.branding?.customVisibleFields || [];

    return {
      tenantId: tenant._id.toString(),
      slug: tenant.slug,
      name: tenant.name,
      industry: tenant.industry,
      currency: tenant.currency,
      timezone: tenant.timezone,
      customDomain: tenant.customDomain || tenant.branding?.customDomain,
      branding: await this.getBranding(tenantId),
      organizationProfile: tenant.organizationProfile || {},
      subscription: tenant.subscription || {
        planId: entitlements.planId,
        planCode: entitlements.planCode,
        planName: entitlements.planName,
        tier: entitlements.tier,
        status: entitlements.status,
        billingCycle: 'monthly',
      },
      entitlements,
      usage: {
        usersCount,
        branchesCount,
        customFieldsCount: customFields.filter((f) => f.isActive).length,
      },
    };
  }

  public static async updateProfile(tenantId: string, input: z.infer<typeof UpdateTenantSchema>) {
    const current = await TenantModel.findById(tenantId);
    if (!current) throw new NotFoundError('Tenant workspace not found');

    const entitlements = await PlanEntitlementService.resolveForTenant(current);
    const incomingFields =
      input.organizationProfile?.customVisibleFields ?? input.branding?.customVisibleFields;

    if (incomingFields) {
      if (!entitlements.featureFlags.customBrandFieldsEnabled && incomingFields.length > 0) {
        throw new ForbiddenError(
          `Custom visible profile fields are not enabled on your current plan (${entitlements.planName}).`
        );
      }
      if (incomingFields.length > entitlements.quotas.maxCustomBrandFields) {
        throw new ForbiddenError(
          `Your plan (${entitlements.planName}) allows up to ${entitlements.quotas.maxCustomBrandFields} custom visible fields.`
        );
      }
    }

    const mergedOrgProfile = input.organizationProfile
      ? {
          ...(current.organizationProfile || {}),
          ...input.organizationProfile,
          address: {
            ...(current.organizationProfile?.address || {}),
            ...(input.organizationProfile.address || {}),
          },
          ...(incomingFields ? { customVisibleFields: incomingFields } : {}),
        }
      : current.organizationProfile;

    const currentBranding = {
      ...buildDefaultBranding(current),
      ...(current.branding || {}),
    };
    const nextBranding: IWhiteLabelBranding = {
      ...currentBranding,
      ...(input.branding || {}),
      legalName: mergedOrgProfile?.legalName || input.name || currentBranding.legalName,
      supportPhone: mergedOrgProfile?.supportPhone ?? currentBranding.supportPhone,
      supportEmail:
        input.branding?.supportEmail ||
        mergedOrgProfile?.officialEmail ||
        currentBranding.supportEmail,
      addressSummary:
        formatOrganizationAddress(mergedOrgProfile?.address) || currentBranding.addressSummary,
      ...(incomingFields ? { customVisibleFields: incomingFields } : {}),
    };

    const tenant = await TenantModel.findByIdAndUpdate(
      tenantId,
      {
        $set: {
          ...(input.name ? { name: input.name } : {}),
          ...(input.currency ? { currency: input.currency } : {}),
          ...(input.timezone ? { timezone: input.timezone } : {}),
          ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl } : {}),
          ...(input.website !== undefined ? { website: input.website } : {}),
          ...(input.taxIdentifier !== undefined ? { taxIdentifier: input.taxIdentifier } : {}),
          ...(input.enabledModules ? { enabledModules: input.enabledModules } : {}),
          ...(input.settings ? { settings: { ...(current.settings || {}), ...input.settings } } : {}),
          organizationProfile: mergedOrgProfile,
          branding: nextBranding,
        },
      },
      { new: true, runValidators: true }
    );

    if (!tenant) throw new NotFoundError('Tenant workspace not found');
    return {
      ...tenant.toObject(),
      id: tenant._id.toString(),
      entitlements,
    };
  }

  public static async getBranches(tenantId: string) {
    return BranchModel.find({ tenantId, isActive: true }).sort({ isMainBranch: -1, name: 1 });
  }

  public static async createBranch(tenantId: string, input: z.infer<typeof CreateBranchSchema>) {
    const tenant = await TenantModel.findById(tenantId);
    if (!tenant) throw new NotFoundError('Tenant workspace not found');
    const entitlements = await PlanEntitlementService.resolveForTenant(tenant);

    const activeBranchCount = await BranchModel.countDocuments({ tenantId, isActive: true });
    if (activeBranchCount >= 1 && !entitlements.featureFlags.multiBranchEnabled) {
      throw new ForbiddenError(
        `Multiple campuses/branches require an upgraded plan (current: ${entitlements.planName}).`
      );
    }
    if (activeBranchCount >= entitlements.quotas.maxBranches) {
      throw new ForbiddenError(
        `Branch limit (${entitlements.quotas.maxBranches}) reached for plan ${entitlements.planName}.`
      );
    }

    const existing = await BranchModel.findOne({ tenantId, code: input.code.toUpperCase() });
    if (existing) {
      throw new ConflictError(`Branch with code ${input.code} already exists for this business`);
    }

    if (input.isMainBranch) {
      // Unmark any previous main branch
      await BranchModel.updateMany({ tenantId }, { isMainBranch: false });
    }

    return BranchModel.create({
      tenantId,
      ...input,
      code: input.code.toUpperCase(),
    });
  }

  public static async getMembers(tenantId: string) {
    return TenantMembershipModel.find({ tenantId, isActive: true })
      .populate('userId', 'firstName lastName email avatarUrl phone lastLoginAt')
      .populate('branchIds', 'name code isMainBranch');
  }

  public static async inviteMember(tenantId: string, input: z.infer<typeof InviteMemberSchema>) {
    const tenant = await TenantModel.findById(tenantId);
    if (!tenant) throw new NotFoundError('Tenant workspace not found');
    const entitlements = await PlanEntitlementService.resolveForTenant(tenant);
    const activeMembers = await TenantMembershipModel.countDocuments({ tenantId, isActive: true });
    if (activeMembers >= entitlements.quotas.maxUsers) {
      throw new ForbiddenError(
        `User quota (${entitlements.quotas.maxUsers}) reached for your current plan (${entitlements.planName}).`
      );
    }

    let user = await UserModel.findOne({ email: input.email.toLowerCase() });

    if (!user) {
      // Create user with temporary password invitation
      const tempPassword = Math.random().toString(36).substring(2, 10) + 'A1!';
      const passwordHash = await bcrypt.hash(tempPassword, env.PASSWORD_SALT_ROUNDS);
      user = await UserModel.create({
        email: input.email.toLowerCase(),
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        isActive: true,
      });
    }

    const existingMembership = await TenantMembershipModel.findOne({
      tenantId,
      userId: user._id,
    });

    if (existingMembership) {
      throw new ConflictError('User is already a member of this business workspace');
    }

    const membership = await TenantMembershipModel.create({
      tenantId,
      userId: user._id,
      role: input.role,
      branchIds: input.branchIds,
      title: input.title,
      isActive: true,
    });

    // Record outbox event to dispatch invitation email via RabbitMQ worker
    await OutboxService.recordEvent({
      tenantId,
      eventType: 'member.invited',
      routingKey: 'member.invited',
      payload: {
        tenantId,
        userId: user._id.toString(),
        email: user.email,
        role: input.role,
        inviterTenant: tenantId,
      },
    });

    return membership;
  }

  public static async getCustomFields(tenantId: string, module?: string, entityName?: string) {
    const query: any = { tenantId };
    if (module) query.module = module;
    if (entityName) query.entityName = entityName;
    return CustomFieldModel.find(query).sort({ order: 1 });
  }

  public static async createCustomField(
    tenantId: string,
    input: z.infer<typeof CreateCustomFieldSchema>
  ) {
    const existing = await CustomFieldModel.findOne({
      tenantId,
      module: input.module,
      entityName: input.entityName,
      fieldKey: input.fieldKey,
    });

    if (existing) {
      throw new ConflictError(
        `Custom field key '${input.fieldKey}' already exists for ${input.module}.${input.entityName}`
      );
    }

    return CustomFieldModel.create({
      tenantId,
      ...input,
    });
  }

  public static async getBranding(tenantId: string) {
    const tenant = await TenantModel.findById(tenantId);
    if (!tenant) throw new NotFoundError('Tenant workspace not found');
    const entitlements = await PlanEntitlementService.resolveForTenant(tenant);
    const defaults = buildDefaultBranding(tenant);
    const customFields =
      tenant.branding?.customVisibleFields || tenant.organizationProfile?.customVisibleFields || [];

    return {
      ...defaults,
      ...(tenant.branding || {}),
      customDomain: tenant.branding?.customDomain ?? tenant.customDomain ?? defaults.customDomain,
      legalName:
        tenant.branding?.legalName || tenant.organizationProfile?.legalName || tenant.name,
      supportPhone:
        tenant.branding?.supportPhone || tenant.organizationProfile?.supportPhone || '',
      addressSummary:
        tenant.branding?.addressSummary ||
        formatOrganizationAddress(tenant.organizationProfile?.address) ||
        '',
      hidePlatformBadge:
        Boolean(tenant.branding?.hidePlatformBadge) &&
        Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed),
      customVisibleFields: customFields,
      terminology: {
        ...defaults.terminology,
        ...(tenant.branding?.terminology || {}),
      },
    };
  }

  public static async updateBranding(
    tenantId: string,
    input: z.infer<typeof WhiteLabelBrandingSchema>
  ) {
    const current = await TenantModel.findById(tenantId);
    if (!current) throw new NotFoundError('Tenant workspace not found');
    const entitlements = await PlanEntitlementService.resolveForTenant(current);

    const normalizedDomain = (input.customDomain || '').trim().toLowerCase();
    if (normalizedDomain) {
      if (RESERVED_PLATFORM_DOMAINS.has(normalizedDomain)) {
        throw new ValidationError(`Domain '${normalizedDomain}' is reserved for platform routing`);
      }

      const prevDomain = (current.customDomain || current.branding?.customDomain || '').toLowerCase();
      if (normalizedDomain !== prevDomain && !entitlements.featureFlags.customDomainEnabled) {
        throw new ForbiddenError(
          `Custom white-label domains are not included in your current plan (${entitlements.planName}).`,
          { code: 'PLAN_FEATURE_RESTRICTED', featureKey: 'customDomainEnabled' }
        );
      }

      const taken = await TenantModel.findOne({
        customDomain: normalizedDomain,
        _id: { $ne: tenantId },
      });
      if (taken) {
        throw new ConflictError(`Domain '${normalizedDomain}' is already bound to another tenant workspace`);
      }
    }

    if (input.hidePlatformBadge && !entitlements.featureFlags.hidePlatformBadgeAllowed) {
      throw new ForbiddenError(
        `Removing the platform attribution badge requires an upgraded plan (current: ${entitlements.planName}).`,
        { code: 'PLAN_FEATURE_RESTRICTED', featureKey: 'hidePlatformBadgeAllowed' }
      );
    }

    if (input.loginExperience && !entitlements.featureFlags.loginCustomizationEnabled) {
      throw new ForbiddenError(
        `Login page customization is not enabled for your workspace (${entitlements.planName}). Ask your Super Admin to grant access.`,
        { code: 'PLAN_FEATURE_RESTRICTED', featureKey: 'loginCustomizationEnabled' }
      );
    }

    const customFields = input.customVisibleFields ?? current.organizationProfile?.customVisibleFields ?? [];
    if (input.customVisibleFields) {
      if (!entitlements.featureFlags.customBrandFieldsEnabled && customFields.length > 0) {
        throw new ForbiddenError(
          `Custom visible branding fields require an upgraded plan (current: ${entitlements.planName}).`
        );
      }
      if (customFields.length > entitlements.quotas.maxCustomBrandFields) {
        throw new ForbiddenError(
          `Custom visible fields limit (${entitlements.quotas.maxCustomBrandFields}) exceeded for plan ${entitlements.planName}.`
        );
      }
    }

    const prevDomain = current.customDomain || '';
    const domainChanged = normalizedDomain !== prevDomain;
    const verificationToken =
      current.branding?.verificationToken || `bos-verify=${current.slug}`;
    const cnameTarget = current.branding?.cnameTarget || 'cname.businessos.io';

    const mergedBranding: IWhiteLabelBranding = {
      ...buildDefaultBranding(current),
      ...input,
      customDomain: normalizedDomain,
      domainVerified:
        normalizedDomain && !domainChanged
          ? Boolean(input.domainVerified ?? current.branding?.domainVerified)
          : false,
      sslStatus:
        normalizedDomain && !domainChanged
          ? current.branding?.sslStatus || (current.branding?.domainVerified ? 'active' : 'pending')
          : 'pending',
      cnameTarget,
      verificationToken,
      hidePlatformBadge: Boolean(input.hidePlatformBadge) && entitlements.featureFlags.hidePlatformBadgeAllowed,
      customVisibleFields: customFields,
      loginExperience: entitlements.featureFlags.loginCustomizationEnabled
        ? {
            ...(current.branding?.loginExperience || {}),
            ...(input.loginExperience || {}),
          }
        : current.branding?.loginExperience,
    };

    const nextOrgProfile = {
      ...(current.organizationProfile || {}),
      ...(input.legalName ? { legalName: input.legalName } : {}),
      ...(input.supportPhone !== undefined ? { supportPhone: input.supportPhone } : {}),
      ...(input.supportEmail ? { officialEmail: input.supportEmail } : {}),
      customVisibleFields: customFields,
    };

    const updated = await TenantModel.findByIdAndUpdate(
      tenantId,
      {
        $set: {
          branding: mergedBranding,
          organizationProfile: nextOrgProfile,
          logoUrl: input.logoUrl || current.logoUrl,
          ...(normalizedDomain ? { customDomain: normalizedDomain } : {}),
        },
        ...(normalizedDomain ? {} : { $unset: { customDomain: 1 } }),
      },
      { new: true }
    );

    return updated!.branding;
  }

  public static async verifyCustomDomain(tenantId: string, customDomain: string) {
    const normalized = customDomain.trim().toLowerCase().split(':')[0];
    if (RESERVED_PLATFORM_DOMAINS.has(normalized)) {
      throw new ValidationError(`Domain '${normalized}' is reserved and cannot be verified as a tenant domain`);
    }

    const conflict = await TenantModel.findOne({
      customDomain: normalized,
      _id: { $ne: tenantId },
    });
    if (conflict) {
      throw new ConflictError(`Domain '${normalized}' is claimed by another workspace`);
    }

    const current = await TenantModel.findById(tenantId);
    if (!current) throw new NotFoundError('Tenant workspace not found');

    const entitlements = await PlanEntitlementService.resolveForTenant(current);
    if (!entitlements.featureFlags.customDomainEnabled) {
      throw new ForbiddenError(
        `Custom domain verification requires Growth or Enterprise plan (current: ${entitlements.planName}).`,
        { code: 'PLAN_FEATURE_RESTRICTED', featureKey: 'customDomainEnabled' }
      );
    }

    const defaults = buildDefaultBranding(current);
    const cnameTarget = current.branding?.cnameTarget || defaults.cnameTarget;
    const verificationToken = current.branding?.verificationToken || defaults.verificationToken;

    let verifiedVia: 'cname' | 'txt' | 'local-dev-bypass' = 'cname';
    const isLocalTestDomain =
      normalized.endsWith('.local') ||
      normalized.endsWith('.test') ||
      normalized.endsWith('.localhost');

    if (env.NODE_ENV !== 'production' && isLocalTestDomain) {
      verifiedVia = 'local-dev-bypass';
    } else {
      let cnameMatched = false;
      let txtMatched = false;

      try {
        const cnameRecords = await dns.resolveCname(normalized);
        cnameMatched = cnameRecords.some(
          (rec) => rec.trim().toLowerCase().replace(/\.$/, '') === cnameTarget.toLowerCase()
        );
      } catch {
        // CNAME not found yet
      }

      if (!cnameMatched) {
        for (const txtHost of [`_businessos-verify.${normalized}`, normalized]) {
          try {
            const txtRecords = await dns.resolveTxt(txtHost);
            if (txtRecords.some((chunks) => chunks.join('').includes(verificationToken))) {
              txtMatched = true;
              verifiedVia = 'txt';
              break;
            }
          } catch {
            // TXT not found yet
          }
        }
      }

      if (!cnameMatched && !txtMatched) {
        throw new ValidationError(
          `DNS verification failed for '${normalized}'. Point a CNAME record to '${cnameTarget}' or add a TXT record at '_businessos-verify.${normalized}' containing '${verificationToken}'.`,
          {
            customDomain: normalized,
            expectedCname: cnameTarget,
            expectedTxtHost: `_businessos-verify.${normalized}`,
            expectedTxtValue: verificationToken,
          }
        );
      }
    }

    const verifiedAt = new Date().toISOString();
    const nextBranding: IWhiteLabelBranding = {
      ...defaults,
      ...(current.branding || {}),
      customDomain: normalized,
      cnameTarget,
      verificationToken,
      domainVerified: true,
      sslStatus: 'active',
      verifiedAt,
    };

    await TenantModel.findByIdAndUpdate(tenantId, {
      $set: {
        customDomain: normalized,
        branding: nextBranding,
      },
    });

    return {
      customDomain: normalized,
      domainVerified: true,
      sslStatus: 'active',
      verifiedVia,
      cnameTarget,
      verificationToken,
      checkedAt: verifiedAt,
    };
  }

  public static async resolvePublicBranding(hostOrSlug: string): Promise<IPublicTenantResolution> {
    const clean = hostOrSlug.trim().toLowerCase().split(':')[0];
    if (!clean) throw new NotFoundError('Domain or workspace slug is required');

    // Also inspect leftmost subdomain if accessing via <slug>.platform.com or <slug>.localhost
    const subdomainCandidate = clean.includes('.') ? clean.split('.')[0] : '';

    const tenant = await TenantModel.findOne({
      $or: [
        { customDomain: clean },
        { slug: clean },
        ...(subdomainCandidate && !['www', 'app', 'admin', 'api'].includes(subdomainCandidate)
          ? [{ slug: subdomainCandidate }]
          : []),
      ],
    }).select(
      'name slug industry logoUrl customDomain website taxIdentifier branding organizationProfile subscription settings status'
    );

    if (!tenant) throw new NotFoundError(`No white-label workspace mapped for '${clean}'`);

    const entitlements = await PlanEntitlementService.resolveForTenant(tenant);
    const allowHidePlatformBadge = Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed);
    const allowLoginCustomization = Boolean(entitlements.featureFlags.loginCustomizationEnabled);
    const defaults = buildDefaultBranding(tenant);

    const resolvedBranding: IWhiteLabelBranding = {
      ...defaults,
      ...(tenant.branding || {}),
      customDomain: tenant.branding?.customDomain ?? tenant.customDomain ?? defaults.customDomain,
      legalName:
        tenant.branding?.legalName || tenant.organizationProfile?.legalName || tenant.name,
      supportPhone:
        tenant.branding?.supportPhone || tenant.organizationProfile?.supportPhone,
      addressSummary:
        tenant.branding?.addressSummary ||
        formatOrganizationAddress(tenant.organizationProfile?.address),
      hidePlatformBadge:
        Boolean(tenant.branding?.hidePlatformBadge) && allowHidePlatformBadge,
      loginExperience: allowLoginCustomization ? tenant.branding?.loginExperience : undefined,
    };

    // Only expose custom fields marked for public login or portal surfaces
    const publicCustomFields = [
      ...getCustomVisibleFields(tenant as any, 'login'),
      ...getCustomVisibleFields(tenant as any, 'portal'),
    ].filter((field, idx, arr) => arr.findIndex((f) => f.id === field.id) === idx);

    return {
      tenantId: tenant._id.toString(),
      tenantSlug: tenant.slug,
      tenantName: tenant.name,
      industry: tenant.industry,
      status: tenant.status,
      website: tenant.website,
      organizationProfile: tenant.organizationProfile
        ? {
            legalName: tenant.organizationProfile.legalName || tenant.name,
            officialEmail: tenant.organizationProfile.officialEmail || resolvedBranding.supportEmail,
            supportPhone: tenant.organizationProfile.supportPhone,
            address: tenant.organizationProfile.address,
            registrationCode: tenant.organizationProfile.registrationCode || tenant.taxIdentifier,
            affiliationCode: tenant.organizationProfile.affiliationCode,
          }
        : undefined,
      branding: resolvedBranding,
      customVisibleFields: publicCustomFields,
      allowHidePlatformBadge,
      allowLoginCustomization,
    };
  }
}
