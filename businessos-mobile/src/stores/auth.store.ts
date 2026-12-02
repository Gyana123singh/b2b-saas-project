import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  IBranch,
  IndustryRoleId,
  IndustryType,
  ISubscriptionFeatureFlags,
  ISubscriptionPlan,
  ITenant,
  IUser,
  IWhiteLabelBranding,
  SubscriptionPlanTier,
  TenantStatus,
  UserRole,
} from '@/types/domain';
import { DEMO_ACCOUNTS, DEMO_BRANCHES, DEMO_TENANTS } from '@/mocks/tenants';
import { getRolesForIndustry, ROLE_DEFINITIONS } from '@/config/roles';
import {
  buildDefaultMobileBranding,
  MOBILE_DEFAULT_PLANS,
  resolveMobileEntitlements,
} from '@/utils/branding';
import { hashMobileCredentialPassword } from '@/utils/credentials';
import { usePlatformStore } from '@/stores/platform.store';

const DEMO_SESSION_KEY = 'businessos_demo_session_marker';

async function persistSessionMarker(value: string | null) {
  if (Platform.OS === 'web') return;
  try {
    if (value) {
      await SecureStore.setItemAsync(DEMO_SESSION_KEY, value);
    } else {
      await SecureStore.deleteItemAsync(DEMO_SESSION_KEY);
    }
  } catch {
    // SecureStore unavailable on simulator fallback; ignore silently
  }
}

interface AuthState {
  isHydrated: boolean;
  isAuthenticated: boolean;
  user: IUser | null;
  tenants: ITenant[];
  branches: IBranch[];
  activeTenantId: string;
  activeIndustry: IndustryType;
  activeRoleId: IndustryRoleId;
  activeBranchId: string;
  plans: ISubscriptionPlan[];

  setHydrated: (val: boolean) => void;
  loginWithCredentials: (email: string, password: string) => { ok: boolean; error?: string; roleId?: IndustryRoleId };
  loginDemoAccount: (roleId: IndustryRoleId) => void;
  registerBusiness: (input: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    businessName: string;
    industry: IndustryType;
  }) => void;
  switchIndustry: (industry: IndustryType) => void;
  switchTenant: (tenantId: string) => void;
  switchBranch: (branchId: string) => void;
  switchRole: (roleId: IndustryRoleId) => void;
  addBranch: (input: { name: string; code: string; city: string; address: string; phone: string }) => void;
  updateTenantProfile: (patch: Partial<ITenant>) => void;
  updateTenantBranding: (patch: Partial<IWhiteLabelBranding>) => void;
  verifyCustomDomain: (customDomain: string) => void;
  resetTenantBranding: () => void;
  switchTenantByDomain: (domainOrSlug: string) => boolean;
  toggleTenantStatus: (tenantId: string, reason?: string) => void;
  migrateTenantIndustry: (tenantId: string, targetIndustry: IndustryType) => void;
  assignTenantPlan: (tenantId: string, tier: SubscriptionPlanTier) => void;
  togglePlanFeatureFlag: (planCode: string, key: keyof ISubscriptionFeatureFlags) => void;
  resetDemoWorkspace: () => void;
  logout: () => void;
}

