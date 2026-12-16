import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { TenantModel } from '../../database/models/tenant.model';
import { UserModel } from '../../database/models/user.model';
import { TenantMembershipModel } from '../../database/models/tenant-membership.model';
import { BranchModel } from '../../database/models/branch.model';
import { SubscriptionPlanModel } from '../../database/models/subscription-plan.model';
import { IndustryBlueprintModel } from '../../database/models/industry-blueprint.model';
import { CustomFieldModel } from '../../database/models/custom-field.model';
import { AuditLogModel } from '../../database/models/audit-log.model';
import { OutboxEventModel } from '../../database/models/outbox-event.model';
import { PlatformLeadModel } from '../../database/models/platform-lead.model';
import { OutboxService } from '../../messaging/rabbitmq/outbox.service';
import { socketServer } from '../../realtime/socket.server';
import { env } from '../../config/env';
import {
  AssignTenantSubscriptionSchema,
  CreateIndustryBlueprintSchema,
  CreateSubscriptionPlanSchema,
  CreateSuperAdminTenantSchema,
  formatOrganizationAddress,
  ICustomIndustryBlueprint,
  IndustryType,
  IWhiteLabelBranding,
  SubscriptionStatus,
  TenantStatus,
  UpdateIndustryBlueprintSchema,
  UpdateSubscriptionPlanSchema,
  UpdateSuperAdminCredentialsSchema,
  UpdateTenantSchema,
  UserRole,
  WhiteLabelBrandingSchema,
} from '@businessos/shared';
import { z } from 'zod';
import { redisService } from '../../cache/redis.service';
import { rabbitMQConnection } from '../../messaging/rabbitmq/connection';
import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from '../../common/errors/app-error';
import { PlanEntitlementService, formatSubscriptionPlan } from './plan-entitlement.service';
import { TenantService } from '../tenants/tenant.service';

