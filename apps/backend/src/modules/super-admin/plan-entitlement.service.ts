import {
  DEFAULT_SUBSCRIPTION_PLANS,
  ISubscriptionPlan,
  ITenant,
  ITenantEntitlements,
  resolveTenantEntitlements,
} from '@businessos/shared';
import {
  ISubscriptionPlanDocument,
  SubscriptionPlanModel,
} from '../../database/models/subscription-plan.model';

let plansSeedChecked = false;

export function formatSubscriptionPlan(doc: ISubscriptionPlanDocument | any): ISubscriptionPlan {
  return {
    id: doc._id ? doc._id.toString() : doc.id,
    code: doc.code,
    name: doc.name,
    tier: doc.tier,
    tagline: doc.tagline || '',
    priceMonthly: doc.priceMonthly,
    priceAnnual: doc.priceAnnual,
    currency: doc.currency || 'USD',
    isActive: doc.isActive !== false,
    isDefault: Boolean(doc.isDefault),
    isPopular: Boolean(doc.isPopular),
    sortOrder: doc.sortOrder ?? 0,
    industryScope: doc.industryScope || 'ALL',
    allowedModules: doc.allowedModules || [],
    featureFlags: {
      customDomainEnabled: Boolean(doc.featureFlags?.customDomainEnabled),
      hidePlatformBadgeAllowed: Boolean(doc.featureFlags?.hidePlatformBadgeAllowed),
      customBrandFieldsEnabled: doc.featureFlags?.customBrandFieldsEnabled !== false,
      advancedAnalytics: Boolean(doc.featureFlags?.advancedAnalytics),
      multiBranchEnabled: Boolean(doc.featureFlags?.multiBranchEnabled),
      apiWebhookAccess: Boolean(doc.featureFlags?.apiWebhookAccess),
    },
    quotas: {
      maxUsers: doc.quotas?.maxUsers ?? 15,
      maxCustomersOrStudents: doc.quotas?.maxCustomersOrStudents ?? 250,
      maxBranches: doc.quotas?.maxBranches ?? 1,
      maxCustomBrandFields: doc.quotas?.maxCustomBrandFields ?? 3,
      maxStorageMb: doc.quotas?.maxStorageMb ?? 2048,
    },
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

export class PlanEntitlementService {
  /**
   * Idempotently ensures default Starter, Growth, and Enterprise plans exist in MongoDB.
   */
  public static async ensureDefaultPlansSeeded(): Promise<ISubscriptionPlan[]> {
    if (!plansSeedChecked) {
      const existingCount = await SubscriptionPlanModel.countDocuments();
      if (existingCount === 0) {
        await Promise.all(
          DEFAULT_SUBSCRIPTION_PLANS.map((plan) =>
            SubscriptionPlanModel.findOneAndUpdate(
              { code: plan.code },
              {
                $setOnInsert: {
                  code: plan.code,
                  name: plan.name,
                  tier: plan.tier,
                  tagline: plan.tagline,
                  priceMonthly: plan.priceMonthly,
                  priceAnnual: plan.priceAnnual,
                  currency: plan.currency,
                  isActive: plan.isActive,
                  isDefault: Boolean(plan.isDefault),
                  isPopular: Boolean(plan.isPopular),
                  sortOrder: plan.sortOrder,
                  industryScope: plan.industryScope,
                  allowedModules: plan.allowedModules,
                  featureFlags: plan.featureFlags,
                  quotas: plan.quotas,
                },
              },
              { upsert: true, new: true }
            )
          )
        );
      }
      plansSeedChecked = true;
    }

    const docs = await SubscriptionPlanModel.find().sort({ sortOrder: 1, priceMonthly: 1 });
    return docs.map(formatSubscriptionPlan);
  }

  public static async listPlans(activeOnly = false): Promise<ISubscriptionPlan[]> {
    const allPlans = await this.ensureDefaultPlansSeeded();
    return activeOnly ? allPlans.filter((p) => p.isActive) : allPlans;
  }

  public static async getDefaultSignupPlan(): Promise<ISubscriptionPlan> {
    const plans = await this.ensureDefaultPlansSeeded();
    return (
      plans.find((p) => p.isDefault && p.isActive) ||
      plans.find((p) => p.isActive) ||
      DEFAULT_SUBSCRIPTION_PLANS[0]
    );
  }

  public static async resolveForTenant(
    tenant?: Pick<ITenant, 'subscription' | 'entitlements' | 'settings'> | any | null
  ): Promise<ITenantEntitlements> {
    const plans = await this.ensureDefaultPlansSeeded();
    return resolveTenantEntitlements(tenant, null, plans);
  }

  public static async resolveMapForTenants(tenants: any[]): Promise<Map<string, ITenantEntitlements>> {
    const plans = await this.ensureDefaultPlansSeeded();
    const map = new Map<string, ITenantEntitlements>();
    for (const t of tenants) {
      const id = t._id ? t._id.toString() : t.id;
      map.set(id, resolveTenantEntitlements(t, null, plans));
    }
    return map;
  }
}