const DEFAULT_DEMO = DEMO_ACCOUNTS.find((a) => a.roleId === 'EDU_OWNER') ?? DEMO_ACCOUNTS[0];

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isHydrated: false,
      isAuthenticated: false,
      user: DEFAULT_DEMO.user,
      tenants: DEMO_TENANTS,
      branches: DEMO_BRANCHES,
      activeTenantId: DEFAULT_DEMO.tenantId,
      activeIndustry: DEFAULT_DEMO.industry,
      activeRoleId: DEFAULT_DEMO.roleId,
      activeBranchId: DEFAULT_DEMO.branchId,
      plans: MOBILE_DEFAULT_PLANS,

      setHydrated: (isHydrated) => set({ isHydrated }),

      loginWithCredentials: (email, password) => {
        const normalized = email.trim().toLowerCase();
        const provisioned = usePlatformStore
          .getState()
          .employees.find((e) => e.email.toLowerCase() === normalized && e.passwordDigest);
        if (provisioned) {
          if (provisioned.status === 'LOCKED' || provisioned.status === 'SUSPENDED') {
            return { ok: false, error: `Account ${normalized} is ${provisioned.status}. Contact Admin or Owner.` };
          }
          if (hashMobileCredentialPassword(normalized, password) !== provisioned.passwordDigest) {
            return { ok: false, error: 'Incorrect password for provisioned staff/faculty account.' };
          }
          const roleId = ((provisioned.previewRoleId as IndustryRoleId) || 'RC_TEACHER');
          const roleDef = ROLE_DEFINITIONS[roleId];
          const industry =
            roleDef && roleDef.industry !== 'PLATFORM'
              ? roleDef.industry
              : IndustryType.RESIDENTIAL_COLLEGE;
          const tenant =
            get().tenants.find((t) => t.industry === industry) ?? get().tenants[0];
          void persistSessionMarker(`staff-${provisioned.id}`);
          set({
            isAuthenticated: true,
            user: {
              id: provisioned.id,
              email: provisioned.email,
              firstName: provisioned.firstName,
              lastName: provisioned.lastName,
              phone: provisioned.phone,
              isPlatformAdmin: false,
              avatarInitials: `${provisioned.firstName[0] ?? 'S'}${provisioned.lastName[0] ?? ''}`,
              isActive: true,
            },
            activeTenantId: tenant?.id ?? 'tenant-rc',
            activeIndustry: industry,
            activeRoleId: roleId,
            activeBranchId: industry === IndustryType.RESIDENTIAL_COLLEGE ? 'br-rc-1' : 'br-edu-1',
          });
          return { ok: true, roleId };
        }
        const matched = DEMO_ACCOUNTS.find((acc) => acc.email.toLowerCase() === normalized);
        if (matched && password.length >= 6) {
          void persistSessionMarker(`demo-${matched.roleId}`);
          set({
            isAuthenticated: true,
            user: matched.user,
            activeTenantId: matched.tenantId,
            activeIndustry: matched.industry,
            activeRoleId: matched.roleId,
            activeBranchId: matched.branchId,
          });
          return { ok: true, roleId: matched.roleId };
        }
        if (normalized.includes('@') && password.length >= 6) {
          const isSa = normalized.includes('superadmin');
          const roleId: IndustryRoleId = isSa ? 'SUPER_ADMIN' : 'EDU_OWNER';
          void persistSessionMarker(`demo-${roleId}`);
          set({
            isAuthenticated: true,
            user: {
              id: `usr-${Date.now()}`,
              email: normalized,
              firstName: isSa ? 'Alex' : 'Demo',
              lastName: isSa ? 'Mercer' : 'Operator',
              isPlatformAdmin: isSa,
              avatarInitials: isSa ? 'AM' : 'DO',
              isActive: true,
            },
            activeTenantId: 'tenant-edu',
            activeIndustry: IndustryType.EDUCATION,
            activeRoleId: roleId,
            activeBranchId: 'br-edu-1',
          });
          return { ok: true, roleId };
        }
        return { ok: false, error: 'Invalid demo credentials (min 6 characters).' };
      },

      loginDemoAccount: (roleId) => {
        const found = DEMO_ACCOUNTS.find((a) => a.roleId === roleId);
        if (!found) return;
        void persistSessionMarker(`demo-${roleId}`);
        set({
          isAuthenticated: true,
          user: found.user,
          activeTenantId: found.tenantId,
          activeIndustry: found.industry,
          activeRoleId: found.roleId,
          activeBranchId: found.branchId,
        });
      },

      registerBusiness: (input) => {
        const tenantId = `tenant-${Date.now()}`;
        const branchId = `br-${Date.now()}`;
        const ownerRole = getRolesForIndustry(input.industry).find((r) => r.baseRole === UserRole.TENANT_OWNER) ?? ROLE_DEFINITIONS.EDU_OWNER;
        const newTenant: ITenant = {
          id: tenantId,
          name: input.businessName,
          slug: input.businessName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          industry: input.industry,
          status: TenantStatus.ACTIVE,
          plan: SubscriptionPlanTier.STARTER,
          mrr: 49,
          usersCount: 1,
          storageGb: 0.4,
          currency: 'USD',
          timezone: 'America/New_York',
          enabledModules: ['crm', 'employees', 'billing'],
          createdAt: new Date().toISOString().split('T')[0],
        };
        const newBranch: IBranch = {
          id: branchId,
          tenantId,
          name: 'Headquarters',
          code: 'HQ-01',
          city: 'New York',
          address: 'Main Business District',
          phone: input.phone,
          isMainBranch: true,
          isActive: true,
        };
        const newUser: IUser = {
          id: `usr-${Date.now()}`,
          email: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          isPlatformAdmin: false,
          avatarInitials: `${input.firstName[0]}${input.lastName[0]}`.toUpperCase(),
          isActive: true,
        };
        void persistSessionMarker(`demo-${ownerRole.id}`);
        set((s) => ({
          isAuthenticated: true,
          user: newUser,
          tenants: [newTenant, ...s.tenants],
          branches: [newBranch, ...s.branches],
          activeTenantId: tenantId,
          activeIndustry: input.industry,
          activeRoleId: ownerRole.id,
          activeBranchId: branchId,
        }));
      },

      switchIndustry: (industry) => {
        const { tenants, branches } = get();
        const tenant = tenants.find((t) => t.industry === industry && t.status === TenantStatus.ACTIVE) ?? tenants[0];
        const branch = branches.find((b) => b.tenantId === tenant.id);
        const defaultRole = getRolesForIndustry(industry)[0] ?? ROLE_DEFINITIONS.EDU_OWNER;
        set({
          activeIndustry: industry,
          activeTenantId: tenant.id,
          activeBranchId: branch?.id ?? '',
          activeRoleId: defaultRole.id,
        });
      },

      switchTenant: (tenantId) => {
        const { tenants, branches } = get();
        const tenant = tenants.find((t) => t.id === tenantId);
        if (!tenant) return;
        const branch = branches.find((b) => b.tenantId === tenant.id);
        const defaultRole = getRolesForIndustry(tenant.industry)[0] ?? ROLE_DEFINITIONS.EDU_OWNER;
        set({
          activeTenantId: tenant.id,
          activeIndustry: tenant.industry,
          activeBranchId: branch?.id ?? '',
          activeRoleId: defaultRole.id,
        });
      },

      switchBranch: (branchId) => set({ activeBranchId: branchId }),

      switchRole: (roleId) => {
        const def = ROLE_DEFINITIONS[roleId];
        if (!def) return;
        if (def.industry === 'PLATFORM') {
          set({ activeRoleId: 'SUPER_ADMIN' });
          return;
        }
        const tenant = get().tenants.find((t) => t.industry === def.industry && t.status === TenantStatus.ACTIVE);
        const branch = tenant ? get().branches.find((b) => b.tenantId === tenant.id) : undefined;
        set((s) => ({
          activeRoleId: roleId,
          activeIndustry: def.industry as IndustryType,
          activeTenantId: tenant?.id ?? s.activeTenantId,
          activeBranchId: branch?.id ?? s.activeBranchId,
        }));
      },

      addBranch: (input) => {
        const { activeTenantId } = get();
        const newBranch: IBranch = {
          id: `br-${Date.now()}`,
          tenantId: activeTenantId,
          name: input.name,
          code: input.code.toUpperCase(),
          city: input.city,
          address: input.address,
          phone: input.phone,
          isMainBranch: false,
          isActive: true,
        };
        set((s) => ({ branches: [...s.branches, newBranch], activeBranchId: newBranch.id }));
      },

      updateTenantProfile: (patch) => {
        set((s) => ({
          tenants: s.tenants.map((t) => (t.id === s.activeTenantId ? { ...t, ...patch } : t)),
        }));
      },

      updateTenantBranding: (patch) => {
        set((s) => ({
          tenants: s.tenants.map((t) => {
            if (t.id !== s.activeTenantId) return t;
            const base = t.branding ?? buildDefaultMobileBranding(t);
            const nextDomain =
              patch.customDomain !== undefined
                ? patch.customDomain.trim().toLowerCase()
                : base.customDomain;
            const domainChanged = nextDomain !== (base.customDomain || '').toLowerCase();
            const nextBranding: IWhiteLabelBranding = {
              ...base,
              ...patch,
              customDomain: nextDomain,
              domainVerified: domainChanged ? false : (patch.domainVerified ?? base.domainVerified),
              terminology: {
                ...base.terminology,
                ...(patch.terminology ?? {}),
              },
            };
            return {
              ...t,
              customDomain: nextBranding.customDomain,
              logoUri: nextBranding.logoUri,
              branding: nextBranding,
            };
          }),
        }));
      },

      verifyCustomDomain: (customDomain) => {
        const clean = customDomain.trim().toLowerCase();
        get().updateTenantBranding({ customDomain: clean, domainVerified: true });
      },

      resetTenantBranding: () => {
        set((s) => ({
          tenants: s.tenants.map((t) => {
            if (t.id !== s.activeTenantId) return t;
            const fresh = buildDefaultMobileBranding({
              name: t.name,
              slug: t.slug,
              industry: t.industry,
            });
            return {
              ...t,
              customDomain: fresh.customDomain,
              logoUri: undefined,
              branding: fresh,
            };
          }),
        }));
      },

      switchTenantByDomain: (domainOrSlug) => {
        const clean = domainOrSlug.trim().toLowerCase();
        const found = get().tenants.find(
          (t) =>
            t.customDomain?.toLowerCase() === clean ||
            t.branding?.customDomain?.toLowerCase() === clean ||
            t.slug.toLowerCase() === clean,
        );
        if (!found) return false;
        get().switchTenant(found.id);
        return true;
      },

      toggleTenantStatus: (tenantId, reason) => {
        set((s) => ({
          tenants: s.tenants.map((t) => {
            if (t.id !== tenantId) return t;
            const nextStatus = t.status === TenantStatus.ACTIVE ? TenantStatus.SUSPENDED : TenantStatus.ACTIVE;
            return {
              ...t,
              status: nextStatus,
              statusReason: nextStatus === TenantStatus.SUSPENDED ? reason || 'Suspended by Platform Super Admin' : undefined,
            };
          }),
        }));
      },

      migrateTenantIndustry: (tenantId, targetIndustry) => {
        set((s) => ({
          tenants: s.tenants.map((t) => (t.id === tenantId ? { ...t, industry: targetIndustry } : t)),
          activeIndustry: s.activeTenantId === tenantId ? targetIndustry : s.activeIndustry,
        }));
      },

      assignTenantPlan: (tenantId, tier) => {
        set((s) => {
          const planCatalog = s.plans || MOBILE_DEFAULT_PLANS;
          const nextPlan = planCatalog.find((p) => p.tier === tier) ?? planCatalog[0];
          return {
            tenants: s.tenants.map((t) => {
              if (t.id !== tenantId) return t;
              const nextEntitlements = resolveMobileEntitlements({ ...t, plan: tier }, planCatalog);
              const nextBranding = t.branding
                ? {
                    ...t.branding,
                    hidePlatformBadge:
                      Boolean(t.branding.hidePlatformBadge) &&
                      Boolean(nextEntitlements.featureFlags.hidePlatformBadgeAllowed),
                  }
                : undefined;
              return {
                ...t,
                plan: tier,
                mrr: nextPlan.monthlyUsd,
                entitlements: nextEntitlements,
                branding: nextBranding,
              };
            }),
          };
        });
      },

      togglePlanFeatureFlag: (planCode, key) => {
        set((s) => {
          const nextPlans = (s.plans || MOBILE_DEFAULT_PLANS).map((p) => {
            if (p.code !== planCode) return p;
            return {
              ...p,
              featureFlags: {
                ...p.featureFlags,
                [key]: !p.featureFlags[key],
              },
            };
          });
          return {
            plans: nextPlans,
            tenants: s.tenants.map((t) => ({
              ...t,
              entitlements: resolveMobileEntitlements(t, nextPlans),
            })),
          };
        });
      },

      resetDemoWorkspace: () => {
        set({
          tenants: DEMO_TENANTS,
          branches: DEMO_BRANCHES,
          activeTenantId: DEFAULT_DEMO.tenantId,
          activeIndustry: DEFAULT_DEMO.industry,
          activeRoleId: DEFAULT_DEMO.roleId,
          activeBranchId: DEFAULT_DEMO.branchId,
        });
      },

      logout: () => {
        void persistSessionMarker(null);
        set({ isAuthenticated: false });
      },
    }),
    {
      name: 'businessos-auth-session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        tenants: state.tenants,
        branches: state.branches,
        activeTenantId: state.activeTenantId,
        activeIndustry: state.activeIndustry,
        activeRoleId: state.activeRoleId,
        activeBranchId: state.activeBranchId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);