export class SuperAdminService {
  public static async getDashboardStats() {
    const pingStart = Date.now();
    try {
      await mongoose.connection.db?.admin().ping();
    } catch {
      // ignore ping timing fallback
    }
    const mongoLatencyMs = Math.max(1, Date.now() - pingStart);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [
      totalTenants,
      activeTenants,
      suspendedTenants,
      totalUsers,
      totalBranches,
      newTenantsThisMonth,
      industryBreakdown,
      tenantsForMrr,
      plans,
      customBlueprintsCount,
      totalLeads,
      newLeads,
      hotLeads,
      pendingOutboxCount,
      publishedOutboxCount,
      failedOutboxCount,
      recentTenantsRaw,
      recentAuditRaw,
      allTenantsDates,
    ] = await Promise.all([
      TenantModel.countDocuments(),
      TenantModel.countDocuments({ status: TenantStatus.ACTIVE }),
      TenantModel.countDocuments({ status: TenantStatus.SUSPENDED }),
      UserModel.countDocuments(),
      BranchModel.countDocuments({ isActive: true }),
      TenantModel.countDocuments({ createdAt: { $gte: startOfMonth } }),
      TenantModel.aggregate([
        { $group: { _id: '$industry', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      TenantModel.find({ status: TenantStatus.ACTIVE }).select('industry subscription settings enabledModules'),
      PlanEntitlementService.listPlans(false),
      IndustryBlueprintModel.countDocuments({ isActive: { $ne: false } }),
      PlatformLeadModel.countDocuments({ isDeleted: false }),
      PlatformLeadModel.countDocuments({ isDeleted: false, status: 'NEW' }),
      PlatformLeadModel.countDocuments({ isDeleted: false, priority: 'HOT' }),
      OutboxEventModel.countDocuments({ status: 'PENDING' }),
      OutboxEventModel.countDocuments({ status: 'PUBLISHED' }),
      OutboxEventModel.countDocuments({ status: 'FAILED' }),
      TenantModel.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select('name slug industry status subscription.planName createdAt'),
      AuditLogModel.find()
        .sort({ createdAt: -1 })
        .limit(20)
        .select('action module userEmail ipAddress createdAt metadata')
        .lean(),
      TenantModel.find().select('createdAt').lean(),
    ]);

    const planById = new Map(plans.map((p) => [p.id, p]));
    const planByCode = new Map(plans.map((p) => [p.code.toUpperCase(), p]));
    let monthlyRecurringRevenue = 0;
    let activeSubscriptionsCount = 0;
    const mrrByIndustry = new Map<string, number>();

    for (const t of tenantsForMrr) {
      const sub = t.subscription;
      if (sub?.status && [SubscriptionStatus.CANCELLED, SubscriptionStatus.EXPIRED].includes(sub.status)) {
        continue;
      }
      activeSubscriptionsCount += 1;
      const plan =
        (sub?.planId && planById.get(sub.planId)) ||
        (sub?.planCode && planByCode.get(sub.planCode.toUpperCase())) ||
        plans.find((p) => p.isDefault) ||
        plans[0];
      if (plan) {
        const monthlyValue =
          sub?.billingCycle === 'annual' ? Math.round((plan.priceAnnual || 0) / 12) : plan.priceMonthly || 0;
        monthlyRecurringRevenue += monthlyValue;
        mrrByIndustry.set(t.industry, (mrrByIndustry.get(t.industry) || 0) + monthlyValue);
      }
    }

    // Build 6-month cumulative tenant growth curve from real persisted tenant dates
    const now = new Date();
    const monthlyGrowth: { label: string; newCount: number; total: number }[] = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const bucketStart = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const bucketEnd = new Date(now.getFullYear(), now.getMonth() - offset + 1, 1);
      const label = bucketStart.toLocaleDateString('en-US', { month: 'short' });
      const newCount = allTenantsDates.filter((t) => {
        const d = t.createdAt ? new Date(t.createdAt) : null;
        return d && d >= bucketStart && d < bucketEnd;
      }).length;
      const cumulative = allTenantsDates.filter((t) => {
        const d = t.createdAt ? new Date(t.createdAt) : null;
        return d && d < bucketEnd;
      }).length;
      monthlyGrowth.push({ label, newCount, total: cumulative });
    }

    const builtInIndustriesCount = Object.values(IndustryType).filter(
      (ind) => ind !== IndustryType.CUSTOM
    ).length;
    const distinctTenantModules = new Set(
      tenantsForMrr.flatMap((t: any) => (Array.isArray(t.enabledModules) ? t.enabledModules : []))
    );
    const publishedModulesCount = Math.max(distinctTenantModules.size, builtInIndustriesCount * 6);
    const operationalHealthPct =
      totalTenants > 0 ? Math.round((activeTenants / totalTenants) * 1000) / 10 : 100;

    // System health status
    const dbStatus = mongoose.connection.readyState === 1 ? 'UP' : 'DOWN';
    const redisClient = redisService.getClient();
    const redisStatus = redisClient && redisClient.status === 'ready' ? 'UP' : 'DOWN';
    const rmqChannel = rabbitMQConnection.getChannel();
    const rmqStatus = rmqChannel ? 'UP' : 'DOWN';

    return {
      metrics: {
        totalTenants,
        activeTenants,
        suspendedTenants,
        totalUsers,
        totalBranches,
        newTenantsThisMonth,
        monthlyRecurringRevenue,
        arrRunRate: monthlyRecurringRevenue * 12,
        activeSubscriptionsCount,
        activePlansCount: plans.filter((p) => p.isActive).length,
        activeIndustriesCount: builtInIndustriesCount + customBlueprintsCount,
        builtInIndustriesCount,
        customBlueprintsCount,
        publishedModulesCount,
        totalLeads,
        newLeads,
        hotLeads,
        operationalHealthPct,
      },
      industryBreakdown: industryBreakdown.map((item) => ({
        industry: item._id,
        count: item.count,
        mrr: mrrByIndustry.get(item._id) || 0,
      })),
      monthlyGrowth,
      recentTenants: recentTenantsRaw.map((t) => ({
        id: t._id.toString(),
        name: t.name,
        slug: t.slug,
        industry: t.industry,
        status: t.status,
        planName: t.subscription?.planName || 'Starter Plan',
        createdAt: t.createdAt,
      })),
      auditActivity: recentAuditRaw.map((a: any) => ({
        id: a._id.toString(),
        action: a.action,
        module: a.module,
        userEmail: a.userEmail || 'system',
        ipAddress: a.ipAddress,
        createdAt: a.createdAt,
        metadata: a.metadata,
      })),
      systemHealth: {
        database: dbStatus,
        redis: redisStatus,
        rabbitmq: rmqStatus,
        mongoLatencyMs,
        pendingOutboxCount,
        publishedOutboxCount,
        failedOutboxCount,
        socketConnections: socketServer.getConnectedCount(),
        memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
        osTotalMemMb: Math.round(os.totalmem() / (1024 * 1024)),
        osFreeMemMb: Math.round(os.freemem() / (1024 * 1024)),
        osCpuCount: os.cpus().length,
        osLoadAvg: Number(os.loadavg()[0].toFixed(2)),
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
    };
  }

  public static async listTenants(query: {
    page?: number;
    limit?: number;
    industry?: string;
    status?: string;
    search?: string;
  }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query.industry) filter.industry = query.industry;
    if (query.status) filter.status = query.status;
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { slug: { $regex: query.search, $options: 'i' } },
        { customDomain: { $regex: query.search, $options: 'i' } },
      ];
    }

    const [tenants, total, plans] = await Promise.all([
      TenantModel.find(filter)
        .populate('ownerId', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      TenantModel.countDocuments(filter),
      PlanEntitlementService.listPlans(false),
    ]);

    const planById = new Map(plans.map((p) => [p.id, p]));
    const planByCode = new Map(plans.map((p) => [p.code.toUpperCase(), p]));

    const entitlementMap = await PlanEntitlementService.resolveMapForTenants(tenants);
    const tenantIds = tenants.map((t) => t._id);

    const [memberCounts, branchCounts] = await Promise.all([
      TenantMembershipModel.aggregate([
        { $match: { tenantId: { $in: tenantIds }, isActive: true } },
        { $group: { _id: '$tenantId', count: { $sum: 1 } } },
      ]),
      BranchModel.aggregate([
        { $match: { tenantId: { $in: tenantIds }, isActive: true } },
        { $group: { _id: '$tenantId', count: { $sum: 1 } } },
      ]),
    ]);

    const memberCountByTenant = new Map(memberCounts.map((m) => [m._id.toString(), m.count]));
    const branchCountByTenant = new Map(branchCounts.map((b) => [b._id.toString(), b.count]));

    const enriched = tenants.map((t) => {
      const id = t._id.toString();
      const entitlements = entitlementMap.get(id);
      const matchedPlan =
        (entitlements?.planId && planById.get(entitlements.planId)) ||
        (entitlements?.planCode && planByCode.get(entitlements.planCode.toUpperCase())) ||
        plans.find((p) => p.isDefault) ||
        plans[0];
      const computedMrr = matchedPlan
        ? t.subscription?.billingCycle === 'annual'
          ? Math.round((matchedPlan.priceAnnual || 0) / 12)
          : matchedPlan.priceMonthly || 0
        : 0;
      return {
        ...t.toObject(),
        id,
        mrr: t.status === TenantStatus.ACTIVE ? computedMrr : 0,
        entitlements,
        usage: {
          usersCount: memberCountByTenant.get(id) || 0,
          branchesCount: branchCountByTenant.get(id) || 0,
          customFieldsCount: (
            t.organizationProfile?.customVisibleFields ||
            t.branding?.customVisibleFields ||
            []
          ).length,
        },
      };
    });

    return {
      tenants: enriched,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  public static async updateTenantStatus(
    tenantId: string,
    status: TenantStatus,
    statusReason?: string
  ) {
    const tenant = await TenantModel.findByIdAndUpdate(
      tenantId,
      { $set: { status, statusReason } },
      { new: true }
    );
    if (!tenant) throw new NotFoundError('Tenant workspace not found');
    socketServer.emitToSuperAdmin('platform:tenant.updated', { id: tenant._id.toString(), status });
    socketServer.emitToSuperAdmin('platform:stats.changed', { source: 'tenant.status' });
    return tenant;
  }

  public static async listPlans() {
    return PlanEntitlementService.listPlans(false);
  }

  public static async createPlan(input: z.infer<typeof CreateSubscriptionPlanSchema>) {
    await PlanEntitlementService.ensureDefaultPlansSeeded();
    const existing = await SubscriptionPlanModel.findOne({ code: input.code.toUpperCase() });
    if (existing) {
      throw new ConflictError(`Subscription plan code '${input.code}' already exists`);
    }

    if (input.isDefault) {
      await SubscriptionPlanModel.updateMany({}, { $set: { isDefault: false } });
    }

    const doc = await SubscriptionPlanModel.create({
      ...input,
      code: input.code.toUpperCase(),
    });
    socketServer.emitToSuperAdmin('platform:stats.changed', { source: 'plan.created' });
    return formatSubscriptionPlan(doc);
  }

  public static async updatePlan(planId: string, input: z.infer<typeof UpdateSubscriptionPlanSchema>) {
    await PlanEntitlementService.ensureDefaultPlansSeeded();
    const existing = await SubscriptionPlanModel.findById(planId);
    if (!existing) {
      throw new NotFoundError('Subscription plan not found');
    }

    if (input.isDefault) {
      await SubscriptionPlanModel.updateMany({ _id: { $ne: planId } }, { $set: { isDefault: false } });
    }

    const updated = await SubscriptionPlanModel.findByIdAndUpdate(
      planId,
      {
        $set: {
          ...input,
          ...(input.featureFlags ? { featureFlags: { ...existing.featureFlags, ...input.featureFlags } } : {}),
          ...(input.quotas ? { quotas: { ...existing.quotas, ...input.quotas } } : {}),
        },
      },
      { new: true }
    );

    return formatSubscriptionPlan(updated!);
  }

  public static async deletePlan(planId: string) {
    await PlanEntitlementService.ensureDefaultPlansSeeded();
    const existing = await SubscriptionPlanModel.findById(planId);
    if (!existing) throw new NotFoundError('Subscription plan not found');

    const assignedTenants = await TenantModel.countDocuments({
      $or: [{ 'subscription.planId': planId }, { 'subscription.planCode': existing.code }],
    });
    if (assignedTenants > 0) {
      throw new ValidationError(
        `Cannot delete plan '${existing.name}' because ${assignedTenants} tenant(s) are currently assigned to it.`
      );
    }

    await SubscriptionPlanModel.findByIdAndDelete(planId);
    socketServer.emitToSuperAdmin('platform:stats.changed', { source: 'plan.deleted' });
    return { deletedId: planId, code: existing.code };
  }

  public static async assignTenantSubscription(
    tenantId: string,
    input: z.infer<typeof AssignTenantSubscriptionSchema>
  ) {
    const [tenant, plans] = await Promise.all([
      TenantModel.findById(tenantId),
      PlanEntitlementService.ensureDefaultPlansSeeded(),
    ]);
    if (!tenant) throw new NotFoundError('Tenant workspace not found');

    const targetPlan =
      plans.find((p) => input.planId && p.id === input.planId) ||
      plans.find((p) => input.planCode && p.code.toUpperCase() === input.planCode.toUpperCase()) ||
      plans.find((p) => p.code === tenant.subscription?.planCode);

    if (!targetPlan) {
      throw new NotFoundError('Target subscription plan not found');
    }

    const nextSubscription = {
      ...(tenant.subscription || {}),
      planId: targetPlan.id,
      planCode: targetPlan.code,
      planName: targetPlan.name,
      tier: targetPlan.tier,
      status: input.status || tenant.subscription?.status || SubscriptionStatus.ACTIVE,
      billingCycle: input.billingCycle || tenant.subscription?.billingCycle || 'monthly',
      currentPeriodStart:
        tenant.subscription?.currentPeriodStart || new Date().toISOString(),
      overrides: input.overrides ?? tenant.subscription?.overrides,
    };

    const nextTenantData: any = {
      ...tenant.toObject(),
      subscription: nextSubscription,
    };
    const resolvedEntitlements = await PlanEntitlementService.resolveForTenant(nextTenantData);

    const updatedBranding = tenant.branding
      ? {
          ...tenant.branding,
          hidePlatformBadge:
            Boolean(tenant.branding.hidePlatformBadge) &&
            Boolean(resolvedEntitlements.featureFlags.hidePlatformBadgeAllowed),
        }
      : undefined;

    const updated = await TenantModel.findByIdAndUpdate(
      tenantId,
      {
        $set: {
          subscription: nextSubscription,
          'settings.plan': targetPlan.name,
          ...(updatedBranding ? { branding: updatedBranding } : {}),
        },
      },
      { new: true }
    );

    const payload = {
      ...updated!.toObject(),
      id: updated!._id.toString(),
      entitlements: resolvedEntitlements,
    };
    socketServer.emitToSuperAdmin('platform:tenant.updated', payload);
    socketServer.emitToSuperAdmin('platform:stats.changed', { source: 'tenant.subscription' });
    return payload;
  }

  public static async updateTenantWhiteLabel(
    tenantId: string,
    input: {
      profile?: z.infer<typeof UpdateTenantSchema>;
      branding?: Partial<z.infer<typeof WhiteLabelBrandingSchema>>;
    }
  ) {
    if (input.profile) {
      await TenantService.updateProfile(tenantId, input.profile);
    }
    if (input.branding) {
      await TenantService.updateBranding(tenantId, input.branding, {
        syncOrganizationProfile: !input.profile,
      });
    }
    const ctx = await TenantService.getContext(tenantId);
    await AuditLogModel.create({
      action: 'TENANT_WHITE_LABEL_UPDATED',
      module: 'SUPER_ADMIN_WHITE_LABEL',
      resourceId: tenantId,
      metadata: { name: ctx.name, customDomain: ctx.customDomain },
    }).catch(() => undefined);
    socketServer.emitToSuperAdmin('platform:tenant.updated', { id: tenantId, customDomain: ctx.customDomain });
    socketServer.emitToSuperAdmin('platform:stats.changed', { source: 'white-label.updated' });
    socketServer.emitToTenant(tenantId, 'tenant:branding.updated', ctx.branding);
    return ctx;
  }

  public static async verifyTenantDomain(tenantId: string, customDomain: string) {
    const verification = await TenantService.verifyCustomDomain(tenantId, customDomain);
    await AuditLogModel.create({
      action: 'TENANT_DOMAIN_VERIFIED',
      module: 'SUPER_ADMIN_WHITE_LABEL',
      resourceId: tenantId,
      metadata: { customDomain: verification.customDomain, verifiedVia: verification.verifiedVia },
    }).catch(() => undefined);
    socketServer.emitToSuperAdmin('platform:tenant.updated', {
      id: tenantId,
      customDomain: verification.customDomain,
      domainVerified: true,
    });
    socketServer.emitToSuperAdmin('platform:stats.changed', { source: 'white-label.domain-verified' });
    return verification;
  }

  private static formatIndustryBlueprint(doc: any): ICustomIndustryBlueprint {
    return {
      id: doc._id ? doc._id.toString() : doc.id,
      code: doc.code,
      name: doc.name,
      badge: doc.badge,
      tagline: doc.tagline || '',
      description: doc.description || '',
      accentColor: doc.accentColor || '#4F46E5',
      iconName: doc.iconName || 'Building2',
      baseIndustry: doc.baseIndustry,
      defaultCurrency: doc.defaultCurrency || 'USD',
      defaultTimezone: doc.defaultTimezone || 'UTC',
      complianceStandards: doc.complianceStandards || [],
      terminology: doc.terminology,
      modules: doc.modules || [],
      defaultCustomBrandFields: doc.defaultCustomBrandFields || [],
      entitySchemaFields: doc.entitySchemaFields || [],
      defaultRoles: doc.defaultRoles || [],
      defaultKpis: doc.defaultKpis || [],
      defaultPlanCode: doc.defaultPlanCode || 'GROWTH',
      version: doc.version || 'v1.0.0',
      isActive: doc.isActive !== false,
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
      updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
    };
  }

  public static async listIndustryBlueprints(): Promise<ICustomIndustryBlueprint[]> {
    const docs = await IndustryBlueprintModel.find().sort({ createdAt: -1 });
    return docs.map((d) => this.formatIndustryBlueprint(d));
  }

  public static async createIndustryBlueprint(
    input: z.infer<typeof CreateIndustryBlueprintSchema>
  ): Promise<ICustomIndustryBlueprint> {
    const existing = await IndustryBlueprintModel.findOne({ code: input.code.toUpperCase() });
    if (existing) {
      throw new ConflictError(`Industry blueprint code '${input.code}' already exists`);
    }
    const created = await IndustryBlueprintModel.create({
      ...input,
      code: input.code.toUpperCase(),
    });
    socketServer.emitToSuperAdmin('platform:stats.changed', { source: 'industry.created' });
    return this.formatIndustryBlueprint(created);
  }

  public static async updateIndustryBlueprint(
    blueprintId: string,
    input: z.infer<typeof UpdateIndustryBlueprintSchema>
  ): Promise<ICustomIndustryBlueprint> {
    const updated = await IndustryBlueprintModel.findByIdAndUpdate(
      blueprintId,
      { $set: input },
      { new: true }
    );
    if (!updated) throw new NotFoundError('Industry blueprint not found');
    return this.formatIndustryBlueprint(updated);
  }

  public static async deleteIndustryBlueprint(blueprintId: string) {
    const deleted = await IndustryBlueprintModel.findByIdAndDelete(blueprintId);
    if (!deleted) throw new NotFoundError('Industry blueprint not found');
    return { deletedId: blueprintId, code: deleted.code };
  }

  public static async provisionTenantOrganization(
    input: z.infer<typeof CreateSuperAdminTenantSchema>
  ) {
    const cleanSlug = input.slug.trim().toLowerCase();
    const existingSlug = await TenantModel.findOne({ slug: cleanSlug });
    if (existingSlug) {
      throw new ConflictError(`Tenant workspace slug '${cleanSlug}' is already taken`);
    }

    const cleanDomain = (input.customDomain || '').trim().toLowerCase();
    if (cleanDomain) {
      const takenDomain = await TenantModel.findOne({ customDomain: cleanDomain });
      if (takenDomain) {
        throw new ConflictError(`Custom domain '${cleanDomain}' is already assigned to another workspace`);
      }
    }

    const [plans, blueprint] = await Promise.all([
      PlanEntitlementService.ensureDefaultPlansSeeded(),
      input.industryBlueprintCode
        ? IndustryBlueprintModel.findOne({ code: input.industryBlueprintCode.toUpperCase() })
        : Promise.resolve(null),
    ]);

    const targetPlan =
      plans.find((p) => input.planId && p.id === input.planId) ||
      plans.find((p) => p.code.toUpperCase() === input.planCode.toUpperCase()) ||
      plans[0];

    if (!targetPlan) {
      throw new ValidationError('No active subscription plan available for provisioning.');
    }

    let owner = await UserModel.findOne({ email: input.ownerEmail.toLowerCase() });
    let createdOwner = false;
    if (!owner) {
      const passwordHash = await bcrypt.hash(input.ownerPassword, env.PASSWORD_SALT_ROUNDS);
      owner = await UserModel.create({
        email: input.ownerEmail.toLowerCase(),
        passwordHash,
        firstName: input.ownerFirstName,
        lastName: input.ownerLastName,
        phone: input.supportPhone,
        isPlatformAdmin: false,
        mustChangePassword: true,
        isActive: true,
      });
      createdOwner = true;
    }

    const customBrandFields =
      input.customVisibleFields && input.customVisibleFields.length > 0
        ? input.customVisibleFields
        : blueprint?.defaultCustomBrandFields || [];

    const allowHideBadge =
      input.allowHideBadgeOverride ?? targetPlan.featureFlags.hidePlatformBadgeAllowed;

    const initialBranding: IWhiteLabelBranding = {
      enabled: true,
      appName: (input.appName || input.name).slice(0, 28),
      tagline: input.tagline || blueprint?.tagline || `${input.name} Operations & Portal`,
      customDomain: cleanDomain,
      domainVerified: false,
      cnameTarget: 'app.barinatech.online',
      verificationToken: `bos-verify=${cleanSlug}`,
      sslStatus: 'pending',
      logoUrl: input.logoUrl || '',
      primaryColor: input.primaryColor || blueprint?.accentColor || '#4F46E5',
      secondaryColor: input.secondaryColor || '#0F172A',
      welcomeHeadline: `Welcome to ${input.name}`,
      welcomeDescription: `Official digital workspace and client portal for ${input.legalName || input.name}.`,
      supportEmail: input.officialEmail,
      supportPhone: input.supportPhone,
      legalName: input.legalName || input.name,
      addressSummary: formatOrganizationAddress(input.address),
      footerText: `© ${new Date().getFullYear()} ${input.legalName || input.name}. All rights reserved.`,
      terminology: {
        customerLabel: blueprint?.terminology?.customerLabel || 'Customer',
        staffLabel: blueprint?.terminology?.staffLabel || 'Staff',
        workspaceLabel: blueprint?.terminology?.workspaceLabel || 'Workspace',
      },
      hidePlatformBadge: Boolean(input.hidePlatformBadge) && Boolean(allowHideBadge),
      customVisibleFields: customBrandFields,
    };

    const enabledModules = blueprint?.modules?.length
      ? blueprint.modules.map((m: any) => m.key)
      : targetPlan.allowedModules[0] === '*'
        ? ['dashboard', 'portal', 'settings', 'employees', 'billing', 'reports']
        : targetPlan.allowedModules;

    let createdTenantId: mongoose.Types.ObjectId | null = null;
    try {
      const tenant = await TenantModel.create({
        name: input.name,
        slug: cleanSlug,
        industry: input.industry,
        industryBlueprintCode: input.industryBlueprintCode?.toUpperCase(),
        ownerId: owner._id,
        status: TenantStatus.ACTIVE,
        logoUrl: input.logoUrl,
        ...(cleanDomain ? { customDomain: cleanDomain } : {}),
        website: input.website,
        taxIdentifier: input.taxIdentifier,
        currency: input.currency,
        timezone: input.timezone,
        enabledModules,
        branding: initialBranding,
        organizationProfile: {
          legalName: input.legalName || input.name,
          officialEmail: input.officialEmail,
          supportPhone: input.supportPhone,
          address: input.address,
          registrationCode: input.taxIdentifier,
          affiliationCode: input.affiliationCode,
          signatoryName: input.signatoryName,
          signatoryTitle: input.signatoryTitle,
          customVisibleFields: customBrandFields,
        },
        subscription: {
          planId: targetPlan.id,
          planCode: targetPlan.code,
          planName: targetPlan.name,
          tier: targetPlan.tier,
          status: input.subscriptionStatus,
          billingCycle: input.billingCycle,
          currentPeriodStart: new Date().toISOString(),
          overrides:
            input.allowCustomDomainOverride !== undefined ||
            input.allowHideBadgeOverride !== undefined
              ? {
                  featureFlags: {
                    ...(input.allowCustomDomainOverride !== undefined
                      ? { customDomainEnabled: input.allowCustomDomainOverride }
                      : {}),
                    ...(input.allowHideBadgeOverride !== undefined
                      ? { hidePlatformBadgeAllowed: input.allowHideBadgeOverride }
                      : {}),
                  },
                }
              : undefined,
        },
        securityPolicy: input.securityPolicy,
        settings: {
          plan: targetPlan.name,
          industryBlueprintName: blueprint?.name,
          ownerInitialPassword: input.ownerPassword,
        },
      });
      createdTenantId = tenant._id;

      const mainBranch = await BranchModel.create({
        tenantId: tenant._id,
        name: input.branchName || 'Main Headquarters',
        code: (input.branchCode || 'HQ').toUpperCase(),
        isMainBranch: true,
        address: input.address?.line1
          ? {
              line1: input.address.line1,
              line2: input.address.line2,
              city: input.address.city || '',
              state: input.address.state || '',
              country: input.address.country || '',
              postalCode: input.address.postalCode || '',
            }
          : undefined,
        phone: input.supportPhone,
        email: input.officialEmail,
        isActive: true,
      });

      await TenantMembershipModel.create({
        tenantId: tenant._id,
        userId: owner._id,
        role: UserRole.TENANT_OWNER,
        branchIds: [mainBranch._id],
        title: input.signatoryTitle || 'Organization Owner',
        isActive: true,
      });

      if (blueprint?.entitySchemaFields?.length) {
        await CustomFieldModel.insertMany(
          blueprint.entitySchemaFields.map((sf: any, idx: number) => ({
            tenantId: tenant._id,
            module: blueprint.modules?.[0]?.key || 'core',
            entityName: sf.entityName,
            name: sf.name,
            fieldKey: sf.fieldKey,
            fieldType: sf.fieldType,
            validation: {
              required: Boolean(sf.required),
              ...(sf.options ? { options: sf.options.map((o: string) => ({ label: o, value: o })) } : {}),
            },
            order: idx + 1,
            isVisible: true,
            isFilterable: true,
          }))
        );
      }

      await OutboxService.recordEvent({
        tenantId: tenant._id.toString(),
        eventType: 'tenant.provisioned_by_super_admin',
        routingKey: 'tenant.registered',
        payload: {
          tenantId: tenant._id.toString(),
          name: tenant.name,
          slug: tenant.slug,
          industry: tenant.industry,
          industryBlueprintCode: tenant.industryBlueprintCode,
          ownerEmail: owner.email,
          planCode: targetPlan.code,
        },
      });

      const entitlements = await PlanEntitlementService.resolveForTenant(tenant);
      const provisionedPayload = {
        ...tenant.toObject(),
        id: tenant._id.toString(),
        entitlements,
        mainBranch: { id: mainBranch._id.toString(), name: mainBranch.name, code: mainBranch.code },
        owner: {
          id: owner._id.toString(),
          firstName: owner.firstName,
          lastName: owner.lastName,
          email: owner.email,
        },
      };

      await AuditLogModel.create({
        action: 'TENANT_PROVISIONED',
        module: 'SUPER_ADMIN',
        resourceId: tenant._id.toString(),
        metadata: { name: tenant.name, slug: tenant.slug, industry: tenant.industry },
      }).catch(() => undefined);

      socketServer.emitToSuperAdmin('platform:tenant.created', provisionedPayload);
      socketServer.emitToSuperAdmin('platform:stats.changed', { source: 'tenant.created' });

      return provisionedPayload;
    } catch (error) {
      if (createdTenantId) {
        await Promise.allSettled([
          CustomFieldModel.deleteMany({ tenantId: createdTenantId }),
          TenantMembershipModel.deleteMany({ tenantId: createdTenantId }),
          BranchModel.deleteMany({ tenantId: createdTenantId }),
          TenantModel.deleteOne({ _id: createdTenantId }),
        ]);
      }
      if (createdOwner && owner?._id) {
        await UserModel.deleteOne({ _id: owner._id }).catch(() => undefined);
      }
      throw error;
    }
  }

  private static syncSuperAdminEnvFile(updates: {
    email?: string;
    password?: string;
    name?: string;
  }): void {
    const candidates = [
      path.resolve(__dirname, '../../../../.env'),
      path.resolve(process.cwd(), '.env'),
    ];
    const targetPath = candidates.find((p) => fs.existsSync(p));
    if (!targetPath) return;

    let content = fs.readFileSync(targetPath, 'utf-8');
    const upsertVar = (key: string, val: string) => {
      const escaped = val.replace(/\r?\n/g, '');
      const regex = new RegExp(`^${key}=.*$`, 'm');
      if (regex.test(content)) {
        content = content.replace(regex, `${key}=${escaped}`);
      } else {
        content = `${content.trimEnd()}\n${key}=${escaped}\n`;
      }
    };

    if (updates.email) {
      upsertVar('SUPER_ADMIN_EMAIL', updates.email);
      env.SUPER_ADMIN_EMAIL = updates.email;
    }
    if (updates.password) {
      upsertVar('SUPER_ADMIN_PASSWORD', updates.password);
      env.SUPER_ADMIN_PASSWORD = updates.password;
    }
    if (updates.name) {
      upsertVar('SUPER_ADMIN_NAME', updates.name);
      env.SUPER_ADMIN_NAME = updates.name;
    }

    fs.writeFileSync(targetPath, content, 'utf-8');
  }

  public static async getCredentialsProfile(userId: string) {
    if (mongoose.connection.readyState !== 1 || userId === 'usr-super-admin-env') {
      const parts = env.SUPER_ADMIN_NAME.trim().split(/\s+/);
      return {
        id: 'usr-super-admin-env',
        email: env.SUPER_ADMIN_EMAIL,
        name: env.SUPER_ADMIN_NAME,
        firstName: parts[0] || 'Super',
        lastName: parts.slice(1).join(' ') || 'Administrator',
        envSeededEmail: env.SUPER_ADMIN_EMAIL,
      };
    }

    const user = await UserModel.findById(userId).lean();
    if (!user || !user.isPlatformAdmin) {
      throw new NotFoundError('Super Admin account not found');
    }
    return {
      id: user._id.toString(),
      email: user.email,
      name: `${user.firstName} ${user.lastName}`.trim(),
      firstName: user.firstName,
      lastName: user.lastName,
      passwordUpdatedAt: user.passwordUpdatedAt ? new Date(user.passwordUpdatedAt).toISOString() : undefined,
      envSeededEmail: env.SUPER_ADMIN_EMAIL,
    };
  }

  public static async updateCredentials(
    userId: string,
    input: z.infer<typeof UpdateSuperAdminCredentialsSchema>
  ) {
    if (mongoose.connection.readyState !== 1 || userId === 'usr-super-admin-env') {
      if (input.currentPassword !== env.SUPER_ADMIN_PASSWORD) {
        throw new UnauthorizedError('Current Super Admin password is incorrect');
      }
      this.syncSuperAdminEnvFile({
        email: input.email?.toLowerCase(),
        password: input.newPassword,
        name: input.name?.trim(),
      });
      const parts = env.SUPER_ADMIN_NAME.trim().split(/\s+/);
      return {
        id: 'usr-super-admin-env',
        email: env.SUPER_ADMIN_EMAIL,
        firstName: parts[0] || 'Super',
        lastName: parts.slice(1).join(' ') || 'Administrator',
        name: env.SUPER_ADMIN_NAME,
        passwordUpdatedAt: new Date().toISOString(),
      };
    }

    const user = await UserModel.findById(userId);
    if (!user || !user.isPlatformAdmin) {
      throw new NotFoundError('Super Admin account not found');
    }

    const isMatch = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Current Super Admin password is incorrect');
    }

    let nextEmail: string | undefined;
    if (input.email && input.email.toLowerCase() !== user.email) {
      const normalized = input.email.toLowerCase();
      const conflict = await UserModel.findOne({ email: normalized, _id: { $ne: user._id } }).lean();
      if (conflict) {
        throw new ConflictError('Another account already uses this email address');
      }
      user.email = normalized;
      nextEmail = normalized;
    }

    let nextName: string | undefined;
    if (input.name) {
      const parts = input.name.trim().split(/\s+/);
      user.firstName = parts[0] || 'Super';
      user.lastName = parts.slice(1).join(' ') || 'Administrator';
      nextName = input.name.trim();
    }

    if (input.newPassword) {
      user.passwordHash = await bcrypt.hash(input.newPassword, env.PASSWORD_SALT_ROUNDS);
      user.passwordUpdatedAt = new Date();
    }

    await user.save();

    try {
      this.syncSuperAdminEnvFile({
        email: nextEmail,
        password: input.newPassword,
        name: nextName,
      });
    } catch {
      // Keep DB update even if .env file is read-only in containerized production
    }

    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      name: `${user.firstName} ${user.lastName}`.trim(),
      passwordUpdatedAt: user.passwordUpdatedAt ? user.passwordUpdatedAt.toISOString() : undefined,
    };
  }
}
