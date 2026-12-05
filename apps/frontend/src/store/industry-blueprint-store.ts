import { create } from 'zustand';
import {
  CustomFieldType,
  ICustomIndustryBlueprint,
  IIndustryBlueprintModuleItem,
  IndustryType,
  SubscriptionPlanTier,
  UserRole,
} from '@businessos/shared';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from './auth-store';

const STORAGE_KEY = 'businessos-custom-industries-v1';

export const PLATFORM_MODULE_BUILDING_BLOCKS: IIndustryBlueprintModuleItem[] = [
  { key: 'dashboard', label: 'Executive Dashboard', group: 'OVERVIEW', href: '/dashboard', tier: SubscriptionPlanTier.STARTER },
  { key: 'portal', label: 'External Client / Member Portal', group: 'PORTALS', href: '/portal', tier: SubscriptionPlanTier.STARTER },
  { key: 'leads', label: 'CRM & Lead Pipeline', group: 'GROWTH & CRM', href: '/leads', tier: SubscriptionPlanTier.STARTER },
  { key: 'contacts', label: 'Contacts & Accounts', group: 'GROWTH & CRM', href: '/contacts', tier: SubscriptionPlanTier.STARTER },
  { key: 'deals', label: 'Deals & Revenue Pipeline', group: 'GROWTH & CRM', href: '/deals', tier: SubscriptionPlanTier.GROWTH },
  { key: 'clients', label: 'Clients Directory', group: 'OPERATIONS', href: '/clients', tier: SubscriptionPlanTier.STARTER },
  { key: 'projects', label: 'Projects & Operations', group: 'OPERATIONS', href: '/projects', tier: SubscriptionPlanTier.STARTER },
  { key: 'tasks', label: 'Task Execution Board', group: 'OPERATIONS', href: '/tasks', tier: SubscriptionPlanTier.STARTER },
  { key: 'bookings', label: 'Appointments & Bookings', group: 'OPERATIONS', href: '/bookings', tier: SubscriptionPlanTier.GROWTH },
  { key: 'inventory', label: 'Inventory & Warehouse', group: 'SUPPLY CHAIN', href: '/inventory', tier: SubscriptionPlanTier.GROWTH },
  { key: 'purchase-orders', label: 'Purchase Orders & Vendors', group: 'SUPPLY CHAIN', href: '/purchase-orders', tier: SubscriptionPlanTier.GROWTH },
  { key: 'billing', label: 'Billing & Invoicing', group: 'FINANCE & ADMIN', href: '/billing', tier: SubscriptionPlanTier.STARTER },
  { key: 'finance/accounts', label: 'General Finance & Accounts', group: 'FINANCE & ADMIN', href: '/finance/accounts', tier: SubscriptionPlanTier.GROWTH },
  { key: 'employees', label: 'Staff Directory & Credentials', group: 'TEAM & HR', href: '/employees', tier: SubscriptionPlanTier.STARTER },
  { key: 'attendance', label: 'Attendance & Shifts', group: 'TEAM & HR', href: '/attendance', tier: SubscriptionPlanTier.STARTER },
  { key: 'documents', label: 'Compliance & Documents Vault', group: 'ADMIN & TOOLS', href: '/documents', tier: SubscriptionPlanTier.GROWTH },
  { key: 'workflows', label: 'Automation Workflows', group: 'ADMIN & TOOLS', href: '/workflows', tier: SubscriptionPlanTier.ENTERPRISE },
  { key: 'customization', label: 'Custom Field Builder', group: 'ADMIN & TOOLS', href: '/customization', tier: SubscriptionPlanTier.GROWTH },
  { key: 'reports', label: 'Reports & Analytics', group: 'ANALYTICS', href: '/reports', tier: SubscriptionPlanTier.GROWTH },
  { key: 'settings', label: 'White-Label & Workspace Settings', group: 'ADMIN & TOOLS', href: '/settings', tier: SubscriptionPlanTier.STARTER },
];

export const DEFAULT_ROLE_TEMPLATES = [
  { role: UserRole.TENANT_OWNER, label: 'Organization Owner', canView: true, canCreate: true, canEdit: true, canDelete: true, canApprove: true, canExport: true },
  { role: UserRole.TENANT_ADMIN, label: 'Managing Admin', canView: true, canCreate: true, canEdit: true, canDelete: false, canApprove: true, canExport: true },
  { role: UserRole.MANAGER, label: 'Operations Manager', canView: true, canCreate: true, canEdit: true, canDelete: false, canApprove: true, canExport: false },
  { role: UserRole.EMPLOYEE, label: 'Field / Backoffice Staff', canView: true, canCreate: true, canEdit: false, canDelete: false, canApprove: false, canExport: false },
  { role: UserRole.CUSTOMER, label: 'External Client Portal', canView: true, canCreate: false, canEdit: false, canDelete: false, canApprove: false, canExport: false },
];

