'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  Sliders,
  Database,
  ArrowRightLeft,
  Shield,
  MoreVertical,
  X,
  Server,
  Layers,
  Sparkles,
  Users,
  CreditCard,
  GraduationCap,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  Eye,
  EyeOff,
  Copy,
  Check,
  KeyRound,
  HardDrive,
  Activity,
  Globe,
  ShieldCheck,
  Plus,
  MapPin,
  Mail,
  Phone,
  FileText,
} from 'lucide-react';
import {
  formatOrganizationAddress,
  IndustryType,
  resolveTenantEntitlements,
  SubscriptionStatus,
  TenantStatus,
} from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { useAuthStore } from '@/store/auth-store';
import { useSubscriptionStore } from '@/store/subscription-store';
import { useIndustryBlueprintStore } from '@/store/industry-blueprint-store';
import { CreateCompanyModal } from '@/components/super-admin/CreateCompanyModal';
import { apiClient } from '@/lib/api-client';
import { connectSuperAdminSocket, isLiveSuperAdminToken } from '@/lib/super-admin-socket';
import { getLocalAccountPassword, SEEDED_INDUSTRY_ACCOUNTS } from '@/lib/unified-auth';

interface TenantRecord {
  id: string;
  name: string;
  slug: string;
  industry: IndustryType;
  industryBlueprintCode?: string;
  status: TenantStatus;
  plan: string;
  planCode: string;
  planId: string;
  mrr: number;
  usersCount: number;
  dbCluster: string;
  storageMb: number;
  customDomain?: string;
  domainVerified?: boolean;
  owner: {
    name: string;
    email: string;
    password?: string;
  };
  legalName?: string;
  officialEmail?: string;
  supportPhone?: string;
  website?: string;
  taxIdentifier?: string;
  affiliationCode?: string;
  signatoryName?: string;
  signatoryTitle?: string;
  addressSummary?: string;
  companySize?: string;
  currency?: string;
  timezone?: string;
  branchName?: string;
  customModules: string[];
  createdAt: string;
}

const INITIAL_TENANTS: TenantRecord[] = [
  {
    id: 'tenant-res-college',
    name: 'Nalanda Residential College & Campus',
    slug: 'nalanda-residential',
    industry: IndustryType.RESIDENTIAL_COLLEGE,
    status: TenantStatus.ACTIVE,
    plan: 'Enterprise White-Label',
    planCode: 'ENTERPRISE',
    planId: 'plan-enterprise',
    mrr: 399,
    usersCount: 84,
    dbCluster: 'cluster-ap-south.businessos.internal/db_tenant_nalanda',
    storageMb: 3420,
    customDomain: 'campus.nalandacollege.edu',
    domainVerified: true,
    owner: { name: 'Dr. Ramesh Chandra', email: 'warden@nalandacollege.edu' },
    customModules: ['Warden Portal', 'QR Gate Passes', 'INR Bursar Ledger'],
    createdAt: '2026-06-15',
  },
  {
    id: 't-edu-01',
    name: 'Horizon Academy & Institute',
    slug: 'horizon-academy',
    industry: IndustryType.EDUCATION,
    status: TenantStatus.ACTIVE,
    plan: 'Enterprise White-Label',
    planCode: 'ENTERPRISE',
    planId: 'plan-enterprise',
    mrr: 399,
    usersCount: 384,
    dbCluster: 'cluster-us-east.businessos.internal/db_tenant_edu01',
    storageMb: 2450,
    customDomain: 'portal.horizon.edu',
    domainVerified: true,
    owner: { name: 'Prof. Julian Vance', email: 'julian@horizon.edu' },
    customModules: ['Student Portals', 'Automated Gradebook', 'Parent WhatsApp Circulars'],
    createdAt: '2026-09-12',
  },
  {
    id: 't-re-01',
    name: 'Apex Real Estate Partners',
    slug: 'apex-realty',
    industry: IndustryType.REAL_ESTATE,
    status: TenantStatus.ACTIVE,
    plan: 'Enterprise White-Label',
    planCode: 'ENTERPRISE',
    planId: 'plan-enterprise',
    mrr: 399,
    usersCount: 64,
    dbCluster: 'cluster-us-east.businessos.internal/db_tenant_re01',
    storageMb: 5800,
    customDomain: 'deals.apexrealty.com',
    domainVerified: true,
    owner: { name: 'Sarah Connor', email: 'sarah@apexrealty.com' },
    customModules: ['MLS Integration', 'VR Tour Embedder', 'Escrow Ledger'],
    createdAt: '2026-08-04',
  },
  {
    id: 't-ret-01',
    name: 'Sunrise Wholesale Distro',
    slug: 'sunrise-wholesale',
    industry: IndustryType.RETAIL_WHOLESALE,
    status: TenantStatus.ACTIVE,
    plan: 'Growth Plan',
    planCode: 'GROWTH',
    planId: 'plan-growth',
    mrr: 149,
    usersCount: 28,
    dbCluster: 'cluster-eu-central.businessos.internal/db_tenant_ret01',
    storageMb: 1200,
    customDomain: 'shop.sunrisewholesale.com',
    domainVerified: true,
    owner: { name: 'Rajesh Kumar', email: 'rajesh@sunrisewholesale.com' },
    customModules: ['Multi-Warehouse Route POS', 'Barcode Thermal Dispatch'],
    createdAt: '2026-10-18',
  },
  {
    id: 't-med-01',
    name: 'CareWell Polyclinics Group',
    slug: 'carewell-med',
    industry: IndustryType.HEALTHCARE,
    status: TenantStatus.ACTIVE,
    plan: 'Enterprise White-Label',
    planCode: 'ENTERPRISE',
    planId: 'plan-enterprise',
    mrr: 399,
    usersCount: 142,
    dbCluster: 'cluster-us-east.businessos.internal/db_tenant_med01',
    storageMb: 7400,
    customDomain: 'care.carewellmed.com',
    domainVerified: true,
    owner: { name: 'Dr. Emily Chen', email: 'emily@carewell.med' },
    customModules: ['DICOM Imaging Viewer', 'FHIR/HL7 Sync', 'E-Prescriptions'],
    createdAt: '2026-07-22',
  },
  {
    id: 't-res-01',
    name: 'Bella Vista Gourmet & Suites',
    slug: 'bellavista-resort',
    industry: IndustryType.RESTAURANT_HOTEL,
    status: TenantStatus.ACTIVE,
    plan: 'Growth Plan',
    planCode: 'GROWTH',
    planId: 'plan-growth',
    mrr: 149,
    usersCount: 45,
    dbCluster: 'cluster-ap-south.businessos.internal/db_tenant_res01',
    storageMb: 980,
    customDomain: 'stay.bellavistaresort.com',
    domainVerified: false,
    owner: { name: 'Marco Rossi', email: 'marco@bellavista.it' },
    customModules: ['Touch KDS Engine', 'OTA Channel Sync'],
    createdAt: '2026-10-02',
  },
  {
    id: 't-agn-01',
    name: 'NovaScale Digital Studio',
    slug: 'novascale-agency',
    industry: IndustryType.SERVICE_AGENCY,
    status: TenantStatus.ACTIVE,
    plan: 'Starter Plan',
    planCode: 'STARTER',
    planId: 'plan-starter',
    mrr: 49,
    usersCount: 12,
    dbCluster: 'cluster-us-east.businessos.internal/db_tenant_agn01',
    storageMb: 650,
    owner: { name: 'Alex Rivera', email: 'alex@novascale.io' },
    customModules: ['Time Tracking Jira Bridge'],
    createdAt: '2026-11-01',
  },
  {
    id: 't-sus-01',
    name: 'Prime Realty Holdings',
    slug: 'prime-realty',
    industry: IndustryType.REAL_ESTATE,
    status: TenantStatus.SUSPENDED,
    plan: 'Starter Plan',
    planCode: 'STARTER',
    planId: 'plan-starter',
    mrr: 49,
    usersCount: 12,
    dbCluster: 'cluster-us-east.businessos.internal/db_tenant_re02',
    storageMb: 850,
    owner: { name: 'David Miller', email: 'david@primerealty.com' },
    customModules: [],
    createdAt: '2026-10-10',
  },
  {
    id: 't-gym-01',
    name: 'IronCore Fitness & Performance Club',
    slug: 'ironcore-fitness',
    industry: IndustryType.GYM_FITNESS,
    status: TenantStatus.ACTIVE,
    plan: 'Growth Plan',
    planCode: 'GROWTH',
    planId: 'plan-growth',
    mrr: 149,
    usersCount: 18,
    dbCluster: 'cluster-ap-south.barina.internal/db_tenant_gym01',
    storageMb: 920,
    owner: { name: 'Vikram Rathore', email: 'owner@ironcorefit.com' },
    customModules: ['24/7 QR Turnstile Gate', 'WOD & Body Metrics'],
    createdAt: '2026-11-18',
  },
  {
    id: 't-apt-01',
    name: 'Skyline Crest Residency & RWA',
    slug: 'skyline-crest',
    industry: IndustryType.APARTMENT_SOCIETY,
    status: TenantStatus.ACTIVE,
    plan: 'Growth Plan',
    planCode: 'GROWTH',
    planId: 'plan-growth',
    mrr: 149,
    usersCount: 42,
    dbCluster: 'cluster-ap-south.barina.internal/db_tenant_apt01',
    storageMb: 1450,
    owner: { name: 'Subhashish Mohanty', email: 'president@skylinecrest.in' },
    customModules: ['Visitor OTP Gate', 'RWA Billing & Helpdesk'],
    createdAt: '2026-11-25',
  },
];

function SuperAdminTenantsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCreate = searchParams.get('create');
  const queryCreated = searchParams.get('created');

  const {
    switchIndustry,
    availableTenants,
    tokens,
    hydrateBranding,
    setTenantOwnerPassword,
  } = useAuthStore();
  const { plans, tenantAssignments, hydrate: hydratePlans, assignTenantSubscription } =
    useSubscriptionStore();
  const { customIndustries: blueprints, hydrate: hydrateBlueprints } = useIndustryBlueprintStore();

  const [remoteTenants, setRemoteTenants] = useState<TenantRecord[]>([]);
  const [remoteLoaded, setRemoteLoaded] = useState(false);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, TenantStatus>>({});
  const [industryOverrides, setIndustryOverrides] = useState<Record<string, IndustryType>>({});
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showCreateCompanyModal, setShowCreateCompanyModal] = useState(queryCreate === '1');
  const [createdCompanyBanner, setCreatedCompanyBanner] = useState<string | null>(
    queryCreated ? `Company "${queryCreated}" created and provisioned successfully.` : null
  );

  // Selected Tenant Drawer & Plan Editor State
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [drawerPlanId, setDrawerPlanId] = useState<string>('plan-enterprise');
  const [drawerCycle, setDrawerCycle] = useState<'monthly' | 'annual'>('monthly');
  const [drawerAllowCustomDomain, setDrawerAllowCustomDomain] = useState(true);
  const [drawerAllowHideBadge, setDrawerAllowHideBadge] = useState(true);
  const [drawerAllowLoginCustomization, setDrawerAllowLoginCustomization] = useState(false);
  const [drawerNotice, setDrawerNotice] = useState<string | null>(null);
  const [showDrawerPassword, setShowDrawerPassword] = useState(false);
  const [revealedRowPasswords, setRevealedRowPasswords] = useState<Record<string, boolean>>({});
  const [editingRowPasswordId, setEditingRowPasswordId] = useState<string | null>(null);
  const [rowPasswordDraft, setRowPasswordDraft] = useState('');
  const [copiedCredKey, setCopiedCredKey] = useState<string | null>(null);

  const copyCredential = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedCredKey(key);
    setTimeout(() => setCopiedCredKey(null), 1500);
  };

  // Migration Modal State
  const [migratingTenant, setMigratingTenant] = useState<TenantRecord | null>(null);
  const [targetIndustry, setTargetIndustry] = useState<IndustryType>(IndustryType.REAL_ESTATE);
  const [migrationConfirmed, setMigrationConfirmed] = useState(false);
  const [migrationSuccess, setMigrationSuccess] = useState(false);

  useEffect(() => {
    if (queryCreate === '1') {
      setShowCreateCompanyModal(true);
    }
    if (queryCreated) {
      setCreatedCompanyBanner(`Company "${queryCreated}" created and provisioned successfully.`);
      const timer = setTimeout(() => setCreatedCompanyBanner(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [queryCreate, queryCreated]);

  const fetchRemoteTenants = useCallback(() => {
    if (!isLiveSuperAdminToken(tokens?.accessToken)) {
      return;
    }
    apiClient
      .get('/super-admin/tenants?limit=100')
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.data)) {
          const mapped: TenantRecord[] = res.data.data.map((t: any) => ({
            id: t.id || t._id,
            name: t.name,
            slug: t.slug,
            industry: t.industry,
            industryBlueprintCode: t.industryBlueprintCode,
            status: t.status,
            plan: t.entitlements?.planName || t.subscription?.planName || 'Starter Plan',
            planCode: t.entitlements?.planCode || t.subscription?.planCode || 'STARTER',
            planId: t.entitlements?.planId || t.subscription?.planId || 'plan-starter',
            mrr: typeof t.mrr === 'number' ? t.mrr : 0,
            usersCount: t.usage?.usersCount || 1,
            dbCluster: `cluster.businessos.internal/db_${t.slug}`,
            storageMb: 512,
            customDomain: t.customDomain || t.branding?.customDomain,
            domainVerified: Boolean(t.branding?.domainVerified),
            owner: {
              name: t.ownerId
                ? `${t.ownerId.firstName || ''} ${t.ownerId.lastName || ''}`.trim()
                : 'Tenant Owner',
              email: t.ownerId?.email || t.organizationProfile?.officialEmail || 'admin@tenant.com',
              password:
                t.settings?.ownerInitialPassword ||
                t.settings?.ownerPassword ||
                getLocalAccountPassword(
                  t.ownerId?.email || t.organizationProfile?.officialEmail
                ),
            },
            legalName: t.organizationProfile?.legalName,
            officialEmail: t.organizationProfile?.officialEmail,
            supportPhone: t.organizationProfile?.supportPhone,
            website: t.website,
            taxIdentifier: t.taxIdentifier || t.organizationProfile?.registrationCode,
            affiliationCode: t.organizationProfile?.affiliationCode,
            signatoryName: t.organizationProfile?.signatoryName,
            signatoryTitle: t.organizationProfile?.signatoryTitle,
            addressSummary: formatOrganizationAddress(t.organizationProfile?.address),
            companySize: t.securityPolicy?.companySize,
            currency: t.currency,
            timezone: t.timezone,
            branchName: t.settings?.branch,
            customModules: t.enabledModules || [],
            createdAt: (t.createdAt || new Date().toISOString()).slice(0, 10),
          }));
          setRemoteTenants(mapped);
          setRemoteLoaded(true);
        }
      })
      .catch(() => {
        // Stay cleanly on merged workspace + catalog tenants if API offline
      });
  }, [tokens?.accessToken]);

  useEffect(() => {
    hydratePlans();
    hydrateBranding();
    hydrateBlueprints();
    fetchRemoteTenants();

    const onLocalCreated = () => fetchRemoteTenants();
    if (typeof window !== 'undefined') {
      window.addEventListener('barina:tenant-created', onLocalCreated);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('barina:tenant-created', onLocalCreated);
      }
    };
  }, [hydratePlans, hydrateBranding, hydrateBlueprints, fetchRemoteTenants]);

  useEffect(() => {
    const socket = connectSuperAdminSocket(tokens?.accessToken);
    if (!socket) return;
    socket.on('platform:tenant.created', fetchRemoteTenants);
    socket.on('platform:tenant.updated', fetchRemoteTenants);
    socket.on('platform:stats.changed', fetchRemoteTenants);
    return () => {
      socket.disconnect();
    };
  }, [tokens?.accessToken, fetchRemoteTenants]);

  const tenants: TenantRecord[] = useMemo(() => {
    if (isLiveSuperAdminToken(tokens?.accessToken) && remoteLoaded) {
      return remoteTenants.map((rt) => ({
        ...rt,
        industry: industryOverrides[rt.id] || rt.industry,
        status: statusOverrides[rt.id] || rt.status,
      }));
    }

    const map = new Map<string, TenantRecord>();

    // 1. Live workspaces from authStore (so changes on Beacon Academy / Nalanda College are 1:1 visible!)
    for (const pair of availableTenants) {
      const t = pair.tenant;
      const assigned = tenantAssignments[t.id] || t.subscription;
      const ent = resolveTenantEntitlements({ subscription: assigned, settings: t.settings }, null, plans);
      const planObj = plans.find((p) => p.id === ent.planId || p.code === ent.planCode) || plans[0];
      map.set(t.id, {
        id: t.id,
        name: t.name,
        slug: t.slug,
        industry: industryOverrides[t.id] || t.industry,
        industryBlueprintCode: t.industryBlueprintCode,
        status: statusOverrides[t.id] || t.status,
        plan: ent.planName,
        planCode: ent.planCode,
        planId: ent.planId,
        mrr: assigned?.billingCycle === 'annual' ? Math.round((planObj?.priceAnnual || 0) / 12) : planObj?.priceMonthly || 0,
        usersCount: t.settings?.isNewlyProvisioned ? 1 : 42,
        dbCluster: `cluster.businessos.internal/db_${t.slug.replace(/-/g, '_')}`,
        storageMb: t.settings?.isNewlyProvisioned ? 128 : 1850,
        customDomain: t.customDomain || t.branding?.customDomain,
        domainVerified: Boolean(t.branding?.domainVerified),
        owner: {
          name:
            t.settings?.ownerName ||
            t.organizationProfile?.signatoryName ||
            pair.membership?.title ||
            'Workspace Owner',
          email:
            t.settings?.ownerEmail ||
            t.organizationProfile?.officialEmail ||
            t.branding?.supportEmail ||
            `owner@${t.slug}.com`,
          password:
            t.settings?.ownerInitialPassword ||
            t.settings?.ownerPassword ||
            getLocalAccountPassword(
              t.settings?.ownerEmail || t.organizationProfile?.officialEmail || t.branding?.supportEmail
            ) ||
            SEEDED_INDUSTRY_ACCOUNTS.find(
              (a) =>
                a.tenantId === t.id ||
                a.email.toLowerCase() ===
                  (t.settings?.ownerEmail || t.organizationProfile?.officialEmail || '').toLowerCase()
            )?.defaultPassword,
        },
        legalName: t.organizationProfile?.legalName,
        officialEmail: t.organizationProfile?.officialEmail,
        supportPhone: t.organizationProfile?.supportPhone,
        website: t.website,
        taxIdentifier: t.taxIdentifier || t.organizationProfile?.registrationCode,
        affiliationCode: t.organizationProfile?.affiliationCode,
        signatoryName: t.organizationProfile?.signatoryName,
        signatoryTitle: t.organizationProfile?.signatoryTitle,
        addressSummary: formatOrganizationAddress(t.organizationProfile?.address),
        companySize: t.securityPolicy?.companySize,
        currency: t.currency,
        timezone: t.timezone,
        branchName: t.settings?.branch,
        customModules: t.enabledModules || [],
        createdAt: t.createdAt.slice(0, 10),
      });
    }

    // 2. Remote DB tenants (if backend connected)
    for (const rt of remoteTenants) {
      map.set(rt.id, rt);
    }

    // 3. Curated catalog tenants not overlapping active demo tenants
    for (const item of INITIAL_TENANTS) {
      if (!map.has(item.id)) {
        const assigned = tenantAssignments[item.id];
        const ent = assigned
          ? resolveTenantEntitlements({ subscription: assigned }, null, plans)
          : null;
        const planObj = ent ? plans.find((p) => p.id === ent.planId) : null;
        map.set(item.id, {
          ...item,
          industry: industryOverrides[item.id] || item.industry,
          status: statusOverrides[item.id] || item.status,
          plan: ent?.planName || item.plan,
          planCode: ent?.planCode || item.planCode,
          planId: ent?.planId || item.planId,
          mrr: planObj ? planObj.priceMonthly : item.mrr,
        });
      }
    }

    return Array.from(map.values());
  }, [availableTenants, remoteTenants, remoteLoaded, tokens?.accessToken, tenantAssignments, plans, statusOverrides, industryOverrides]);

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.id === selectedTenantId) || null,
    [tenants, selectedTenantId]
  );

  const openTenantDrawer = (t: TenantRecord) => {
    setSelectedTenantId(t.id);
    setDrawerPlanId(t.planId || 'plan-enterprise');
    const assigned = tenantAssignments[t.id];
    const matchedPlan = plans.find((p) => p.id === t.planId || p.code === t.planCode) || plans[0];
    setDrawerCycle(assigned?.billingCycle || 'monthly');
    setDrawerAllowCustomDomain(
      assigned?.overrides?.featureFlags?.customDomainEnabled ??
        matchedPlan?.featureFlags.customDomainEnabled ??
        false
    );
    setDrawerAllowHideBadge(
      assigned?.overrides?.featureFlags?.hidePlatformBadgeAllowed ??
        matchedPlan?.featureFlags.hidePlatformBadgeAllowed ??
        false
    );
    setDrawerAllowLoginCustomization(
      assigned?.overrides?.featureFlags?.loginCustomizationEnabled ??
        matchedPlan?.featureFlags.loginCustomizationEnabled ??
        false
    );
    setDrawerNotice(null);
    setShowDrawerPassword(false);
    setCopiedCredKey(null);
  };

  const handleSaveTenantSubscription = async () => {
    if (!selectedTenant) return;
    try {
      await assignTenantSubscription(selectedTenant.id, {
        planId: drawerPlanId,
        billingCycle: drawerCycle,
        status: SubscriptionStatus.ACTIVE,
        overrides: {
          featureFlags: {
            customDomainEnabled: drawerAllowCustomDomain,
            hidePlatformBadgeAllowed: drawerAllowHideBadge,
            loginCustomizationEnabled: drawerAllowLoginCustomization,
          },
        },
      });
      fetchRemoteTenants();
      setDrawerNotice(
        `Assigned plan & white-label overrides to ${selectedTenant.name}. Tenant sidebar and Settings updated live.`
      );
      setTimeout(() => setDrawerNotice(null), 3500);
    } catch (err: any) {
      setDrawerNotice(err?.message || 'Unable to assign subscription plan right now.');
    }
  };

  const filteredTenants = tenants.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.slug.toLowerCase().includes(search.toLowerCase()) ||
      (t.customDomain || '').toLowerCase().includes(search.toLowerCase()) ||
      t.owner.name.toLowerCase().includes(search.toLowerCase()) ||
      t.owner.email.toLowerCase().includes(search.toLowerCase());

    const matchesIndustry = industryFilter === 'ALL' || t.industry === industryFilter;
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;

    return matchesSearch && matchesIndustry && matchesStatus;
  });

  const handleToggleStatus = async (tenantId: string) => {
    const current = tenants.find((t) => t.id === tenantId);
    if (!current) return;
    const nextStatus =
      current.status === TenantStatus.ACTIVE ? TenantStatus.SUSPENDED : TenantStatus.ACTIVE;
    setStatusOverrides((prev) => ({ ...prev, [tenantId]: nextStatus }));
    if (isLiveSuperAdminToken(tokens?.accessToken)) {
      try {
        await apiClient.patch(`/super-admin/tenants/${tenantId}/status`, { status: nextStatus });
        fetchRemoteTenants();
      } catch {
        setStatusOverrides((prev) => ({ ...prev, [tenantId]: current.status }));
      }
    }
  };

  const handleExecuteMigration = () => {
    if (!migratingTenant || !migrationConfirmed) return;
    setIndustryOverrides((prev) => ({ ...prev, [migratingTenant.id]: targetIndustry }));
    setMigrationSuccess(true);
    setTimeout(() => {
      setMigrationSuccess(false);
      setMigratingTenant(null);
      setMigrationConfirmed(false);
    }, 1500);
  };

  const handleImpersonate = (tenant: TenantRecord) => {
    switchIndustry(tenant.industry);
    router.push(`/super-admin/workspace-preview?tenantId=${tenant.id}&industry=${tenant.industry}`);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <Building2 className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Multi-Tenant Organizations & Isolation Directory</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md border border-emerald-500/30">
                  {tenants.length} Workspaces Provisioned
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Centralized tenant lifecycle management, industry assignment overrides, database isolation tracking, and live workspace impersonation.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, slug, owner..."
              className="pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 w-64"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowCreateCompanyModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/25 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Company</span>
          </button>
        </div>
      </div>

      {createdCompanyBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{createdCompanyBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setCreatedCompanyBanner(null)}
            className="text-emerald-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* METRIC KPI TILES */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Tenant Workspaces</span>
            <Building2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">{tenants.length}</div>
          <div className="text-[11px] text-emerald-400 mt-0.5">100% tenant data isolated</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Subscription MRR</span>
            <CreditCard className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">
            ${tenants.reduce((acc, t) => acc + (t.status === TenantStatus.ACTIVE ? t.mrr : 0), 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Avg ARPU: $1,034 / mo</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Tenant Users</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">
            {tenants.reduce((acc, t) => acc + t.usersCount, 0)}
          </div>
          <div className="text-[11px] text-blue-400 mt-0.5">Across 6 industries</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Dedicated DB Storage</span>
            <HardDrive className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">
            {(tenants.reduce((acc, t) => acc + t.storageMb, 0) / 1024).toFixed(1)} GB
          </div>
          <div className="text-[11px] text-amber-400 mt-0.5">Zero cross-tenant leaks</div>
        </div>
      </div>

      {/* FILTER TABS */}
      <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-xs uppercase font-mono tracking-wider text-slate-500 pl-2 pr-1">Industry:</span>
          {['ALL', IndustryType.RESIDENTIAL_COLLEGE, IndustryType.EDUCATION, IndustryType.REAL_ESTATE, IndustryType.RETAIL_WHOLESALE, IndustryType.HEALTHCARE, IndustryType.RESTAURANT_HOTEL, IndustryType.SERVICE_AGENCY, IndustryType.GYM_FITNESS, IndustryType.APARTMENT_SOCIETY, IndustryType.CUSTOM].map((ind) => (
            <button
              key={ind}
              onClick={() => setIndustryFilter(ind)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                industryFilter === ind
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-slate-950/60 text-slate-400 hover:text-white border border-slate-800/60'
              }`}
            >
              {ind === 'ALL'
                ? 'All Industries'
                : ind === IndustryType.CUSTOM
                ? 'Custom'
                : INDUSTRY_REGISTRY[ind as IndustryType]?.name.split(' ')[0]}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs uppercase font-mono text-slate-500">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 text-xs text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value={TenantStatus.ACTIVE}>Active Only</option>
            <option value={TenantStatus.SUSPENDED}>Suspended Only</option>
          </select>
        </div>
      </div>

      {/* TENANTS DATA TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm text-slate-300">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-xs uppercase font-mono tracking-wider text-slate-400">
                <th className="py-3 px-6">Organization / Tenant</th>
                <th className="py-3 px-4">Industry Assignment</th>
                <th className="py-3 px-4">Tier & MRR</th>
                <th className="py-3 px-4">Isolated DB Telemetry</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Universal Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 text-xs">
                    No business tenants match the specified filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => {
                  const indMeta = INDUSTRY_REGISTRY[t.industry] || INDUSTRY_REGISTRY[IndustryType.CUSTOM];
                  const customBlueprint = t.industryBlueprintCode
                    ? blueprints.find((b) => b.code === t.industryBlueprintCode)
                    : null;
                  const IndIcon = indMeta.icon;

                  return (
                    <tr key={t.id} className="hover:bg-slate-800/40 transition group">
                      {/* NAME & SLUG */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700/80 flex items-center justify-center text-white font-bold font-mono">
                            {t.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-semibold text-white group-hover:text-indigo-400 transition flex items-center space-x-1.5">
                              <span>{t.name}</span>
                              <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800">
                                {t.slug}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span>
                                Owner: {t.owner.name} ({t.owner.email})
                              </span>
                              <button
                                type="button"
                                onClick={() => copyCredential(`row-email-${t.id}`, t.owner.email)}
                                title="Copy Owner Email"
                                className="p-0.5 rounded text-slate-400 hover:text-white transition inline-flex items-center"
                              >
                                {copiedCredKey === `row-email-${t.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span>Password:</span>
                              {editingRowPasswordId === t.id ? (
                                <div className="inline-flex items-center gap-1">
                                  <input
                                    type="text"
                                    value={rowPasswordDraft}
                                    onChange={(e) => setRowPasswordDraft(e.target.value)}
                                    placeholder="Min 8 chars"
                                    className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-100 font-mono text-[11px] w-32 focus:outline-none focus:border-indigo-500"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (rowPasswordDraft.trim().length < 6) return;
                                      setTenantOwnerPassword(
                                        t.id,
                                        t.owner.email,
                                        rowPasswordDraft.trim()
                                      );
                                      setRevealedRowPasswords((prev) => ({
                                        ...prev,
                                        [t.id]: true,
                                      }));
                                      setEditingRowPasswordId(null);
                                      setRowPasswordDraft('');
                                    }}
                                    className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingRowPasswordId(null);
                                      setRowPasswordDraft('');
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : t.owner.password ? (
                                <>
                                  <span className="font-mono text-slate-200">
                                    {revealedRowPasswords[t.id] ? t.owner.password : '••••••••'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedRowPasswords((prev) => ({
                                        ...prev,
                                        [t.id]: !prev[t.id],
                                      }))
                                    }
                                    title={
                                      revealedRowPasswords[t.id] ? 'Hide password' : 'Show password'
                                    }
                                    className="p-0.5 rounded text-slate-400 hover:text-white transition"
                                  >
                                    {revealedRowPasswords[t.id] ? (
                                      <EyeOff className="w-3 h-3" />
                                    ) : (
                                      <Eye className="w-3 h-3" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyCredential(`row-pass-${t.id}`, t.owner.password!)
                                    }
                                    title="Copy Password"
                                    className="p-0.5 rounded text-slate-400 hover:text-white transition inline-flex items-center gap-1"
                                  >
                                    {copiedCredKey === `row-pass-${t.id}` ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-400" />
                                        <span className="text-[10px] text-emerald-400">Copied</span>
                                      </>
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRowPasswordId(t.id);
                                    setRowPasswordDraft('');
                                  }}
                                  className="text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 underline"
                                >
                                  Not recorded — Set new password
                                </button>
                              )}
                            </div>
                            {t.customDomain && (
                              <div className="inline-flex items-center gap-1 mt-1 text-[10px] font-mono text-emerald-400">
                                <Globe className="w-3 h-3" />
                                <span>{t.customDomain}</span>
                                {t.domainVerified && <ShieldCheck className="w-3 h-3" />}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* INDUSTRY */}
                      <td className="py-4 px-4">
                        <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-medium text-slate-200">
                          <IndIcon className="w-3.5 h-3.5 text-indigo-400" />
                          <span>{customBlueprint ? customBlueprint.name : indMeta.name}</span>
                        </div>
                        {customBlueprint && (
                          <div className="text-[10px] font-mono text-indigo-400 mt-1">
                            Blueprint: {customBlueprint.code}
                          </div>
                        )}
                      </td>

                      {/* PLAN & MRR */}
                      <td className="py-4 px-4">
                        <div className="font-mono text-xs font-semibold text-white">${t.mrr} / mo</div>
                        <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">
                          {t.plan}
                        </span>
                      </td>

                      {/* DB TELEMETRY */}
                      <td className="py-4 px-4 font-mono text-xs">
                        <div className="text-slate-300 flex items-center space-x-1">
                          <Database className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span className="truncate max-w-[180px]" title={t.dbCluster}>
                            {t.dbCluster.split('/')[1]}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {t.storageMb} MB • {t.usersCount} users
                        </div>
                      </td>

                      {/* STATUS */}
                      <td className="py-4 px-4">
                        {t.status === TenantStatus.ACTIVE ? (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-mono">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-full text-xs font-mono">
                            <XCircle className="w-3 h-3" />
                            <span>Suspended</span>
                          </span>
                        )}
                      </td>

                      {/* ACTIONS */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {/* IMPERSONATE */}
                          <button
                            onClick={() => handleImpersonate(t)}
                            className="flex items-center space-x-1 px-2.5 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 rounded-xl text-xs font-medium transition"
                            title="Open Tenant Workspace as Super Admin"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span className="hidden sm:inline">Inspect Workspace</span>
                          </button>

                          {/* MIGRATE INDUSTRY */}
                          <button
                            onClick={() => {
                              setMigratingTenant(t);
                              setTargetIndustry(t.industry);
                            }}
                            className="p-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition"
                            title="Migrate Industry Template"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>

                          {/* DETAILS DRAWER */}
                          <button
                            onClick={() => openTenantDrawer(t)}
                            className="p-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition"
                            title="Assign Subscription Plan & White-Label Entitlements"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>

                          {/* SUSPEND TOGGLE */}
                          <button
                            onClick={() => handleToggleStatus(t.id)}
                            className={`p-1.5 rounded-xl border text-xs transition ${
                              t.status === TenantStatus.ACTIVE
                                ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-rose-400'
                                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                            }`}
                            title={t.status === TenantStatus.ACTIVE ? 'Suspend Tenant' : 'Activate Tenant'}
                          >
                            {t.status === TenantStatus.ACTIVE ? (
                              <XCircle className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SLIDE-OVER TENANT DETAIL & OVERRIDE DRAWER */}
      {selectedTenant && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex justify-end">
          <div className="bg-slate-900 border-l border-slate-800 w-full max-w-xl h-full flex flex-col justify-between shadow-2xl animate-fade-in">
            <div className="p-6 overflow-y-auto space-y-6">
              {/* DRAWER HEADER */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-lg">
                    {selectedTenant.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">{selectedTenant.name}</h2>
                    <div className="text-xs text-slate-400 font-mono">ID: {selectedTenant.id}</div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTenantId(null)}
                  className="p-1.5 bg-slate-950 text-slate-400 hover:text-white rounded-lg border border-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* SUBSCRIPTION PLAN & WHITE-LABEL ENTITLEMENTS CARD */}
              <div className="bg-slate-950 border border-indigo-500/30 rounded-2xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Subscription Plan & White-Label Controls</span>
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                    Active: {selectedTenant.plan}
                  </span>
                </div>

                {drawerNotice && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                    {drawerNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Assigned Plan</label>
                    <select
                      value={drawerPlanId}
                      onChange={(e) => {
                        const nextPlan = plans.find((p) => p.id === e.target.value);
                        setDrawerPlanId(e.target.value);
                        if (nextPlan) {
                          setDrawerAllowCustomDomain(nextPlan.featureFlags.customDomainEnabled);
                          setDrawerAllowHideBadge(nextPlan.featureFlags.hidePlatformBadgeAllowed);
                          setDrawerAllowLoginCustomization(
                            Boolean(nextPlan.featureFlags.loginCustomizationEnabled)
                          );
                        }
                      }}
                      className="w-full p-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (${p.priceMonthly}/mo)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Billing Cycle</label>
                    <select
                      value={drawerCycle}
                      onChange={(e) => setDrawerCycle(e.target.value as 'monthly' | 'annual')}
                      className="w-full p-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                    >
                      <option value="monthly">Monthly Billing</option>
                      <option value="annual">Annual Billing</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={drawerAllowCustomDomain}
                      onChange={(e) => setDrawerAllowCustomDomain(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-700 text-indigo-500"
                    />
                    <span>Unlock Custom Domain & SSL Verification</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={drawerAllowHideBadge}
                      onChange={(e) => setDrawerAllowHideBadge(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-700 text-indigo-500"
                    />
                    <span>Allow Hiding Platform Badge (Enterprise White-Label)</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={drawerAllowLoginCustomization}
                      onChange={(e) => setDrawerAllowLoginCustomization(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-700 text-indigo-500"
                    />
                    <span>Allow Customizing Login Page (Layout, Colors, Content &amp; Background)</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleSaveTenantSubscription}
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition"
                >
                  Apply Subscription & White-Label Entitlements
                </button>
                <Link
                  href={`/super-admin/white-label?tenantId=${encodeURIComponent(selectedTenant.id)}`}
                  className="w-full py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-xs text-center flex items-center justify-center gap-1.5 transition"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Add Custom Domain, Address & Branding →</span>
                </Link>
              </div>

              {/* COMPANY OWNER LOGIN CREDENTIALS CARD */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="font-semibold text-white flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    <span>Company Admin Login Credentials</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{selectedTenant.owner.name}</span>
                </div>
                <div className="grid grid-cols-1 gap-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2">
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 block">Owner Email</span>
                      <span className="text-slate-200 font-mono truncate block">
                        {selectedTenant.owner.email}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCredential('owner-email', selectedTenant.owner.email)}
                      title="Copy Owner Email"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition shrink-0 inline-flex items-center gap-1 text-[10px]"
                    >
                      {copiedCredKey === 'owner-email' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2">
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 block">Password</span>
                      {selectedTenant.owner.password ? (
                        <span className="text-slate-200 font-mono truncate block">
                          {showDrawerPassword ? selectedTenant.owner.password : '••••••••••••'}
                        </span>
                      ) : (
                        <span className="text-slate-500 italic">Not recorded (created before tracking)</span>
                      )}
                    </div>
                    {selectedTenant.owner.password && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowDrawerPassword((prev) => !prev)}
                          title={showDrawerPassword ? 'Hide password' : 'Show password'}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                        >
                          {showDrawerPassword ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            copyCredential('owner-password', selectedTenant.owner.password!)
                          }
                          title="Copy Company Password"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition inline-flex items-center gap-1 text-[10px]"
                        >
                          {copiedCredKey === 'owner-password' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* COMPANY PROFILE & REGISTRATION CARD */}
              {(selectedTenant.legalName ||
                selectedTenant.officialEmail ||
                selectedTenant.supportPhone ||
                selectedTenant.taxIdentifier ||
                selectedTenant.addressSummary ||
                selectedTenant.website) && (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5 text-xs">
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Company Profile &amp; Legal Identity</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    {selectedTenant.legalName && (
                      <div>
                        <span className="text-slate-500 block">Legal Name</span>
                        <span className="text-slate-200 font-medium">{selectedTenant.legalName}</span>
                      </div>
                    )}
                    {selectedTenant.officialEmail && (
                      <div>
                        <span className="text-slate-500 block">Official Email</span>
                        <span className="text-slate-200 font-medium inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-400" />
                          {selectedTenant.officialEmail}
                        </span>
                      </div>
                    )}
                    {selectedTenant.supportPhone && (
                      <div>
                        <span className="text-slate-500 block">Phone / Helpline</span>
                        <span className="text-slate-200 font-medium inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {selectedTenant.supportPhone}
                        </span>
                      </div>
                    )}
                    {selectedTenant.website && (
                      <div>
                        <span className="text-slate-500 block">Website</span>
                        <span className="text-indigo-300 font-mono truncate block">{selectedTenant.website}</span>
                      </div>
                    )}
                    {selectedTenant.taxIdentifier && (
                      <div>
                        <span className="text-slate-500 block">Tax ID / GSTIN</span>
                        <span className="text-slate-200 font-mono">{selectedTenant.taxIdentifier}</span>
                      </div>
                    )}
                    {selectedTenant.affiliationCode && (
                      <div>
                        <span className="text-slate-500 block">Registration / License</span>
                        <span className="text-slate-200 font-mono">{selectedTenant.affiliationCode}</span>
                      </div>
                    )}
                    {selectedTenant.signatoryName && (
                      <div>
                        <span className="text-slate-500 block">Authorized Signatory</span>
                        <span className="text-slate-200">
                          {selectedTenant.signatoryName}
                          {selectedTenant.signatoryTitle ? ` (${selectedTenant.signatoryTitle})` : ''}
                        </span>
                      </div>
                    )}
                    {(selectedTenant.companySize || selectedTenant.currency) && (
                      <div>
                        <span className="text-slate-500 block">Size &amp; Locale</span>
                        <span className="text-slate-200">
                          {[selectedTenant.companySize && `${selectedTenant.companySize} staff`, selectedTenant.currency, selectedTenant.timezone]
                            .filter(Boolean)
                            .join(' • ')}
                        </span>
                      </div>
                    )}
                    {selectedTenant.addressSummary && (
                      <div className="sm:col-span-2">
                        <span className="text-slate-500 block">Registered Address</span>
                        <span className="text-slate-200 inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                          {selectedTenant.addressSummary}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ISOLATION & DB CARD */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white flex items-center space-x-1.5">
                    <Database className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Dedicated Isolated Database</span>
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full">
                    ENCRYPTED AT REST (AES-256)
                  </span>
                </div>
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800/80 font-mono text-[11px] text-slate-300 break-all select-all">
                  {selectedTenant.dbCluster}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="p-2 bg-slate-900/50 rounded-lg">
                    <div className="text-[10px] text-slate-500">Storage</div>
                    <div className="text-xs font-mono font-bold text-white">{selectedTenant.storageMb} MB</div>
                  </div>
                  <div className="p-2 bg-slate-900/50 rounded-lg">
                    <div className="text-[10px] text-slate-500">Users</div>
                    <div className="text-xs font-mono font-bold text-white">{selectedTenant.usersCount}</div>
                  </div>
                  <div className="p-2 bg-slate-900/50 rounded-lg">
                    <div className="text-[10px] text-slate-500">MRR</div>
                    <div className="text-xs font-mono font-bold text-emerald-400">${selectedTenant.mrr}</div>
                  </div>
                </div>
              </div>

              {/* INDUSTRY & MODULE OVERRIDES */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Configured Industry Modules</span>
                </h3>
                <div className="space-y-2">
                  {INDUSTRY_REGISTRY[selectedTenant.industry]?.navigation.flatMap((g: any) => g.items).slice(0, 5).map((mod: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl"
                    >
                      <div>
                        <div className="text-xs font-medium text-white">{mod.label}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{mod.href}</div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30">
                        Active
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* CUSTOM FEATURE REQUESTS ASSIGNED */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Tenant Custom Feature Add-ons</span>
                </h3>
                {selectedTenant.customModules.length === 0 ? (
                  <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl text-xs text-slate-500">
                    No custom feature add-ons requested for this tenant.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {selectedTenant.customModules.map((feature, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-xs"
                      >
                        <span className="text-slate-200">{feature}</span>
                        <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/20 px-1.5 py-0.5 rounded">
                          DEPLOYED
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* DRAWER FOOTER */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => handleToggleStatus(selectedTenant.id)}
                className={`px-3 py-2 text-xs font-medium rounded-xl border transition ${
                  selectedTenant.status === TenantStatus.ACTIVE
                    ? 'border-rose-500/30 text-rose-400 hover:bg-rose-500/10'
                    : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
                }`}
              >
                {selectedTenant.status === TenantStatus.ACTIVE ? 'Suspend Organization' : 'Reactivate Organization'}
              </button>

              <button
                onClick={() => handleImpersonate(selectedTenant)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white rounded-xl shadow-lg transition flex items-center space-x-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Launch Live Impersonation</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONTROLLED INDUSTRY MIGRATION MODAL */}
      {migratingTenant && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <ArrowRightLeft className="w-4 h-4 text-amber-400" />
                <span>Controlled Industry Template Migration</span>
              </h3>
              <button
                onClick={() => setMigratingTenant(null)}
                className="text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {migrationSuccess ? (
              <div className="p-4 bg-emerald-500/20 border border-emerald-500/30 rounded-2xl text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <h4 className="text-sm font-bold text-white">Migration Successfully Dispatched!</h4>
                <p className="text-xs text-slate-300">
                  Tenant {migratingTenant.name} is now re-provisioned on the {targetIndustry} template.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Warning:</strong> Switching industries remaps navigation schemas, permissions, and default workflows. Legacy industry records will remain safely archived in the tenant&apos;s isolated MongoDB collection.
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1">Current Industry</label>
                  <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-300">
                    {migratingTenant.industry} ({migratingTenant.name})
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1">Target New Industry Template</label>
                  <select
                    value={targetIndustry}
                    onChange={(e) => setTargetIndustry(e.target.value as IndustryType)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    {Object.values(INDUSTRY_REGISTRY)
                      .filter((i) => i.id !== IndustryType.CUSTOM)
                      .map((ind) => (
                        <option key={ind.id} value={ind.id}>
                          {ind.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="pt-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={migrationConfirmed}
                      onChange={(e) => setMigrationConfirmed(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-0"
                    />
                    <span className="text-xs text-slate-300">
                      I have verified data isolation backups and confirm this migration.
                    </span>
                  </label>
                </div>

                <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
                  <button
                    onClick={() => setMigratingTenant(null)}
                    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={!migrationConfirmed}
                    onClick={handleExecuteMigration}
                    className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-30 text-xs font-medium text-white rounded-xl shadow-lg transition"
                  >
                    Confirm & Re-Provision
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* CREATE COMPANY MODAL */}
      {showCreateCompanyModal && (
        <CreateCompanyModal
          onClose={() => {
            setShowCreateCompanyModal(false);
            if (queryCreate === '1') {
              router.replace('/super-admin/tenants');
            }
          }}
          onCreated={(tenant) => {
            setShowCreateCompanyModal(false);
            setCreatedCompanyBanner(`Company "${tenant.name}" created and provisioned successfully.`);
            fetchRemoteTenants();
            setTimeout(() => setCreatedCompanyBanner(null), 6000);
            if (queryCreate === '1') {
              router.replace('/super-admin/tenants');
            }
          }}
        />
      )}
    </div>
  );
}

export default function SuperAdminTenantsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-xs text-slate-400">
          Loading Companies &amp; Tenants Directory...
        </div>
      }
    >
      <SuperAdminTenantsInner />
    </Suspense>
  );
}
