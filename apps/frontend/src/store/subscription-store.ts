import { create } from 'zustand';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  ISubscriptionPlan,
  ITenantSubscription,
  ITenantSubscriptionOverrides,
  SubscriptionStatus,
} from '@businessos/shared';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from './auth-store';

const PLANS_STORAGE_KEY = 'businessos-web-plans-v1';
const ASSIGNMENTS_STORAGE_KEY = 'businessos-web-tenant-plans-v1';

function readStoredPlans(): ISubscriptionPlan[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PLANS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ISubscriptionPlan[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredPlans(plans: ISubscriptionPlan[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans));
  } catch {
    // Ignore storage quota errors
  }
}

function readStoredAssignments(): Record<string, ITenantSubscription> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ASSIGNMENTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ITenantSubscription>) : {};
  } catch {
    return {};
  }
}

function writeStoredAssignments(map: Record<string, ITenantSubscription>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ASSIGNMENTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function hasLiveBackendSession(): boolean {
  const token = useAuthStore.getState().tokens?.accessToken;
  return Boolean(
    token &&
      token !== 'demo-mock-access-token' &&
      token !== 'super-admin-env-session' &&
      token !== 'mock'
  );
}

interface SubscriptionState {
  plans: ISubscriptionPlan[];
  tenantAssignments: Record<string, ITenantSubscription>;
  hydrated: boolean;
  isSyncing: boolean;

  hydrate: () => void;
  fetchPlansFromApi: () => Promise<void>;
  createPlan: (plan: Omit<ISubscriptionPlan, 'id'> & { id?: string }) => Promise<ISubscriptionPlan>;
  updatePlan: (planId: string, patch: Partial<ISubscriptionPlan>) => Promise<void>;
  deletePlan: (planId: string) => Promise<void>;
  assignTenantSubscription: (
    tenantId: string,
    payload: {
      planId?: string;
      planCode?: string;
      status?: SubscriptionStatus;
      billingCycle?: 'monthly' | 'annual';
      overrides?: ITenantSubscriptionOverrides;
    }
  ) => Promise<void>;
  resetPlansToDefaults: () => void;
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  plans: DEFAULT_SUBSCRIPTION_PLANS,
  tenantAssignments: {},
  hydrated: false,
  isSyncing: false,

  hydrate: () => {
    const storedPlans = readStoredPlans();
    const storedAssignments = readStoredAssignments();
    const nextPlans = storedPlans || DEFAULT_SUBSCRIPTION_PLANS;
    set({
      plans: nextPlans,
      tenantAssignments: storedAssignments,
      hydrated: true,
    });
    useAuthStore.getState().syncEntitlementsCatalog(nextPlans, storedAssignments);
  },

  fetchPlansFromApi: async () => {
    if (!hasLiveBackendSession()) {
      get().hydrate();
      return;
    }
    set({ isSyncing: true });
    try {
      const res = await apiClient.get('/super-admin/plans');
      if (res.data?.success && Array.isArray(res.data.data)) {
        const remotePlans = res.data.data as ISubscriptionPlan[];
        writeStoredPlans(remotePlans);
        set({ plans: remotePlans, hydrated: true });
        useAuthStore
          .getState()
          .syncEntitlementsCatalog(remotePlans, get().tenantAssignments);
      }
    } catch {
      get().hydrate();
    } finally {
      set({ isSyncing: false });
    }
  },

  createPlan: async (input) => {
    const newPlan: ISubscriptionPlan = {
      ...input,
      id: input.id || `plan-${input.code.toLowerCase()}-${Date.now().toString(36)}`,
      code: input.code.toUpperCase(),
    };

    let saved = newPlan;
    if (hasLiveBackendSession()) {
      try {
        const res = await apiClient.post('/super-admin/plans', input);
        if (res.data?.success && res.data.data) {
          saved = res.data.data as ISubscriptionPlan;
        }
      } catch {
        // Fallback to local update if offline/demo
      }
    }

    const nextPlans = [...get().plans.map((p) => (saved.isDefault ? { ...p, isDefault: false } : p)), saved];
    writeStoredPlans(nextPlans);
    set({ plans: nextPlans });
    useAuthStore.getState().syncEntitlementsCatalog(nextPlans, get().tenantAssignments);
    return saved;
  },

  updatePlan: async (planId, patch) => {
    if (hasLiveBackendSession()) {
      try {
        await apiClient.patch(`/super-admin/plans/${planId}`, patch);
      } catch {
        // Keep local responsive fallback in demo sessions
      }
    }

    const nextPlans = get().plans.map((plan) => {
      if (plan.id !== planId) {
        return patch.isDefault ? { ...plan, isDefault: false } : plan;
      }
      return {
        ...plan,
        ...patch,
        featureFlags: {
          ...plan.featureFlags,
          ...(patch.featureFlags || {}),
        },
        quotas: {
          ...plan.quotas,
          ...(patch.quotas || {}),
        },
        updatedAt: new Date().toISOString(),
      };
    });

    writeStoredPlans(nextPlans);
    set({ plans: nextPlans });
    useAuthStore.getState().syncEntitlementsCatalog(nextPlans, get().tenantAssignments);
  },

  deletePlan: async (planId) => {
    if (hasLiveBackendSession()) {
      try {
        await apiClient.delete(`/super-admin/plans/${planId}`);
      } catch {
        // Ignore in demo
      }
    }

    const nextPlans = get().plans.filter((p) => p.id !== planId);
    writeStoredPlans(nextPlans);
    set({ plans: nextPlans });
    useAuthStore.getState().syncEntitlementsCatalog(nextPlans, get().tenantAssignments);
  },

  assignTenantSubscription: async (tenantId, payload) => {
    const plans = get().plans;
    const targetPlan =
      plans.find((p) => payload.planId && p.id === payload.planId) ||
      plans.find((p) => payload.planCode && p.code.toUpperCase() === payload.planCode.toUpperCase()) ||
      plans[0];

    const existing = get().tenantAssignments[tenantId];
    const nextAssignment: ITenantSubscription = {
      planId: targetPlan.id,
      planCode: targetPlan.code,
      planName: targetPlan.name,
      tier: targetPlan.tier,
      status: payload.status || existing?.status || SubscriptionStatus.ACTIVE,
      billingCycle: payload.billingCycle || existing?.billingCycle || 'monthly',
      currentPeriodStart: existing?.currentPeriodStart || new Date().toISOString(),
      overrides: payload.overrides !== undefined ? payload.overrides : existing?.overrides,
    };

    if (hasLiveBackendSession()) {
      try {
        await apiClient.patch(`/super-admin/tenants/${tenantId}/subscription`, payload);
      } catch (err: any) {
        const details = err?.response?.data?.error?.details;
        const detailText =
          Array.isArray(details) && details.length > 0
            ? details
                .map((d: any) => (d?.field ? `${d.field}: ${d.message}` : d?.message || ''))
                .filter(Boolean)
                .join(' | ')
            : '';
        const baseMsg =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          err?.message ||
          'Failed to assign subscription plan on server.';
        throw new Error(detailText ? `${baseMsg} (${detailText})` : baseMsg);
      }
    }

    const nextMap = {
      ...get().tenantAssignments,
      [tenantId]: nextAssignment,
    };
    writeStoredAssignments(nextMap);
    set({ tenantAssignments: nextMap });
    useAuthStore.getState().syncEntitlementsCatalog(plans, nextMap);
  },

  resetPlansToDefaults: () => {
    writeStoredPlans(DEFAULT_SUBSCRIPTION_PLANS);
    writeStoredAssignments({});
    set({ plans: DEFAULT_SUBSCRIPTION_PLANS, tenantAssignments: {} });
    useAuthStore.getState().syncEntitlementsCatalog(DEFAULT_SUBSCRIPTION_PLANS, {});
  },
}));
