import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../../config/env';
import { UserModel } from '../../database/models/user.model';
import { TenantModel } from '../../database/models/tenant.model';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import { BranchModel } from '../../database/models/branch.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { PlanEntitlementService } from '../super-admin/plan-entitlement.service';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  NotFoundError,
} from '../../common/errors/app-error';
import {
  isPlatformRootHost,
  normalizeDomainHost,
  resolveScopedMembershipForDomain,
  ScopedTenantDescriptor,
} from '../../common/utils/domain-scope';
import {
  UserRole,
  TenantStatus,
  SubscriptionStatus,
  IAuthTokens,
  IAuthenticatedUserSession,
  IUser,
  ITenant,
  ITenantMembership,
} from '@businessos/shared';
import { z } from 'zod';
import { RegisterUserSchema, LoginSchema } from '@businessos/shared';

type RegisterInput = z.infer<typeof RegisterUserSchema>;
type LoginInput = z.infer<typeof LoginSchema>;

export class AuthService {
  private static superAdminSeedChecked = false;

  /**
   * Ensures at least one Super Admin account exists in MongoDB using `.env` seed values.
   * Never overwrites credentials once a platform admin account is already seeded/updated.
   */
  public static async ensureSuperAdminSeeded(): Promise<void> {
    if (this.superAdminSeedChecked || mongoose.connection.readyState !== 1) {
      return;
    }

    try {
      const existingAdmin = await UserModel.findOne({ isPlatformAdmin: true }).select('_id').lean();
      if (!existingAdmin) {
        const seedEmail = env.SUPER_ADMIN_EMAIL.toLowerCase();
        const nameParts = env.SUPER_ADMIN_NAME.trim().split(/\s+/);
        const firstName = nameParts[0] || 'Super';
        const lastName = nameParts.slice(1).join(' ') || 'Administrator';
        const passwordHash = await bcrypt.hash(env.SUPER_ADMIN_PASSWORD, env.PASSWORD_SALT_ROUNDS);

        const existingByEmail = await UserModel.findOne({ email: seedEmail });
        if (existingByEmail) {
          existingByEmail.isPlatformAdmin = true;
          existingByEmail.isActive = true;
          existingByEmail.passwordHash = passwordHash;
          existingByEmail.firstName = firstName;
          existingByEmail.lastName = lastName;
          await existingByEmail.save();
        } else {
          await UserModel.create({
            email: seedEmail,
            passwordHash,
            firstName,
            lastName,
            isPlatformAdmin: true,
            isActive: true,
          });
        }
        console.log(`[Auth] Seeded Super Admin account (${seedEmail}) from .env configuration.`);
      }
      this.superAdminSeedChecked = true;
    } catch (err: any) {
      console.warn('[Auth] Super Admin seed check skipped:', err?.message || err);
    }
  }

