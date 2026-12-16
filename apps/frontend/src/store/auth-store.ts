import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  formatOrganizationAddress,
  IBranch,
  IUser,
  ITenant,
  ITenantMembership,
  IAuthTokens,
  IOrganizationProfile,
  IPublicTenantResolution,
  ISubscriptionPlan,
  ITenantSubscription,
  IWhiteLabelBranding,
  ICustomIndustryBlueprint,
  CreateSuperAdminTenantSchema,
  UserRole,
  IndustryType,
  TenantStatus,
  SubscriptionStatus,
  resolveTenantEntitlements,
} from '@businessos/shared';
import { z } from 'zod';
import { INDUSTRY_REGISTRY, INDUSTRY_ROLES } from '@/config/industry-config';
import { buildDefaultTenantBranding } from '@/lib/white-label';
import { registerLocalAccountCredential } from '@/lib/unified-auth';
import { apiClient } from '@/lib/api-client';
import { rehydrateAllBranchStores, setActiveBranchScope } from '@/lib/branch-storage';

const BRANDING_STORAGE_KEY = 'businessos-web-whitelabel-v1';
const ORG_PROFILE_STORAGE_KEY = 'businessos-web-orgprofile-v1';
const PLANS_STORAGE_KEY = 'businessos-web-plans-v1';
const ASSIGNMENTS_STORAGE_KEY = 'businessos-web-tenant-plans-v1';
const CUSTOM_TENANTS_STORAGE_KEY = 'businessos-web-custom-tenants-v1';

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function readStoredBrandingMap(): Record<string, IWhiteLabelBranding> {
  return readJsonStorage<Record<string, IWhiteLabelBranding>>(BRANDING_STORAGE_KEY, {});
}

function writeStoredBrandingMap(map: Record<string, IWhiteLabelBranding>) {
  writeJsonStorage(BRANDING_STORAGE_KEY, map);
}

interface StoredOrgBundle {
  name?: string;
  website?: string;
  taxIdentifier?: string;
  currency?: string;
  timezone?: string;
  organizationProfile?: IOrganizationProfile;
}

function readStoredOrgMap(): Record<string, StoredOrgBundle> {
  return readJsonStorage<Record<string, StoredOrgBundle>>(ORG_PROFILE_STORAGE_KEY, {});
}

function writeStoredOrgMap(map: Record<string, StoredOrgBundle>) {
  writeJsonStorage(ORG_PROFILE_STORAGE_KEY, map);
}

function isLiveApiToken(token?: string | null): boolean {
  return Boolean(
    token &&
      token !== 'demo-mock-access-token' &&
      token !== 'super-admin-env-session' &&
      token !== 'mock'
  );
}

interface AuthState {
  user: IUser | null;
  tokens: IAuthTokens | null;
  activeTenant: ITenant | null;
  activeMembership: ITenantMembership | null;
  activeBranchId: string | null;
  branchesByTenant: Record<string, IBranch[]>;
  availableTenants: { tenant: ITenant; membership: ITenantMembership }[];
  isAuthenticated: boolean;
  previewRoleId: string | null;
  _hasHydrated: boolean;

  setHasHydrated: (hydrated: boolean) => void;
  updateUserSessionProfile: (patch: Partial<IUser>) => void;
  setSession: (session: {
    user: IUser;
    tokens?: IAuthTokens;
    activeTenant?: ITenant;
    activeMembership?: ITenantMembership;
    availableTenants?: { tenant: ITenant; membership: ITenantMembership }[];
    previewRoleId?: string | null;
  }) => void;
  setActiveTenant: (tenant: ITenant, membership: ITenantMembership) => void;
  switchIndustry: (industry: IndustryType) => void;
  setUserRole: (role: UserRole, title?: string, previewRoleId?: string) => void;
  setActiveBranch: (branchId: string | null) => void;
  loadBranches: () => Promise<IBranch[]>;
  createBranch: (input: {
    name: string;
    code: string;
    isMainBranch?: boolean;
    city?: string;
    state?: string;
    phone?: string;
    email?: string;
    managerFirstName?: string;
    managerLastName?: string;
    managerEmail?: string;
    managerPassword?: string;
  }) => Promise<{ ok: boolean; branch?: IBranch; error?: string }>;
  updateBranch: (
    branchId: string,
    patch: Partial<{ name: string; code: string; isMainBranch: boolean; isActive: boolean; phone: string; email: string; city: string; state: string }>
  ) => Promise<{ ok: boolean; error?: string }>;
  deactivateBranch: (branchId: string) => Promise<{ ok: boolean; error?: string }>;
  hydrateBranding: () => void;
  updateTenantBranding: (patch: Partial<IWhiteLabelBranding>) => Promise<void>;
  updateOrganizationProfile: (
    patch: Partial<IOrganizationProfile>,
    tenantMeta?: {
      name?: string;
      website?: string;
      taxIdentifier?: string;
      currency?: string;
      timezone?: string;
    }
  ) => Promise<void>;
  verifyCustomDomain: (customDomain: string) => Promise<{
    verified: boolean;
    error?: string;
    verifiedVia?: string;
  }>;
  updateTenantWhiteLabelById: (
    tenantId: string,
    payload: {
      branding?: Partial<IWhiteLabelBranding>;
      organizationProfile?: Partial<IOrganizationProfile>;
      name?: string;
      website?: string;
      taxIdentifier?: string;
      currency?: string;
      timezone?: string;
    }
  ) => Promise<void>;
  verifyTenantCustomDomainById: (
    tenantId: string,
    customDomain: string
  ) => Promise<{ verified: boolean; error?: string; verifiedVia?: string }>;
  provisionTenantOrganization: (
    input: z.infer<typeof CreateSuperAdminTenantSchema>,
    blueprint?: ICustomIndustryBlueprint | null
  ) => Promise<{ ok: boolean; error?: string; tenant?: ITenant }>;
  setTenantOwnerPassword: (tenantId: string, ownerEmail: string, password: string) => void;
  resetTenantBranding: () => void;
  switchTenantByDomain: (domainOrSlug: string) => ITenant | null;
  applyResolvedPublicTenant: (resolved: IPublicTenantResolution) => void;
  syncEntitlementsCatalog: (
    plans: ISubscriptionPlan[],
    assignments: Record<string, ITenantSubscription>
  ) => void;
  refreshTenantContextFromApi: () => Promise<void>;
  refreshTokens: (tokens: IAuthTokens) => void;
  logout: () => void;
}