const SEEDED_BLUEPRINTS: ICustomIndustryBlueprint[] = [
  {
    id: 'ind-bp-logistics',
    code: 'LOGISTICS_FLEET',
    name: 'Logistics & Fleet Transport',
    badge: 'Fleet OS',
    tagline: 'Dispatch, Vehicle Tracking, Consignments & Freight Billing',
    description: 'Manage commercial fleets, driver rosters, warehouse manifests, e-way bills, and freight customer portals.',
    accentColor: '#0284C7',
    iconName: 'Truck',
    baseIndustry: IndustryType.SERVICE_AGENCY,
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
    complianceStandards: ['GST E-Way Bill', 'RTO Permit', 'DPDP'],
    terminology: {
      customerLabel: 'Consignor',
      staffLabel: 'Driver & Dispatcher',
      workspaceLabel: 'Hub',
      unitLabel: 'Shipment',
      recordLabel: 'Waybill',
    },
    modules: PLATFORM_MODULE_BUILDING_BLOCKS.filter((m) =>
      ['dashboard', 'portal', 'clients', 'orders', 'inventory', 'billing', 'employees', 'reports', 'settings'].includes(m.key)
    ),
    defaultCustomBrandFields: [
      {
        id: 'cf-bp-dot',
        key: 'permit_code',
        label: 'National Transport Permit',
        value: 'NTP-IN-2026-881',
        fieldType: 'badge',
        visibilityScopes: ['login', 'portal', 'receipt', 'gate_pass', 'mobile'],
        sortOrder: 1,
        isActive: true,
      },
    ],
    entitySchemaFields: [
      { entityName: 'customer', name: 'GST Consignor No.', fieldKey: 'consignor_gst', fieldType: CustomFieldType.TEXT, required: true },
      { entityName: 'project', name: 'Vehicle Reg Number', fieldKey: 'vehicle_reg_no', fieldType: CustomFieldType.TEXT, required: true },
    ],
    defaultRoles: DEFAULT_ROLE_TEMPLATES,
    defaultKpis: [
      { label: 'Active Shipments', metricHint: 'Live en-route consignments' },
      { label: 'On-Time Delivery %', metricHint: 'SLA compliance rate' },
      { label: 'Freight Billed MTD', metricHint: 'Total freight receivables' },
      { label: 'Fleet Utilization', metricHint: 'Dispatched vs standby trucks' },
    ],
    defaultPlanCode: 'GROWTH',
    version: 'v1.0.0',
    isActive: true,
    createdAt: '2026-10-01T10:00:00.000Z',
  },
];

function readStoredBlueprints(): ICustomIndustryBlueprint[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ICustomIndustryBlueprint[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredBlueprints(items: ICustomIndustryBlueprint[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function isLiveApi(): boolean {
  const token = useAuthStore.getState().tokens?.accessToken;
  return Boolean(
    token &&
      token !== 'demo-mock-access-token' &&
      token !== 'super-admin-env-session' &&
      token !== 'mock'
  );
}

interface IndustryBlueprintState {
  customIndustries: ICustomIndustryBlueprint[];
  hydrated: boolean;

  hydrate: () => void;
  fetchFromApi: () => Promise<void>;
  createIndustryBlueprint: (
    input: Omit<ICustomIndustryBlueprint, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<{ ok: boolean; error?: string; blueprint?: ICustomIndustryBlueprint }>;
  updateIndustryBlueprint: (id: string, patch: Partial<ICustomIndustryBlueprint>) => Promise<void>;
  deleteIndustryBlueprint: (id: string) => Promise<void>;
}

export const useIndustryBlueprintStore = create<IndustryBlueprintState>((set, get) => ({
  customIndustries: SEEDED_BLUEPRINTS,
  hydrated: false,

  hydrate: () => {
    const stored = readStoredBlueprints();
    set({
      customIndustries: stored && stored.length > 0 ? stored : SEEDED_BLUEPRINTS,
      hydrated: true,
    });
  },

  fetchFromApi: async () => {
    if (!isLiveApi()) {
      get().hydrate();
      return;
    }
    try {
      const res = await apiClient.get('/super-admin/industries');
      if (res.data?.success && Array.isArray(res.data.data)) {
        const items = res.data.data as ICustomIndustryBlueprint[];
        const merged = items.length > 0 ? items : get().customIndustries;
        writeStoredBlueprints(merged);
        set({ customIndustries: merged, hydrated: true });
      }
    } catch {
      get().hydrate();
    }
  },

  createIndustryBlueprint: async (input) => {
    const cleanCode = input.code.trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
    const exists = get().customIndustries.some((b) => b.code.toUpperCase() === cleanCode);
    if (exists) {
      return { ok: false, error: `Industry blueprint code '${cleanCode}' already exists.` };
    }

    let created: ICustomIndustryBlueprint = {
      ...input,
      id: `ind-bp-${cleanCode.toLowerCase()}-${Date.now().toString(36)}`,
      code: cleanCode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isLiveApi()) {
      try {
        const res = await apiClient.post('/super-admin/industries', {
          ...input,
          code: cleanCode,
        });
        if (res.data?.success && res.data.data) {
          created = res.data.data as ICustomIndustryBlueprint;
        }
      } catch (err: any) {
        const msg =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Backend rejected industry blueprint creation.';
        return { ok: false, error: msg };
      }
    }

    const nextList = [created, ...get().customIndustries];
    writeStoredBlueprints(nextList);
    set({ customIndustries: nextList });
    return { ok: true, blueprint: created };
  },

  updateIndustryBlueprint: async (id, patch) => {
    if (isLiveApi()) {
      try {
        await apiClient.patch(`/super-admin/industries/${id}`, patch);
      } catch {
        // Optimistic local fallback
      }
    }
    const nextList = get().customIndustries.map((bp) =>
      bp.id === id ? { ...bp, ...patch, updatedAt: new Date().toISOString() } : bp
    );
    writeStoredBlueprints(nextList);
    set({ customIndustries: nextList });
  },

  deleteIndustryBlueprint: async (id) => {
    if (isLiveApi()) {
      try {
        await apiClient.delete(`/super-admin/industries/${id}`);
      } catch {
        // Optimistic local fallback
      }
    }
    const nextList = get().customIndustries.filter((bp) => bp.id !== id);
    writeStoredBlueprints(nextList);
    set({ customIndustries: nextList });
  },
}));