  public static async register(input: RegisterInput): Promise<IAuthenticatedUserSession> {
    // 1. Check if user already exists
    const existingUser = await UserModel.findOne({ email: input.email.toLowerCase() });
    if (existingUser) {
      throw new ConflictError('A user with this email address already exists');
    }

    // 2. Hash password securely
    const passwordHash = await bcrypt.hash(input.password, env.PASSWORD_SALT_ROUNDS);

    // 3. Create user record
    const user = await UserModel.create({
      email: input.email.toLowerCase(),
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      isPlatformAdmin: false,
      isActive: true,
    });

    // 4. Generate clean tenant slug from business name
    const baseSlug = input.businessName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    let slug = baseSlug;
    const existingSlug = await TenantModel.findOne({ slug });
    if (existingSlug) {
      slug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;
    }

    // 5. Resolve default subscription plan & create Tenant workspace
    const defaultPlan = await PlanEntitlementService.getDefaultSignupPlan();
    const tenant = await TenantModel.create({
      name: input.businessName,
      slug,
      industry: input.industry,
      ownerId: user._id,
      status: TenantStatus.ACTIVE,
      currency: input.industry === 'RESIDENTIAL_COLLEGE' ? 'INR' : 'USD',
      timezone: input.industry === 'RESIDENTIAL_COLLEGE' ? 'Asia/Kolkata' : 'UTC',
      enabledModules:
        defaultPlan.allowedModules[0] === '*'
          ? ['dashboard', 'portal', 'settings', 'students', 'fees', 'hostel', 'employees', 'reports']
          : defaultPlan.allowedModules,
      organizationProfile: {
        legalName: input.businessName,
        officialEmail: input.email.toLowerCase(),
        supportPhone: input.phone || '',
        customVisibleFields: [],
      },
      subscription: {
        planId: defaultPlan.id,
        planCode: defaultPlan.code,
        planName: defaultPlan.name,
        tier: defaultPlan.tier,
        status: SubscriptionStatus.ACTIVE,
        billingCycle: 'monthly',
        currentPeriodStart: new Date().toISOString(),
      },
      settings: {
        plan: defaultPlan.name,
      },
    });

    // 6. Create Default Main Branch for the business
    const mainBranch = await BranchModel.create({
      tenantId: tenant._id,
      name: 'Main Branch / Headquarters',
      code: 'HQ',
      isMainBranch: true,
      isActive: true,
    });

    // 7. Create Owner Tenant Membership
    const membership = await TenantMembershipModel.create({
      tenantId: tenant._id,
      userId: user._id,
      role: UserRole.TENANT_OWNER,
      branchIds: [mainBranch._id],
      title: 'Founder & Owner',
      isActive: true,
    });

    const formattedTenant = await this.formatTenant(tenant);

    // 8. Generate JWT Auth Tokens (including tenant & subscription metadata)
    const tokens = this.generateTokens({
      userId: user._id.toString(),
      email: user.email,
      isPlatformAdmin: user.isPlatformAdmin,
      tenantId: formattedTenant.id,
      tenantSlug: formattedTenant.slug,
      planCode: formattedTenant.entitlements?.planCode || defaultPlan.code,
      industry: formattedTenant.industry,
    });

    // 9. Atomic Outbox Event for async initialization (welcome email, default templates)
    await OutboxService.recordEvent({
      tenantId: tenant._id.toString(),
      eventType: 'tenant.registered',
      routingKey: 'tenant.registered',
      payload: {
        tenantId: tenant._id.toString(),
        ownerId: user._id.toString(),
        businessName: tenant.name,
        industry: tenant.industry,
        email: user.email,
      },
    });

    return this.buildSession(user, membership, formattedTenant, [
      { tenant: formattedTenant, membership: this.formatMembership(membership) },
    ], tokens);
  }

  private static async findTenantByDomainScope(
    scopedHost?: string | null,
    scopedSlug?: string | null
  ): Promise<any | null> {
    if (scopedHost) {
      const verified = await TenantModel.findOne({
        status: { $ne: TenantStatus.ARCHIVED },
        'branding.domainVerified': true,
        $or: [{ customDomain: scopedHost }, { 'branding.customDomain': scopedHost }],
      });
      if (verified) return verified;

      return TenantModel.findOne({
        status: { $ne: TenantStatus.ARCHIVED },
        $or: [{ customDomain: scopedHost }, { 'branding.customDomain': scopedHost }],
      });
    }

    if (scopedSlug) {
      return TenantModel.findOne({
        slug: scopedSlug.trim().toLowerCase(),
        status: { $ne: TenantStatus.ARCHIVED },
      });
    }

    return null;
  }

  private static toScopedDescriptor(t: any): ScopedTenantDescriptor | null {
    if (!t) return null;
    return {
      id: t._id.toString(),
      slug: t.slug,
      name: t.name,
      industry: t.industry,
      status: t.status,
      customDomain: t.customDomain || t.branding?.customDomain,
      domainVerified: Boolean(t.branding?.domainVerified),
    };
  }