// Generate the 6 demo tenants from the registry with white-label branding seeds
export const ALL_DEMO_TENANTS = Object.values(INDUSTRY_REGISTRY)
  .filter((ind) => ind.id !== IndustryType.CUSTOM)
  .map((ind) => {
    const baseTenant = {
      id: ind.demoTenant.id,
      name: ind.demoTenant.name,
      slug: ind.demoTenant.slug,
      industry: ind.id,
    };
    const orgProfile: IOrganizationProfile = {
      legalName: ind.demoTenant.name,
      officialEmail: `office@${ind.demoTenant.slug.replace(/-/g, '')}.com`,
      supportPhone: ind.id === IndustryType.RESIDENTIAL_COLLEGE ? '+91 80 4120 8899' : '+1 (555) 234-8900',
      address:
        ind.id === IndustryType.RESIDENTIAL_COLLEGE
          ? {
              line1: 'Nalanda Academic & Hostel Campus',
              line2: 'Knowledge Park Phase II',
              city: 'Bengaluru',
              state: 'Karnataka',
              postalCode: '560100',
              country: 'India',
            }
          : {
              line1: '100 Enterprise Boulevard',
              city: 'Austin',
              state: 'TX',
              postalCode: '78701',
              country: 'USA',
            },
      registrationCode: ind.id === IndustryType.RESIDENTIAL_COLLEGE ? '29AABCN1234F1Z5' : 'REG-2026-001',
      affiliationCode: ind.id === IndustryType.RESIDENTIAL_COLLEGE ? 'UGC-RES-2026' : undefined,
      signatoryName: ind.demoTenant.ownerTitle,
      signatoryTitle: 'Authorized Signatory',
    };
    const branding = buildDefaultTenantBranding({
      ...baseTenant,
      organizationProfile: orgProfile,
    });
    orgProfile.customVisibleFields = branding.customVisibleFields || [];
    const defaultEnterprise =
      DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.code === 'ENTERPRISE') ||
      DEFAULT_SUBSCRIPTION_PLANS[DEFAULT_SUBSCRIPTION_PLANS.length - 1];
    const subscription: ITenantSubscription = {
      planId: defaultEnterprise.id,
      planCode: defaultEnterprise.code,
      planName: defaultEnterprise.name,
      tier: defaultEnterprise.tier,
      status: SubscriptionStatus.ACTIVE,
      billingCycle: 'annual',
    };
    return {
      tenant: {
        ...baseTenant,
        ownerId: 'usr-demo-01',
        status: TenantStatus.ACTIVE,
        currency:
          ind.id === IndustryType.RESIDENTIAL_COLLEGE ||
          ind.id === IndustryType.GYM_FITNESS ||
          ind.id === IndustryType.APARTMENT_SOCIETY
            ? 'INR'
            : 'USD',
        timezone:
          ind.id === IndustryType.RESIDENTIAL_COLLEGE ||
          ind.id === IndustryType.GYM_FITNESS ||
          ind.id === IndustryType.APARTMENT_SOCIETY
            ? 'Asia/Kolkata'
            : 'America/New_York',
        customDomain: branding.customDomain,
        branding,
        organizationProfile: orgProfile,
        subscription,
        entitlements: resolveTenantEntitlements({ subscription }, defaultEnterprise, DEFAULT_SUBSCRIPTION_PLANS),
        enabledModules: [
          'dashboard',
          'portal',
          'settings',
          'academic',
          'crm',
          'employees',
          'billing',
          'inventory',
          'projects',
          'workflows',
          'reports',
          'customization',
        ],
        settings: {
          plan: defaultEnterprise.name,
          branch: ind.demoTenant.branchName,
          badge: ind.badge,
        },
        createdAt: '2026-01-15T10:00:00.000Z',
        updatedAt: '2026-11-20T10:00:00.000Z',
      } as ITenant,
      membership: {
        id: `mem-${ind.id}`,
        tenantId: ind.demoTenant.id,
        userId: 'usr-demo-01',
        role: UserRole.TENANT_OWNER,
        branchIds: [],
        title: ind.demoTenant.ownerTitle,
        isActive: true,
        joinedAt: '2026-01-15T10:00:00.000Z',
      } as ITenantMembership,
    };
  });

const DEFAULT_DEMO_USER: IUser = {
  id: 'usr-demo-01',
  email: 'director@beaconacademy.edu',
  firstName: 'Dr. Alistair',
  lastName: 'Vance',
  phone: '+1 (555) 019-2834',
  isPlatformAdmin: true,
  isActive: true,
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-11-20T10:00:00.000Z',
};

const DEFAULT_TENANT_PAIR =
  ALL_DEMO_TENANTS.find((t) => t.tenant.industry === IndustryType.EDUCATION) || ALL_DEMO_TENANTS[0];

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      tokens: null,
      activeTenant: null,
      activeMembership: null,
      activeBranchId: 'HQ-01',
      branchesByTenant: {},
      availableTenants: ALL_DEMO_TENANTS,
      isAuthenticated: false,
      previewRoleId: null,
      _hasHydrated: false,

      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),

      updateUserSessionProfile: (patch) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...patch } : state.user,
        })),

      setSession: (session) => {
        const currentState = get();
        const nextTenant = session.activeTenant || DEFAULT_TENANT_PAIR.tenant;
        const nextMembership = session.activeMembership || DEFAULT_TENANT_PAIR.membership;
        const roles = INDUSTRY_ROLES[nextTenant.industry] || [];
        const resolvedRoleId =
          session.previewRoleId !== undefined
            ? session.previewRoleId
            : roles.find((r) => r.baseRole === nextMembership.role)?.id || roles[0]?.id || null;

        const baseAvailable = session.availableTenants?.length
          ? session.availableTenants
          : currentState.availableTenants.length
            ? currentState.availableTenants
            : ALL_DEMO_TENANTS;

        const exists = baseAvailable.some((p) => p.tenant.id === nextTenant.id);
        const nextAvailable = exists
          ? baseAvailable.map((p) => (p.tenant.id === nextTenant.id ? { tenant: nextTenant, membership: nextMembership } : p))
          : [{ tenant: nextTenant, membership: nextMembership }, ...baseAvailable];

        const assignedBranchIds = (nextMembership.branchIds || []).filter(Boolean);
        const isOwnerRole =
          nextMembership.role === UserRole.TENANT_OWNER ||
          nextMembership.role === UserRole.SUPER_ADMIN;
        const resolvedBranchId =
          !isOwnerRole && assignedBranchIds.length > 0
            ? assignedBranchIds[0]
            : assignedBranchIds.length > 0
            ? assignedBranchIds[0]
            : isOwnerRole
            ? currentState.activeTenant?.id === nextTenant.id && currentState.activeBranchId
              ? currentState.activeBranchId
              : 'HQ-01'
            : 'HQ-01';

        const tenantBranches = currentState.branchesByTenant[nextTenant.id] || [];
        const targetBranch = tenantBranches.find(
          (b) => b.id === resolvedBranchId || b.code === resolvedBranchId
        );
        const isMainBranch =
          resolvedBranchId === 'HQ-01' ||
          resolvedBranchId === 'ALL' ||
          Boolean(targetBranch?.isMainBranch);

        setActiveBranchScope({
          tenantId: nextTenant.id,
          branchId: resolvedBranchId,
          isMainBranch,
        });

        set({
          user: session.user,
          tokens: session.tokens || { accessToken: 'demo-mock-access-token', refreshToken: 'demo-mock-refresh-token', expiresIn: 3600 },
          activeTenant: session.user.isPlatformAdmin ? session.activeTenant || null : nextTenant,
          activeMembership: session.user.isPlatformAdmin ? session.activeMembership : nextMembership,
          activeBranchId: session.user.isPlatformAdmin ? null : resolvedBranchId,
          availableTenants: nextAvailable,
          isAuthenticated: true,
          previewRoleId: session.user.isPlatformAdmin ? null : resolvedRoleId,
        });

        if (!session.user.isPlatformAdmin) {
          rehydrateAllBranchStores();
        }
      },

  setActiveTenant: (tenant, membership) => {
    const assigned = (membership.branchIds || []).filter(Boolean);
    const resolvedBranchId = assigned.length > 0 ? assigned[0] : 'HQ-01';
    const tenantBranches = get().branchesByTenant[tenant.id] || [];
    const targetBranch = tenantBranches.find(
      (b) => b.id === resolvedBranchId || b.code === resolvedBranchId
    );
    setActiveBranchScope({
      tenantId: tenant.id,
      branchId: resolvedBranchId,
      isMainBranch:
        resolvedBranchId === 'HQ-01' ||
        resolvedBranchId === 'ALL' ||
        Boolean(targetBranch?.isMainBranch),
    });
    set({
      activeTenant: tenant,
      activeMembership: membership,
      activeBranchId: resolvedBranchId,
      previewRoleId: null,
    });
    rehydrateAllBranchStores();
  },

  switchIndustry: (industry: IndustryType) => {
    if (!get().user?.isPlatformAdmin) {
      return;
    }
    const found = get().availableTenants.find((t) => t.tenant.industry === industry);
    if (found) {
      set({
        activeTenant: found.tenant,
        activeMembership: found.membership,
        activeBranchId: null,
        previewRoleId: null,
      });
    }
  },

  setUserRole: (role: UserRole, title?: string, previewRoleId?: string) => {
    const currentMembership = get().activeMembership;
    if (currentMembership) {
      set({
        previewRoleId: previewRoleId !== undefined ? previewRoleId : get().previewRoleId,
        activeMembership: {
          ...currentMembership,
          role,
          title: title || currentMembership.title,
        },
      });
    }
  },

  setActiveBranch: (branchId) => {
    const { activeMembership, activeTenant, branchesByTenant } = get();
    const isOwnerRole =
      activeMembership?.role === UserRole.TENANT_OWNER ||
      activeMembership?.role === UserRole.SUPER_ADMIN;
    const assigned = activeMembership?.branchIds || [];
    const resolvedBranchId =
      !isOwnerRole && assigned.length > 0 && (!branchId || !assigned.includes(branchId))
        ? assigned[0]
        : branchId;

    const tenantId = activeTenant?.id || 'default';
    const tenantBranches = branchesByTenant[tenantId] || [];
    const targetBranch = tenantBranches.find(
      (b) => b.id === resolvedBranchId || b.code === resolvedBranchId
    );
    const isMainBranch =
      !resolvedBranchId ||
      resolvedBranchId === 'HQ-01' ||
      resolvedBranchId === 'ALL' ||
      Boolean(targetBranch?.isMainBranch);

    setActiveBranchScope({
      tenantId,
      branchId: resolvedBranchId || 'HQ-01',
      isMainBranch,
    });
    set({ activeBranchId: resolvedBranchId });
    rehydrateAllBranchStores();
  },

  loadBranches: async () => {
    const { activeTenant, tokens, branchesByTenant, activeMembership } = get();
    if (!activeTenant) return [];
    const tenantId = activeTenant.id;

    if (isLiveApiToken(tokens?.accessToken)) {
      try {
        const res = await apiClient.get<{ success: boolean; data: any[] }>('/tenants/branches');
        if (res.data?.success && Array.isArray(res.data.data)) {
          const normalized: IBranch[] = res.data.data.map((b) => ({
            id: b._id?.toString() || b.id,
            tenantId: b.tenantId?.toString() || tenantId,
            name: b.name,
            code: b.code,
            isMainBranch: Boolean(b.isMainBranch),
            address: b.address,
            phone: b.phone,
            email: b.email,
            isActive: b.isActive !== false,
            createdAt: b.createdAt || new Date().toISOString(),
          }));
          set((s) => ({
            branchesByTenant: { ...s.branchesByTenant, [tenantId]: normalized },
            activeBranchId:
              s.activeBranchId && normalized.some((b) => b.id === s.activeBranchId || b.code === s.activeBranchId)
                ? s.activeBranchId
                : normalized[0]?.id || null,
          }));
          return normalized;
        }
      } catch {
        // Fallback to local tenant branch registry
      }
    }

    const existing = branchesByTenant[tenantId];
    if (existing && existing.length > 0) {
      const isOwnerRole =
        activeMembership?.role === UserRole.TENANT_OWNER ||
        activeMembership?.role === UserRole.SUPER_ADMIN;
      const assigned = activeMembership?.branchIds || [];
      return !isOwnerRole && assigned.length > 0
        ? existing.filter((b) => assigned.includes(b.id) || assigned.includes(b.code))
        : existing;
    }

    const defaultMain: IBranch = {
      id: 'HQ-01',
      tenantId,
      name: `${activeTenant.name} (Main HQ)`,
      code: 'HQ-01',
      isMainBranch: true,
      address: {
        line1: activeTenant.organizationProfile?.address?.line1 || '',
        city: activeTenant.organizationProfile?.address?.city || 'Main Campus',
        state: activeTenant.organizationProfile?.address?.state || '',
        country: activeTenant.organizationProfile?.address?.country || 'India',
        postalCode: activeTenant.organizationProfile?.address?.postalCode || '',
      },
      phone: activeTenant.organizationProfile?.supportPhone,
      email: activeTenant.organizationProfile?.officialEmail,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    set((s) => ({
      branchesByTenant: { ...s.branchesByTenant, [tenantId]: [defaultMain] },
      activeBranchId: s.activeBranchId || defaultMain.id,
    }));
    return [defaultMain];
  },

  createBranch: async (input) => {
    const { activeTenant, tokens, branchesByTenant } = get();
    if (!activeTenant) return { ok: false, error: 'No active workspace selected.' };
    const tenantId = activeTenant.id;
    const cleanCode = input.code.trim().toUpperCase();
    const existingList = branchesByTenant[tenantId] || [];
    if (existingList.some((b) => b.code.toUpperCase() === cleanCode)) {
      return { ok: false, error: `Branch code ${cleanCode} already exists.` };
    }

    if (isLiveApiToken(tokens?.accessToken)) {
      try {
        const res = await apiClient.post<{ success: boolean; data: any }>('/tenants/branches', {
          name: input.name.trim(),
          code: cleanCode,
          isMainBranch: Boolean(input.isMainBranch),
          phone: input.phone,
          email: input.email || input.managerEmail || undefined,
          managerFirstName: input.managerFirstName?.trim() || undefined,
          managerLastName: input.managerLastName?.trim() || undefined,
          managerEmail: input.managerEmail?.trim() || undefined,
          managerPassword: input.managerPassword || undefined,
          address: {
            line1: '',
            city: input.city || 'Branch Campus',
            state: input.state || '',
            country: 'India',
            postalCode: '',
          },
        });
        if (res.data?.success && res.data.data) {
          const b = res.data.data;
          const created: IBranch = {
            id: b._id?.toString() || b.id,
            tenantId,
            name: b.name,
            code: b.code,
            isMainBranch: Boolean(b.isMainBranch),
            address: b.address,
            phone: b.phone,
            email: b.email,
            isActive: true,
            createdAt: b.createdAt || new Date().toISOString(),
          };
          set((s) => ({
            branchesByTenant: {
              ...s.branchesByTenant,
              [tenantId]: [
                ...(created.isMainBranch ? (s.branchesByTenant[tenantId] || []).map((x) => ({ ...x, isMainBranch: false })) : s.branchesByTenant[tenantId] || []),
                created,
              ],
            },
          }));
          if (input.managerEmail && input.managerPassword) {
            registerLocalAccountCredential({
              email: input.managerEmail.trim(),
              password: input.managerPassword,
              firstName: input.managerFirstName?.trim() || created.name,
              lastName: input.managerLastName?.trim() || 'Branch Admin',
              tenant: activeTenant,
              membership: {
                id: `mem-branch-${created.id}`,
                tenantId,
                userId: `usr-branch-${created.id}`,
                role: UserRole.TENANT_ADMIN,
                branchIds: [created.id],
                title: `${created.name} Branch Admin`,
                isActive: true,
                joinedAt: new Date().toISOString(),
              },
            });
          }
          return { ok: true, branch: created };
        }
      } catch (err: any) {
        return { ok: false, error: err?.response?.data?.message || 'Failed to create branch on server.' };
      }
    }

    const created: IBranch = {
      id: `BR-${cleanCode}-${Date.now().toString().slice(-4)}`,
      tenantId,
      name: input.name.trim(),
      code: cleanCode,
      isMainBranch: Boolean(input.isMainBranch),
      address: {
        line1: '',
        city: input.city || 'Branch Campus',
        state: input.state || '',
        country: 'India',
        postalCode: '',
      },
      phone: input.phone,
      email: input.email,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    set((s) => ({
      branchesByTenant: {
        ...s.branchesByTenant,
        [tenantId]: [
          ...(created.isMainBranch ? (s.branchesByTenant[tenantId] || []).map((x) => ({ ...x, isMainBranch: false })) : s.branchesByTenant[tenantId] || []),
          created,
        ],
      },
    }));

    if (input.managerEmail && input.managerPassword) {
      const branchMembership: ITenantMembership = {
        id: `mem-branch-${created.id}`,
        tenantId,
        userId: `usr-branch-${created.id}`,
        role: UserRole.TENANT_ADMIN,
        branchIds: [created.id],
        title: `${created.name} Branch Admin`,
        isActive: true,
        joinedAt: new Date().toISOString(),
      };
      registerLocalAccountCredential({
        email: input.managerEmail.trim(),
        password: input.managerPassword,
        firstName: input.managerFirstName?.trim() || created.name,
        lastName: input.managerLastName?.trim() || 'Branch Admin',
        tenant: activeTenant,
        membership: branchMembership,
      });
    }

    return { ok: true, branch: created };
  },

  updateBranch: async (branchId, patch) => {
    const { activeTenant, tokens } = get();
    if (!activeTenant) return { ok: false, error: 'No active workspace.' };
    const tenantId = activeTenant.id;
    if (isLiveApiToken(tokens?.accessToken)) {
      try {
        await apiClient.patch(`/tenants/branches/${branchId}`, {
          ...patch,
          ...(patch.city || patch.state ? { address: { city: patch.city, state: patch.state } } : {}),
        });
      } catch (err: any) {
        return { ok: false, error: err?.response?.data?.message || 'Failed to update branch.' };
      }
    }
    set((s) => ({
      branchesByTenant: {
        ...s.branchesByTenant,
        [tenantId]: (s.branchesByTenant[tenantId] || []).map((b) => {
          if (b.id !== branchId) {
            return patch.isMainBranch ? { ...b, isMainBranch: false } : b;
          }
          return {
            ...b,
            ...(patch.name !== undefined ? { name: patch.name } : {}),
            ...(patch.code !== undefined ? { code: patch.code.toUpperCase() } : {}),
            ...(patch.isMainBranch !== undefined ? { isMainBranch: patch.isMainBranch } : {}),
            ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
            ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
            ...(patch.email !== undefined ? { email: patch.email } : {}),
            address: patch.city || patch.state ? { ...(b.address || { line1: '', city: '', state: '', country: 'India', postalCode: '' }), ...(patch.city ? { city: patch.city } : {}), ...(patch.state ? { state: patch.state } : {}) } : b.address,
          };
        }),
      },
    }));
    return { ok: true };
  },

  deactivateBranch: async (branchId) => {
    const { activeTenant, tokens, branchesByTenant, activeBranchId } = get();
    if (!activeTenant) return { ok: false, error: 'No active workspace.' };
    const tenantId = activeTenant.id;
    const list = branchesByTenant[tenantId] || [];
    const target = list.find((b) => b.id === branchId);
    if (target?.isMainBranch) return { ok: false, error: 'Cannot deactivate Main HQ branch.' };
    if (isLiveApiToken(tokens?.accessToken)) {
      try {
        await apiClient.delete(`/tenants/branches/${branchId}`);
      } catch (err: any) {
        return { ok: false, error: err?.response?.data?.message || 'Failed to deactivate branch.' };
      }
    }
    const remaining = list.filter((b) => b.id !== branchId);
    set((s) => ({
      branchesByTenant: { ...s.branchesByTenant, [tenantId]: remaining },
      activeBranchId: activeBranchId === branchId ? remaining[0]?.id || 'HQ-01' : activeBranchId,
    }));
    setTimeout(() => rehydrateAllBranchStores(), 0);
    return { ok: true };
  },

  hydrateBranding: () => {
    const storedBranding = readStoredBrandingMap();
    const storedOrg = readStoredOrgMap();
    const storedPlans = readJsonStorage<ISubscriptionPlan[]>(PLANS_STORAGE_KEY, DEFAULT_SUBSCRIPTION_PLANS);
    const storedAssignments = readJsonStorage<Record<string, ITenantSubscription>>(
      ASSIGNMENTS_STORAGE_KEY,
      {}
    );
    const storedCustomTenants = readJsonStorage<{ tenant: ITenant; membership: ITenantMembership }[]>(
      CUSTOM_TENANTS_STORAGE_KEY,
      []
    );

    set((state) => {
      const baseList = [...state.availableTenants];
      for (const customPair of storedCustomTenants) {
        if (!baseList.some((p) => p.tenant.id === customPair.tenant.id)) {
          baseList.push(customPair);
        }
      }
      const nextAvailable = baseList.map((pair) => {
        const brandOverride = storedBranding[pair.tenant.id];
        const orgBundle = storedOrg[pair.tenant.id];
        const subOverride = storedAssignments[pair.tenant.id] || pair.tenant.subscription;

        const mergedOrgProfile = orgBundle?.organizationProfile
          ? {
              ...(pair.tenant.organizationProfile || {}),
              ...orgBundle.organizationProfile,
              address: {
                ...(pair.tenant.organizationProfile?.address || {}),
                ...(orgBundle.organizationProfile.address || {}),
              },
            }
          : pair.tenant.organizationProfile;

        const baseBranding = brandOverride || pair.tenant.branding;
        const entitlements = resolveTenantEntitlements(
          { subscription: subOverride, settings: pair.tenant.settings },
          null,
          storedPlans
        );

        const mergedBranding: IWhiteLabelBranding | undefined = baseBranding
          ? {
              ...baseBranding,
              legalName: mergedOrgProfile?.legalName || baseBranding.legalName,
              supportPhone: mergedOrgProfile?.supportPhone ?? baseBranding.supportPhone,
              addressSummary:
                formatOrganizationAddress(mergedOrgProfile?.address) || baseBranding.addressSummary,
              customVisibleFields:
                brandOverride?.customVisibleFields ||
                mergedOrgProfile?.customVisibleFields ||
                baseBranding.customVisibleFields,
              hidePlatformBadge:
                Boolean(baseBranding.hidePlatformBadge) &&
                Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed),
            }
          : undefined;

        return {
          ...pair,
          tenant: {
            ...pair.tenant,
            name: orgBundle?.name || pair.tenant.name,
            website: orgBundle?.website ?? pair.tenant.website,
            taxIdentifier: orgBundle?.taxIdentifier ?? pair.tenant.taxIdentifier,
            currency: orgBundle?.currency || pair.tenant.currency,
            timezone: orgBundle?.timezone || pair.tenant.timezone,
            customDomain: mergedBranding?.customDomain || pair.tenant.customDomain,
            logoUrl: mergedBranding?.logoUrl || pair.tenant.logoUrl,
            branding: mergedBranding,
            organizationProfile: mergedOrgProfile,
            subscription: subOverride,
            entitlements,
          },
        };
      });

      const updatedActive = state.activeTenant
        ? nextAvailable.find((p) => p.tenant.id === state.activeTenant?.id)?.tenant || state.activeTenant
        : null;

      return {
        availableTenants: nextAvailable,
        activeTenant: updatedActive,
      };
    });
  },

  updateTenantBranding: async (patch) => {
    const current = get().activeTenant;
    if (!current) return;
    const base = current.branding || buildDefaultTenantBranding(current);
    const domainChanged =
      patch.customDomain !== undefined &&
      patch.customDomain.trim().toLowerCase() !== (base.customDomain || '').toLowerCase();

    const entitlements =
      current.entitlements || resolveTenantEntitlements(current, null, DEFAULT_SUBSCRIPTION_PLANS);

    const nextBranding: IWhiteLabelBranding = {
      ...base,
      ...patch,
      customDomain:
        patch.customDomain !== undefined ? patch.customDomain.trim().toLowerCase() : base.customDomain,
      domainVerified: domainChanged ? false : (patch.domainVerified ?? base.domainVerified),
      hidePlatformBadge:
        Boolean(patch.hidePlatformBadge ?? base.hidePlatformBadge) &&
        Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed),
      terminology: {
        ...base.terminology,
        ...(patch.terminology || {}),
      },
    };

    const nextOrgProfile: IOrganizationProfile = {
      ...(current.organizationProfile || {}),
      ...(patch.legalName ? { legalName: patch.legalName } : {}),
      ...(patch.supportEmail ? { officialEmail: patch.supportEmail } : {}),
      ...(patch.supportPhone !== undefined ? { supportPhone: patch.supportPhone } : {}),
      ...(patch.customVisibleFields ? { customVisibleFields: patch.customVisibleFields } : {}),
    };

    const nextTenant: ITenant = {
      ...current,
      customDomain: nextBranding.customDomain,
      logoUrl: nextBranding.logoUrl,
      branding: nextBranding,
      organizationProfile: nextOrgProfile,
      updatedAt: new Date().toISOString(),
    };

    const stored = readStoredBrandingMap();
    stored[current.id] = nextBranding;
    writeStoredBrandingMap(stored);

    const orgMap = readStoredOrgMap();
    orgMap[current.id] = {
      ...(orgMap[current.id] || {}),
      organizationProfile: nextOrgProfile,
    };
    writeStoredOrgMap(orgMap);

    set((state) => ({
      activeTenant: nextTenant,
      availableTenants: state.availableTenants.map((pair) =>
        pair.tenant.id === current.id ? { ...pair, tenant: nextTenant } : pair,
      ),
    }));

    if (isLiveApiToken(get().tokens?.accessToken)) {
      try {
        await apiClient.patch('/tenants/branding', nextBranding);
      } catch {
        // Store preserves optimistic local update cleanly in hybrid mode
      }
    }
  },

  updateOrganizationProfile: async (patch, tenantMeta) => {
    const current = get().activeTenant;
    if (!current) return;

    const mergedProfile: IOrganizationProfile = {
      ...(current.organizationProfile || {}),
      ...patch,
      address: {
        ...(current.organizationProfile?.address || {}),
        ...(patch.address || {}),
      },
    };

    const baseBranding = current.branding || buildDefaultTenantBranding(current);
    const nextAddressSummary =
      formatOrganizationAddress(mergedProfile.address) || baseBranding.addressSummary;

    const nextBranding: IWhiteLabelBranding = {
      ...baseBranding,
      legalName: mergedProfile.legalName || tenantMeta?.name || baseBranding.legalName,
      supportEmail: mergedProfile.officialEmail || baseBranding.supportEmail,
      supportPhone: mergedProfile.supportPhone ?? baseBranding.supportPhone,
      addressSummary: nextAddressSummary,
      customVisibleFields:
        mergedProfile.customVisibleFields ?? baseBranding.customVisibleFields,
    };

    const nextTenant: ITenant = {
      ...current,
      name: tenantMeta?.name || current.name,
      website: tenantMeta?.website ?? current.website,
      taxIdentifier: tenantMeta?.taxIdentifier ?? current.taxIdentifier,
      currency: tenantMeta?.currency || current.currency,
      timezone: tenantMeta?.timezone || current.timezone,
      organizationProfile: mergedProfile,
      branding: nextBranding,
      updatedAt: new Date().toISOString(),
    };

    const orgMap = readStoredOrgMap();
    orgMap[current.id] = {
      name: nextTenant.name,
      website: nextTenant.website,
      taxIdentifier: nextTenant.taxIdentifier,
      currency: nextTenant.currency,
      timezone: nextTenant.timezone,
      organizationProfile: mergedProfile,
    };
    writeStoredOrgMap(orgMap);

    const brandMap = readStoredBrandingMap();
    brandMap[current.id] = nextBranding;
    writeStoredBrandingMap(brandMap);

    set((state) => ({
      activeTenant: nextTenant,
      availableTenants: state.availableTenants.map((pair) =>
        pair.tenant.id === current.id ? { ...pair, tenant: nextTenant } : pair,
      ),
    }));

    if (isLiveApiToken(get().tokens?.accessToken)) {
      try {
        await apiClient.patch('/tenants/profile', {
          ...(tenantMeta || {}),
          organizationProfile: mergedProfile,
        });
      } catch {
        // Hybrid fallback
      }
    }
  },

  verifyCustomDomain: async (customDomain) => {
    const clean = customDomain.trim().toLowerCase();
    if (isLiveApiToken(get().tokens?.accessToken)) {
      try {
        const res = await apiClient.post('/tenants/branding/verify-domain', {
          customDomain: clean,
        });
        if (res.data?.success) {
          await get().updateTenantBranding({
            customDomain: clean,
            domainVerified: true,
            sslStatus: 'active',
            verifiedAt: res.data.data?.checkedAt || new Date().toISOString(),
          });
          return {
            verified: true,
            verifiedVia: res.data.data?.verifiedVia,
          };
        }
      } catch (err: any) {
        const message =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'DNS verification failed for domain.';
        return { verified: false, error: message };
      }
    }

    await get().updateTenantBranding({
      customDomain: clean,
      domainVerified: true,
      sslStatus: 'active',
      verifiedAt: new Date().toISOString(),
    });
    return { verified: true, verifiedVia: 'demo-simulation' };
  },

  updateTenantWhiteLabelById: async (tenantId, payload) => {
    const isLive = isLiveApiToken(get().tokens?.accessToken);
    const pair = get().availableTenants.find((p) => p.tenant.id === tenantId);
    const current = pair?.tenant;

    if (isLive) {
      try {
        const res = await apiClient.patch(`/super-admin/tenants/${tenantId}/white-label`, {
          profile: {
            ...(payload.name ? { name: payload.name } : {}),
            ...(payload.website !== undefined ? { website: payload.website } : {}),
            ...(payload.taxIdentifier !== undefined ? { taxIdentifier: payload.taxIdentifier } : {}),
            ...(payload.currency ? { currency: payload.currency } : {}),
            ...(payload.timezone ? { timezone: payload.timezone } : {}),
            ...(payload.organizationProfile ? { organizationProfile: payload.organizationProfile } : {}),
          },
          ...(payload.branding ? { branding: payload.branding } : {}),
        });
        const ctx = res.data?.data;
        if (ctx && current) {
          const syncedTenant: ITenant = {
            ...current,
            name: ctx.name || payload.name || current.name,
            website: payload.website ?? current.website,
            taxIdentifier: payload.taxIdentifier ?? current.taxIdentifier,
            currency: ctx.currency || payload.currency || current.currency,
            timezone: ctx.timezone || payload.timezone || current.timezone,
            customDomain: ctx.customDomain ?? current.customDomain,
            branding: ctx.branding || current.branding,
            organizationProfile: ctx.organizationProfile || current.organizationProfile,
            entitlements: ctx.entitlements || current.entitlements,
            updatedAt: new Date().toISOString(),
          };
          set((state) => ({
            activeTenant: state.activeTenant?.id === tenantId ? syncedTenant : state.activeTenant,
            availableTenants: state.availableTenants.map((p) =>
              p.tenant.id === tenantId ? { ...p, tenant: syncedTenant } : p
            ),
          }));
        }
        return;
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
          'Unable to save white-label settings on server.';
        throw new Error(detailText ? `${baseMsg} (${detailText})` : baseMsg);
      }
    }

    if (!current) {
      return;
    }

    const baseOrg: IOrganizationProfile = {
      ...(current.organizationProfile || {}),
      ...(payload.organizationProfile || {}),
      address: {
        ...(current.organizationProfile?.address || {}),
        ...(payload.organizationProfile?.address || {}),
      },
    };
    const baseBranding = current.branding || buildDefaultTenantBranding(current);
    const patchBrand = payload.branding || {};
    const domainChanged =
      patchBrand.customDomain !== undefined &&
      patchBrand.customDomain.trim().toLowerCase() !== (baseBranding.customDomain || '').toLowerCase();

    const entitlements =
      current.entitlements || resolveTenantEntitlements(current, null, DEFAULT_SUBSCRIPTION_PLANS);

    const nextAddressSummary =
      formatOrganizationAddress(baseOrg.address) || baseBranding.addressSummary;

    const nextBranding: IWhiteLabelBranding = {
      ...baseBranding,
      ...patchBrand,
      customDomain:
        patchBrand.customDomain !== undefined
          ? patchBrand.customDomain.trim().toLowerCase()
          : baseBranding.customDomain,
      domainVerified: domainChanged
        ? false
        : (patchBrand.domainVerified ?? baseBranding.domainVerified),
      legalName: baseOrg.legalName || payload.name || baseBranding.legalName,
      supportEmail: baseOrg.officialEmail || patchBrand.supportEmail || baseBranding.supportEmail,
      supportPhone: baseOrg.supportPhone ?? patchBrand.supportPhone ?? baseBranding.supportPhone,
      addressSummary: nextAddressSummary,
      customVisibleFields:
        patchBrand.customVisibleFields ?? baseOrg.customVisibleFields ?? baseBranding.customVisibleFields,
      hidePlatformBadge:
        Boolean(patchBrand.hidePlatformBadge ?? baseBranding.hidePlatformBadge) &&
        Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed),
      terminology: {
        ...baseBranding.terminology,
        ...(patchBrand.terminology || {}),
      },
    };
    baseOrg.customVisibleFields = nextBranding.customVisibleFields;

    const nextTenant: ITenant = {
      ...current,
      name: payload.name || current.name,
      website: payload.website ?? current.website,
      taxIdentifier: payload.taxIdentifier ?? baseOrg.registrationCode ?? current.taxIdentifier,
      currency: payload.currency || current.currency,
      timezone: payload.timezone || current.timezone,
      customDomain: nextBranding.customDomain,
      logoUrl: nextBranding.logoUrl,
      branding: nextBranding,
      organizationProfile: baseOrg,
      updatedAt: new Date().toISOString(),
    };

    const brandMap = readStoredBrandingMap();
    brandMap[tenantId] = nextBranding;
    writeStoredBrandingMap(brandMap);

    const orgMap = readStoredOrgMap();
    orgMap[tenantId] = {
      name: nextTenant.name,
      website: nextTenant.website,
      taxIdentifier: nextTenant.taxIdentifier,
      currency: nextTenant.currency,
      timezone: nextTenant.timezone,
      organizationProfile: baseOrg,
    };
    writeStoredOrgMap(orgMap);

    set((state) => ({
      activeTenant: state.activeTenant?.id === tenantId ? nextTenant : state.activeTenant,
      availableTenants: state.availableTenants.map((p) =>
        p.tenant.id === tenantId ? { ...p, tenant: nextTenant } : p
      ),
    }));
  },

  verifyTenantCustomDomainById: async (tenantId, customDomain) => {
    const clean = customDomain.trim().toLowerCase();
    if (isLiveApiToken(get().tokens?.accessToken)) {
      try {
        const res = await apiClient.post(`/super-admin/tenants/${tenantId}/verify-domain`, {
          customDomain: clean,
        });
        if (res.data?.success) {
          const checkedAt = res.data.data?.checkedAt || new Date().toISOString();
          set((state) => ({
            availableTenants: state.availableTenants.map((p) =>
              p.tenant.id === tenantId
                ? {
                    ...p,
                    tenant: {
                      ...p.tenant,
                      customDomain: clean,
                      branding: p.tenant.branding
                        ? {
                            ...p.tenant.branding,
                            customDomain: clean,
                            domainVerified: true,
                            sslStatus: 'active',
                            verifiedAt: checkedAt,
                          }
                        : p.tenant.branding,
                    },
                  }
                : p
            ),
          }));
          return { verified: true, verifiedVia: res.data.data?.verifiedVia };
        }
      } catch (err: any) {
        const message =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'DNS verification failed for domain.';
        return { verified: false, error: message };
      }
    }

    await get().updateTenantWhiteLabelById(tenantId, {
      branding: {
        customDomain: clean,
        domainVerified: true,
        sslStatus: 'active',
        verifiedAt: new Date().toISOString(),
      },
    });
    return { verified: true, verifiedVia: 'super-admin-verified' };
  },

  provisionTenantOrganization: async (input, blueprint) => {
    const cleanSlug = input.slug.trim().toLowerCase();
    const cleanDomain = (input.customDomain || '').trim().toLowerCase();
    const isLiveSession = isLiveApiToken(get().tokens?.accessToken);

    if (!isLiveSession) {
      const existing = get().availableTenants;
      if (existing.some((p) => p.tenant.slug.toLowerCase() === cleanSlug)) {
        return { ok: false, error: `Slug '${cleanSlug}' is already registered.` };
      }
      if (
        cleanDomain &&
        existing.some(
          (p) =>
            p.tenant.customDomain?.toLowerCase() === cleanDomain ||
            p.tenant.branding?.customDomain?.toLowerCase() === cleanDomain
        )
      ) {
        return { ok: false, error: `Domain '${cleanDomain}' is already assigned to another company.` };
      }
    }

    const plans = readJsonStorage<ISubscriptionPlan[]>(PLANS_STORAGE_KEY, DEFAULT_SUBSCRIPTION_PLANS);
    const targetPlan =
      plans.find((p) => input.planId && p.id === input.planId) ||
      plans.find((p) => p.code.toUpperCase() === (input.planCode || 'GROWTH').toUpperCase()) ||
      plans[0];

    let tenantId = `tenant-${cleanSlug}-${Date.now().toString(36)}`;
    let ownerId = `usr-owner-${Date.now().toString(36)}`;
    let serverTenant: any = null;

    if (isLiveSession) {
      try {
        const res = await apiClient.post('/super-admin/tenants', input);
        if (res.data?.success && res.data.data) {
          serverTenant = res.data.data;
          tenantId = serverTenant.id || serverTenant._id || tenantId;
          ownerId = serverTenant.owner?.id || serverTenant.ownerId || ownerId;
        } else {
          return {
            ok: false,
            error: res.data?.error?.message || 'Unexpected response while provisioning organization.',
          };
        }
      } catch (err: any) {
        const msg =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          err?.message ||
          'Backend rejected organization provisioning.';
        return { ok: false, error: msg };
      }
    }

    const subscription: ITenantSubscription = {
      planId: targetPlan.id,
      planCode: targetPlan.code,
      planName: targetPlan.name,
      tier: targetPlan.tier,
      status: input.subscriptionStatus || SubscriptionStatus.ACTIVE,
      billingCycle: input.billingCycle || 'monthly',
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
    };

    const entitlements = resolveTenantEntitlements({ subscription }, targetPlan, plans);
    const customFields =
      input.customVisibleFields && input.customVisibleFields.length > 0
        ? input.customVisibleFields
        : blueprint?.defaultCustomBrandFields || [];

    const orgProfile: IOrganizationProfile = {
      legalName: input.legalName || input.name,
      officialEmail: input.officialEmail,
      supportPhone: input.supportPhone,
      address: input.address,
      registrationCode: input.taxIdentifier,
      affiliationCode: input.affiliationCode,
      signatoryName: input.signatoryName,
      signatoryTitle: input.signatoryTitle,
      customVisibleFields: customFields,
    };

    const branding = buildDefaultTenantBranding({
      name: input.appName || input.name,
      slug: cleanSlug,
      industry: input.industry,
      logoUrl: input.logoUrl,
      customDomain: cleanDomain,
      organizationProfile: orgProfile,
    });
    branding.tagline = input.tagline || blueprint?.tagline || branding.tagline;
    branding.primaryColor = input.primaryColor || blueprint?.accentColor || branding.primaryColor;
    branding.secondaryColor = input.secondaryColor || branding.secondaryColor;
    branding.hidePlatformBadge =
      Boolean(input.hidePlatformBadge) && Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed);
    branding.customVisibleFields = customFields;

    const now = new Date().toISOString();
    const newTenant: ITenant = {
      id: tenantId,
      name: serverTenant?.name || input.name,
      slug: serverTenant?.slug || cleanSlug,
      industry: serverTenant?.industry || input.industry,
      industryBlueprintCode:
        serverTenant?.industryBlueprintCode || input.industryBlueprintCode || blueprint?.code,
      ownerId,
      status: serverTenant?.status || TenantStatus.ACTIVE,
      logoUrl: serverTenant?.logoUrl || input.logoUrl,
      customDomain: serverTenant?.customDomain || cleanDomain || branding.customDomain,
      website: serverTenant?.website || input.website,
      taxIdentifier: serverTenant?.taxIdentifier || input.taxIdentifier,
      currency: serverTenant?.currency || input.currency || blueprint?.defaultCurrency || 'USD',
      timezone: serverTenant?.timezone || input.timezone || blueprint?.defaultTimezone || 'UTC',
      enabledModules:
        serverTenant?.enabledModules ||
        (blueprint?.modules?.length ? blueprint.modules.map((m) => m.key) : targetPlan.allowedModules),
      branding: serverTenant?.branding || branding,
      organizationProfile: serverTenant?.organizationProfile || orgProfile,
      subscription: serverTenant?.subscription || subscription,
      entitlements: serverTenant?.entitlements || entitlements,
      securityPolicy: serverTenant?.securityPolicy || input.securityPolicy,
      settings: {
        ...(serverTenant?.settings || {}),
        plan: serverTenant?.subscription?.planName || targetPlan.name,
        branch: input.branchName || 'Main Headquarters',
        branchCode: (input.branchCode || 'HQ').toUpperCase(),
        industryBlueprintName: blueprint?.name,
        ownerName: `${input.ownerFirstName} ${input.ownerLastName}`.trim(),
        ownerEmail: input.ownerEmail,
        ownerInitialPassword: input.ownerPassword,
        isNewlyProvisioned: true,
      },
      createdAt: serverTenant?.createdAt || now,
      updatedAt: serverTenant?.updatedAt || now,
    };

    const newMembership: ITenantMembership = {
      id: `mem-${tenantId}`,
      tenantId,
      userId: ownerId,
      role: UserRole.TENANT_OWNER,
      branchIds: serverTenant?.mainBranch?.id ? [serverTenant.mainBranch.id] : [],
      title: input.signatoryTitle || 'Organization Owner',
      isActive: true,
      joinedAt: now,
    };

    if (!isLiveSession) {
      registerLocalAccountCredential({
        email: input.ownerEmail,
        password: input.ownerPassword,
        firstName: input.ownerFirstName,
        lastName: input.ownerLastName,
        tenant: newTenant,
        membership: newMembership,
      });

      const customStored = readJsonStorage<{ tenant: ITenant; membership: ITenantMembership }[]>(
        CUSTOM_TENANTS_STORAGE_KEY,
        []
      );
      writeJsonStorage(CUSTOM_TENANTS_STORAGE_KEY, [
        { tenant: newTenant, membership: newMembership },
        ...customStored,
      ]);

      const assignMap = readJsonStorage<Record<string, ITenantSubscription>>(ASSIGNMENTS_STORAGE_KEY, {});
      assignMap[tenantId] = subscription;
      writeJsonStorage(ASSIGNMENTS_STORAGE_KEY, assignMap);
    }

    set((state) => ({
      availableTenants: [
        { tenant: newTenant, membership: newMembership },
        ...state.availableTenants.filter((p) => p.tenant.id !== newTenant.id),
      ],
    }));

    return { ok: true, tenant: newTenant };
  },

  setTenantOwnerPassword: (tenantId, ownerEmail, password) => {
    const cleanPassword = password.trim();
    if (!cleanPassword) return;
    let targetPair: { tenant: ITenant; membership: ITenantMembership } | null = null;

    set((state) => ({
      availableTenants: state.availableTenants.map((pair) => {
        if (pair.tenant.id !== tenantId) return pair;
        const updatedTenant: ITenant = {
          ...pair.tenant,
          settings: {
            ...(pair.tenant.settings || {}),
            ownerInitialPassword: cleanPassword,
            ownerEmail: pair.tenant.settings?.ownerEmail || ownerEmail,
          },
          updatedAt: new Date().toISOString(),
        };
        targetPair = { tenant: updatedTenant, membership: pair.membership };
        return targetPair;
      }),
    }));

    const customStored = readJsonStorage<{ tenant: ITenant; membership: ITenantMembership }[]>(
      CUSTOM_TENANTS_STORAGE_KEY,
      []
    );
    const updatedStored = customStored.map((pair) =>
      pair.tenant.id === tenantId
        ? {
            ...pair,
            tenant: {
              ...pair.tenant,
              settings: {
                ...(pair.tenant.settings || {}),
                ownerInitialPassword: cleanPassword,
                ownerEmail: pair.tenant.settings?.ownerEmail || ownerEmail,
              },
              updatedAt: new Date().toISOString(),
            },
          }
        : pair
    );
    writeJsonStorage(CUSTOM_TENANTS_STORAGE_KEY, updatedStored);

    if (targetPair) {
      const pairRef = targetPair as { tenant: ITenant; membership: ITenantMembership };
      const fullName = (pairRef.tenant.settings?.ownerName || 'Workspace Owner').trim();
      const [firstName, ...rest] = fullName.split(/\s+/);
      registerLocalAccountCredential({
        email: ownerEmail,
        password: cleanPassword,
        firstName: firstName || 'Workspace',
        lastName: rest.join(' ') || 'Owner',
        tenant: pairRef.tenant,
        membership: pairRef.membership,
      });
    }
  },

  resetTenantBranding: () => {
    const current = get().activeTenant;
    if (!current) return;
    const fresh = buildDefaultTenantBranding({
      name: current.name,
      slug: current.slug,
      industry: current.industry,
    });
    const stored = readStoredBrandingMap();
    delete stored[current.id];
    writeStoredBrandingMap(stored);

    const nextTenant: ITenant = {
      ...current,
      customDomain: fresh.customDomain,
      logoUrl: undefined,
      branding: fresh,
      updatedAt: new Date().toISOString(),
    };

    set((state) => ({
      activeTenant: nextTenant,
      availableTenants: state.availableTenants.map((pair) =>
        pair.tenant.id === current.id ? { ...pair, tenant: nextTenant } : pair,
      ),
    }));
  },

  switchTenantByDomain: (domainOrSlug) => {
    const clean = domainOrSlug.trim().toLowerCase().split(':')[0];
    if (!clean) return null;
    const subdomainCandidate = clean.includes('.') ? clean.split('.')[0] : '';
    const match = get().availableTenants.find(
      (p) =>
        p.tenant.customDomain?.toLowerCase() === clean ||
        p.tenant.branding?.customDomain?.toLowerCase() === clean ||
        p.tenant.slug.toLowerCase() === clean ||
        (subdomainCandidate && p.tenant.slug.toLowerCase() === subdomainCandidate),
    );
    if (!match) return null;
    set({
      activeTenant: match.tenant,
      activeMembership: match.membership,
      activeBranchId: null,
      previewRoleId: null,
    });
    return match.tenant;
  },

  applyResolvedPublicTenant: (resolved) => {
    if (!resolved?.branding) return;
    set((state) => {
      const idx = state.availableTenants.findIndex(
        (p) =>
          (resolved.tenantId && p.tenant.id === resolved.tenantId) ||
          p.tenant.slug === resolved.tenantSlug,
      );

      if (idx >= 0) {
        const existingPair = state.availableTenants[idx];
        const mergedTenant: ITenant = {
          ...existingPair.tenant,
          name: resolved.tenantName || existingPair.tenant.name,
          customDomain: resolved.branding.customDomain || existingPair.tenant.customDomain,
          website: resolved.website ?? existingPair.tenant.website,
          branding: {
            ...existingPair.tenant.branding,
            ...resolved.branding,
          },
          organizationProfile: {
            ...existingPair.tenant.organizationProfile,
            ...resolved.organizationProfile,
            customVisibleFields:
              resolved.customVisibleFields?.length > 0
                ? resolved.customVisibleFields
                : existingPair.tenant.organizationProfile?.customVisibleFields,
          },
        };
        const updatedList = [...state.availableTenants];
        updatedList[idx] = { ...existingPair, tenant: mergedTenant };
        return {
          availableTenants: updatedList,
          activeTenant: mergedTenant,
          activeMembership: existingPair.membership,
        };
      }

      const syntheticTenant: ITenant = {
        id: resolved.tenantId || `resolved-${resolved.tenantSlug}`,
        name: resolved.tenantName,
        slug: resolved.tenantSlug,
        industry: resolved.industry,
        ownerId: 'usr-resolved',
        status: resolved.status,
        customDomain: resolved.branding.customDomain,
        logoUrl: resolved.branding.logoUrl,
        website: resolved.website,
        currency: resolved.industry === IndustryType.RESIDENTIAL_COLLEGE ? 'INR' : 'USD',
        timezone: resolved.industry === IndustryType.RESIDENTIAL_COLLEGE ? 'Asia/Kolkata' : 'UTC',
        enabledModules: ['dashboard', 'portal', 'settings'],
        branding: resolved.branding,
        organizationProfile: {
          ...resolved.organizationProfile,
          customVisibleFields: resolved.customVisibleFields,
        },
        settings: {},
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        activeTenant: syntheticTenant,
      };
    });
  },

  syncEntitlementsCatalog: (plans, assignments) => {
    set((state) => {
      const nextAvailable = state.availableTenants.map((pair) => {
        const assigned = assignments[pair.tenant.id] || pair.tenant.subscription;
        const entitlements = resolveTenantEntitlements(
          { subscription: assigned, settings: pair.tenant.settings },
          null,
          plans,
        );
        const updatedBranding = pair.tenant.branding
          ? {
              ...pair.tenant.branding,
              hidePlatformBadge:
                Boolean(pair.tenant.branding.hidePlatformBadge) &&
                Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed),
            }
          : undefined;
        return {
          ...pair,
          tenant: {
            ...pair.tenant,
            subscription: assigned || pair.tenant.subscription,
            entitlements,
            branding: updatedBranding,
            settings: {
              ...pair.tenant.settings,
              plan: entitlements.planName,
            },
          },
        };
      });

      const nextActive = state.activeTenant
        ? nextAvailable.find((p) => p.tenant.id === state.activeTenant?.id)?.tenant ||
          state.activeTenant
        : null;

      return {
        availableTenants: nextAvailable,
        activeTenant: nextActive,
      };
    });
  },

  refreshTenantContextFromApi: async () => {
    if (!isLiveApiToken(get().tokens?.accessToken)) return;
    try {
      const res = await apiClient.get('/tenants/context');
      if (res.data?.success && res.data.data) {
        const ctx = res.data.data;
        set((state) => {
          if (!state.activeTenant) return state;
          const nextTenant: ITenant = {
            ...state.activeTenant,
            name: ctx.name || state.activeTenant.name,
            customDomain: ctx.customDomain || state.activeTenant.customDomain,
            currency: ctx.currency || state.activeTenant.currency,
            timezone: ctx.timezone || state.activeTenant.timezone,
            branding: ctx.branding || state.activeTenant.branding,
            organizationProfile: ctx.organizationProfile || state.activeTenant.organizationProfile,
            subscription: ctx.subscription || state.activeTenant.subscription,
            entitlements: ctx.entitlements || state.activeTenant.entitlements,
          };
          return {
            activeTenant: nextTenant,
            availableTenants: state.availableTenants.map((p) =>
              p.tenant.id === nextTenant.id ? { ...p, tenant: nextTenant } : p
            ),
          };
        });
      }
    } catch {
      // Non-fatal fallback
    }
  },

  refreshTokens: (tokens) => set({ tokens }),

      logout: () =>
        set({
          user: null,
          tokens: null,
          activeTenant: null,
          activeMembership: null,
          activeBranchId: null,
          availableTenants: ALL_DEMO_TENANTS,
          isAuthenticated: false,
          previewRoleId: null,
        }),
    }),
    {
      name: 'businessos-auth-session-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        tokens: state.tokens,
        activeTenant: state.activeTenant,
        activeMembership: state.activeMembership,
        activeBranchId: state.activeBranchId,
        branchesByTenant: state.branchesByTenant,
        isAuthenticated: state.isAuthenticated,
        previewRoleId: state.previewRoleId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
        state?.hydrateBranding();
      },
    }
  )
);