  public static async login(
    input: LoginInput,
    requestScope?: { scopedCustomDomain?: string | null }
  ): Promise<IAuthenticatedUserSession> {
    const explicitHost =
      normalizeDomainHost(requestScope?.scopedCustomDomain) ||
      (!isPlatformRootHost(input.customDomain) ? normalizeDomainHost(input.customDomain) : null);
    const scopedSlug = !explicitHost ? input.tenantSlug?.trim().toLowerCase() || null : null;

    if (mongoose.connection.readyState !== 1) {
      const normalized = input.email.toLowerCase();
      if (
        !explicitHost &&
        !scopedSlug &&
        env.NODE_ENV !== 'production' &&
        normalized === env.SUPER_ADMIN_EMAIL.toLowerCase() &&
        input.password === env.SUPER_ADMIN_PASSWORD
      ) {
        const nameParts = env.SUPER_ADMIN_NAME.trim().split(/\s+/);
        const firstName = nameParts[0] || 'Super';
        const lastName = nameParts.slice(1).join(' ') || 'Administrator';
        const now = new Date().toISOString();
        const tokens = this.generateTokens({
          userId: 'usr-super-admin-env',
          email: normalized,
          isPlatformAdmin: true,
        });
        return {
          user: {
            id: 'usr-super-admin-env',
            email: normalized,
            firstName,
            lastName,
            isPlatformAdmin: true,
            isActive: true,
            mustChangePassword: false,
            createdAt: now,
            updatedAt: now,
          },
          availableTenants: [],
          tokens,
        };
      }
      throw new AppError('Database is currently offline; use local session fallback.', 503, 'DB_OFFLINE');
    }

    await this.ensureSuperAdminSeeded();
    const user = await UserModel.findOne({ email: input.email.toLowerCase() });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password credentials');
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('User account has been deactivated');
    }

    // Fetch user tenant memberships before mutating lastLoginAt so rejected domain logins never succeed partially
    const memberships = await TenantMembershipModel.find({
      userId: user._id,
      isActive: true,
    }).populate('tenantId');

    const boundTenantDoc = await this.findTenantByDomainScope(explicitHost, scopedSlug);
    const scopeAuth = resolveScopedMembershipForDomain({
      scopedHost: explicitHost,
      scopedTenantSlug: scopedSlug,
      boundTenant: this.toScopedDescriptor(boundTenantDoc),
      user: {
        id: user._id.toString(),
        isPlatformAdmin: Boolean(user.isPlatformAdmin),
      },
      memberships: memberships.map((m) => ({
        id: m._id.toString(),
        tenantId: (m.tenantId as any)?._id
          ? (m.tenantId as any)._id.toString()
          : m.tenantId?.toString() || '',
        isActive: Boolean(m.isActive),
      })),
    });

    // Update login timestamp after domain authorization passes
    user.lastLoginAt = new Date();
    await user.save();

    const availableTenants: { tenant: ITenant; membership: ITenantMembership }[] = [];
    let activeTenant: ITenant | null = null;
    let activeMembership: any = null;
    const isTenantLocked = Boolean(scopeAuth.boundTenantId);

    for (const mem of memberships) {
      const t = mem.tenantId as any;
      if (!t || t.status === TenantStatus.ARCHIVED) continue;
      if (isTenantLocked && t._id.toString() !== scopeAuth.boundTenantId) {
        continue;
      }

      const formattedTenant = await this.formatTenant(t);
      const formattedMem = this.formatMembership(mem);
      availableTenants.push({ tenant: formattedTenant, membership: formattedMem });

      if (isTenantLocked || !activeTenant) {
        activeTenant = formattedTenant;
        activeMembership = mem;
      }
    }

    const tokens = this.generateTokens({
      userId: user._id.toString(),
      email: user.email,
      isPlatformAdmin: user.isPlatformAdmin,
      tenantId: activeTenant?.id,
      tenantSlug: activeTenant?.slug,
      planCode: activeTenant?.entitlements?.planCode,
      industry: activeTenant?.industry,
      boundCustomDomain: scopeAuth.boundCustomDomain || undefined,
    });

    return this.buildSession(user, activeMembership, activeTenant, availableTenants, tokens);
  }

  public static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ updatedAt: string }> {
    const user = await UserModel.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Active user account not found');
    }
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Current password is incorrect');
    }
    user.passwordHash = await bcrypt.hash(newPassword, env.PASSWORD_SALT_ROUNDS);
    user.mustChangePassword = false;
    user.passwordUpdatedAt = new Date();
    await user.save();
    return { updatedAt: user.passwordUpdatedAt.toISOString() };
  }

  public static async refreshToken(
    refreshToken: string,
    requestCustomDomain?: string | null
  ): Promise<IAuthTokens> {
    try {
      const decoded = jwt.verify(refreshToken, env.REFRESH_TOKEN_SECRET) as any;
      const user = await UserModel.findById(decoded.userId);
      if (!user || !user.isActive) {
        throw new UnauthorizedError('Invalid session user');
      }

      const reqHost = normalizeDomainHost(requestCustomDomain);
      const tokenHost = normalizeDomainHost(decoded.boundCustomDomain);
      if (reqHost && tokenHost && reqHost !== tokenHost) {
        throw new ForbiddenError(
          `Access denied: Session bound to '${tokenHost}' cannot refresh on domain '${reqHost}'.`
        );
      }

      const effectiveScope = reqHost || tokenHost || null;
      let resolvedTenantId = decoded.tenantId;
      let resolvedTenantSlug = decoded.tenantSlug;
      let resolvedIndustry = decoded.industry;

      if (effectiveScope) {
        const boundTenantDoc = await this.findTenantByDomainScope(effectiveScope, null);
        const memberships = await TenantMembershipModel.find({
          userId: user._id,
          isActive: true,
        });
        const scopeAuth = resolveScopedMembershipForDomain({
          scopedHost: effectiveScope,
          boundTenant: this.toScopedDescriptor(boundTenantDoc),
          user: {
            id: user._id.toString(),
            isPlatformAdmin: Boolean(user.isPlatformAdmin),
          },
          memberships: memberships.map((m) => ({
            id: m._id.toString(),
            tenantId: m.tenantId?.toString() || '',
            isActive: Boolean(m.isActive),
          })),
        });
        resolvedTenantId = scopeAuth.boundTenantId || resolvedTenantId;
        if (boundTenantDoc) {
          resolvedTenantSlug = boundTenantDoc.slug;
          resolvedIndustry = boundTenantDoc.industry;
        }
      }

      return this.generateTokens({
        userId: user._id.toString(),
        email: user.email,
        isPlatformAdmin: user.isPlatformAdmin,
        tenantId: resolvedTenantId,
        tenantSlug: resolvedTenantSlug,
        planCode: decoded.planCode,
        industry: resolvedIndustry,
        boundCustomDomain: effectiveScope || undefined,
      });
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }
      throw new UnauthorizedError('Refresh token expired or invalid');
    }
  }

  public static async getMe(
    userId: string,
    currentTenantId?: string,
    requestCustomDomain?: string | null,
    jwtBoundCustomDomain?: string | null
  ): Promise<IAuthenticatedUserSession> {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new NotFoundError('User profile not found');
    }

    const reqHost = normalizeDomainHost(requestCustomDomain);
    const jwtHost = normalizeDomainHost(jwtBoundCustomDomain);
    if (reqHost && jwtHost && reqHost !== jwtHost) {
      throw new ForbiddenError(
        `Access denied: Session bound to '${jwtHost}' cannot access domain '${reqHost}'.`
      );
    }

    const effectiveHost = reqHost || jwtHost || null;

    const memberships = await TenantMembershipModel.find({
      userId: user._id,
      isActive: true,
    }).populate('tenantId');

    const boundTenantDoc = effectiveHost
      ? await this.findTenantByDomainScope(effectiveHost, null)
      : null;
    const scopeAuth = resolveScopedMembershipForDomain({
      scopedHost: effectiveHost,
      boundTenant: this.toScopedDescriptor(boundTenantDoc),
      user: {
        id: user._id.toString(),
        isPlatformAdmin: Boolean(user.isPlatformAdmin),
      },
      memberships: memberships.map((m) => ({
        id: m._id.toString(),
        tenantId: (m.tenantId as any)?._id
          ? (m.tenantId as any)._id.toString()
          : m.tenantId?.toString() || '',
        isActive: Boolean(m.isActive),
      })),
    });

    const availableTenants: { tenant: ITenant; membership: ITenantMembership }[] = [];
    let activeTenant: ITenant | null = null;
    let activeMembership: any = null;
    const isTenantLocked = Boolean(scopeAuth.boundTenantId);

    for (const mem of memberships) {
      const t = mem.tenantId as any;
      if (!t || t.status === TenantStatus.ARCHIVED) continue;
      if (isTenantLocked && t._id.toString() !== scopeAuth.boundTenantId) {
        continue;
      }

      const formattedTenant = await this.formatTenant(t);
      const formattedMem = this.formatMembership(mem);
      availableTenants.push({ tenant: formattedTenant, membership: formattedMem });

      if (isTenantLocked) {
        activeTenant = formattedTenant;
        activeMembership = mem;
      } else if (currentTenantId && t._id.toString() === currentTenantId) {
        activeTenant = formattedTenant;
        activeMembership = mem;
      } else if (!activeTenant) {
        activeTenant = formattedTenant;
        activeMembership = mem;
      }
    }

    const tokens = this.generateTokens({
      userId: user._id.toString(),
      email: user.email,
      isPlatformAdmin: user.isPlatformAdmin,
      tenantId: activeTenant?.id,
      tenantSlug: activeTenant?.slug,
      planCode: activeTenant?.entitlements?.planCode,
      industry: activeTenant?.industry,
      boundCustomDomain: scopeAuth.boundCustomDomain || undefined,
    });

    return this.buildSession(user, activeMembership, activeTenant, availableTenants, tokens);
  }

  private static generateTokens(payload: {
    userId: string;
    email: string;
    isPlatformAdmin: boolean;
    tenantId?: string;
    tenantSlug?: string;
    planCode?: string;
    industry?: string;
    boundCustomDomain?: string;
  }): IAuthTokens {
    const accessToken = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as any,
    });
    const refreshToken = jwt.sign(payload, env.REFRESH_TOKEN_SECRET, {
      expiresIn: env.REFRESH_TOKEN_EXPIRES_IN as any,
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 mins in seconds
    };
  }

  private static buildSession(
    user: any,
    membership: any,
    tenant: ITenant | null,
    availableTenants: any[],
    tokens: IAuthTokens
  ): IAuthenticatedUserSession {
    return {
      user: {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isPlatformAdmin: user.isPlatformAdmin,
        avatarUrl: user.avatarUrl,
        isActive: user.isActive,
        mustChangePassword: Boolean(user.mustChangePassword),
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
      activeMembership: membership ? this.formatMembership(membership) : undefined,
      activeTenant: tenant || undefined,
      availableTenants,
      tokens,
    };
  }

  public static async formatTenant(t: any): Promise<ITenant> {
    const entitlements = await PlanEntitlementService.resolveForTenant(t);
    const hideBadge =
      Boolean(t.branding?.hidePlatformBadge) && Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed);

    return {
      id: t._id.toString(),
      name: t.name,
      slug: t.slug,
      industry: t.industry,
      industryBlueprintCode: t.industryBlueprintCode,
      ownerId: t.ownerId.toString(),
      status: t.status,
      statusReason: t.statusReason,
      logoUrl: t.logoUrl || t.branding?.logoUrl,
      customDomain: t.customDomain || t.branding?.customDomain,
      website: t.website,
      taxIdentifier: t.taxIdentifier,
      currency: t.currency,
      timezone: t.timezone,
      enabledModules: t.enabledModules || [],
      branding: t.branding
        ? {
            ...t.branding,
            hidePlatformBadge: hideBadge,
          }
        : undefined,
      organizationProfile: t.organizationProfile,
      subscription: t.subscription || {
        planId: entitlements.planId,
        planCode: entitlements.planCode,
        planName: entitlements.planName,
        tier: entitlements.tier,
        status: entitlements.status,
        billingCycle: 'monthly',
      },
      entitlements,
      securityPolicy: t.securityPolicy,
      settings: t.settings || {},
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    };
  }

  private static formatMembership(m: any): ITenantMembership {
    return {
      id: m._id.toString(),
      tenantId: m.tenantId?._id ? m.tenantId._id.toString() : m.tenantId.toString(),
      userId: m.userId.toString(),
      role: m.role,
      branchIds: (m.branchIds || []).map((b: any) => b.toString()),
      departmentId: m.departmentId?.toString(),
      title: m.title,
      isActive: m.isActive,
      joinedAt: m.joinedAt.toISOString(),
    };
  }
}
