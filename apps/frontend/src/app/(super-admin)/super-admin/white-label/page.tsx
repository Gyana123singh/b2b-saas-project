'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  MapPin,
  Palette,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CustomBrandFieldScope,
  DEFAULT_SUBSCRIPTION_PLANS,
  ICustomBrandField,
  IOrganizationProfile,
  ITenant,
  IWhiteLabelBranding,
  resolveTenantEntitlements,
  SubscriptionStatus,
} from '@businessos/shared';
import { apiClient } from '@/lib/api-client';
import { isRenderableImageSrc, processImageUpload } from '@/lib/image-upload';
import { connectSuperAdminSocket, isLiveSuperAdminToken } from '@/lib/super-admin-socket';
import { useAuthStore } from '@/store/auth-store';
import { useSubscriptionStore } from '@/store/subscription-store';
import {
  getContrastTextColor,
  resolveTenantBranding,
  WEB_BRAND_PRESETS,
} from '@/lib/white-label';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';

const SCOPE_OPTIONS: { key: CustomBrandFieldScope; label: string }[] = [
  { key: 'login', label: 'Login' },
  { key: 'sidebar', label: 'Sidebar' },
  { key: 'portal', label: 'Portal' },
  { key: 'receipt', label: 'Receipts' },
  { key: 'gate_pass', label: 'Gate Pass / Tokens' },
  { key: 'email', label: 'Emails' },
  { key: 'mobile', label: 'Mobile' },
];

function SuperAdminWhiteLabelInner() {
  const searchParams = useSearchParams();
  const qTenantId = searchParams.get('tenantId');

  const {
    availableTenants,
    tokens,
    hydrateBranding,
    updateTenantWhiteLabelById,
    verifyTenantCustomDomainById,
  } = useAuthStore();
  const {
    plans,
    tenantAssignments,
    hydrate: hydratePlans,
    fetchPlansFromApi,
    assignTenantSubscription,
  } = useSubscriptionStore();

  const [remoteTenants, setRemoteTenants] = useState<ITenant[]>([]);
  const [remoteLoaded, setRemoteLoaded] = useState(false);
  const [loadingTenants, setLoadingTenants] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logoUrl' | 'faviconUrl' | null>(null);
  const [brokenLogo, setBrokenLogo] = useState(false);
  const [brokenFavicon, setBrokenFavicon] = useState(false);
  const [tenantSearch, setTenantSearch] = useState('');
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isLiveSession = isLiveSuperAdminToken(tokens?.accessToken);

  const fetchRemoteTenants = useCallback(async () => {
    if (!isLiveSuperAdminToken(tokens?.accessToken)) {
      return;
    }
    setLoadingTenants(true);
    try {
      const res = await apiClient.get('/super-admin/tenants?limit=100');
      if (res.data?.success && Array.isArray(res.data.data)) {
        const mapped: ITenant[] = res.data.data.map((t: any) => ({
          id: t.id || t._id,
          name: t.name,
          slug: t.slug,
          industry: t.industry,
          industryBlueprintCode: t.industryBlueprintCode,
          ownerId: t.ownerId?._id || t.ownerId || '',
          status: t.status,
          logoUrl: t.logoUrl || t.branding?.logoUrl,
          customDomain: t.customDomain || t.branding?.customDomain,
          website: t.website,
          taxIdentifier: t.taxIdentifier || t.organizationProfile?.registrationCode,
          currency: t.currency || 'USD',
          timezone: t.timezone || 'UTC',
          enabledModules: t.enabledModules || [],
          branding: t.branding,
          organizationProfile: t.organizationProfile,
          subscription: t.subscription,
          entitlements: t.entitlements,
          settings: t.settings || {},
          createdAt: t.createdAt || new Date().toISOString(),
          updatedAt: t.updatedAt || new Date().toISOString(),
        }));
        setRemoteTenants(mapped);
        setRemoteLoaded(true);
      }
    } catch {
      // Keep demo/cached tenants cleanly if API unavailable
    } finally {
      setLoadingTenants(false);
    }
  }, [tokens?.accessToken]);

  useEffect(() => {
    hydratePlans();
    hydrateBranding();
    fetchPlansFromApi();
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
  }, [hydratePlans, hydrateBranding, fetchPlansFromApi, fetchRemoteTenants]);

  useEffect(() => {
    const socket = connectSuperAdminSocket(tokens?.accessToken);
    if (!socket) return;
    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    const refreshAll = () => {
      fetchRemoteTenants();
      fetchPlansFromApi();
    };
    socket.on('platform:tenant.created', refreshAll);
    socket.on('platform:tenant.updated', refreshAll);
    socket.on('platform:stats.changed', refreshAll);

    return () => {
      socket.disconnect();
    };
  }, [tokens?.accessToken, fetchRemoteTenants, fetchPlansFromApi]);

  const tenants = useMemo(() => {
    if (isLiveSession && remoteLoaded) {
      return remoteTenants;
    }
    return availableTenants.map((p) => p.tenant);
  }, [isLiveSession, remoteLoaded, remoteTenants, availableTenants]);

  useEffect(() => {
    if (qTenantId && tenants.some((t) => t.id === qTenantId)) {
      setSelectedTenantId(qTenantId);
      return;
    }
    if (!selectedTenantId && tenants.length > 0) {
      const resCollege = tenants.find((t) => t.slug.includes('nalanda')) || tenants[0];
      setSelectedTenantId(resCollege.id);
    }
  }, [qTenantId, selectedTenantId, tenants]);

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.id === selectedTenantId) || tenants[0],
    [tenants, selectedTenantId]
  );

  const resolvedBranding = useMemo(
    () => resolveTenantBranding(selectedTenant),
    [selectedTenant]
  );
  const activeEntitlements = useMemo(
    () =>
      selectedTenant?.entitlements ||
      resolveTenantEntitlements(selectedTenant, null, plans || DEFAULT_SUBSCRIPTION_PLANS),
    [selectedTenant, plans]
  );

  const [brandForm, setBrandForm] = useState<IWhiteLabelBranding>(resolvedBranding);
  const [orgForm, setOrgForm] = useState<IOrganizationProfile>({});
  const [metaForm, setMetaForm] = useState({
    name: '',
    website: '',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
  });
  const [planId, setPlanId] = useState<string>(activeEntitlements.planId);
  const [allowCustomDomainOverride, setAllowCustomDomainOverride] = useState<boolean>(
    activeEntitlements.featureFlags.customDomainEnabled
  );
  const [allowHideBadgeOverride, setAllowHideBadgeOverride] = useState<boolean>(
    activeEntitlements.featureFlags.hidePlatformBadgeAllowed
  );
  const [customFields, setCustomFields] = useState<ICustomBrandField[]>([]);

  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newType, setNewType] = useState<'text' | 'link' | 'badge' | 'date'>('badge');
  const [newScopes, setNewScopes] = useState<CustomBrandFieldScope[]>([
    'login',
    'portal',
    'receipt',
    'gate_pass',
    'mobile',
  ]);
  const hydratedTenantIdRef = useRef<string>('');

  const syncFormFromTenant = useCallback(
    (tenant: ITenant) => {
      const brand = resolveTenantBranding(tenant);
      const assigned = tenantAssignments[tenant.id] || tenant.subscription;
      const ent = resolveTenantEntitlements(
        { subscription: assigned, settings: tenant.settings },
        null,
        plans || DEFAULT_SUBSCRIPTION_PLANS
      );
      setBrandForm(brand);
      setOrgForm({
        legalName: tenant.organizationProfile?.legalName || tenant.name,
        officialEmail: tenant.organizationProfile?.officialEmail || brand.supportEmail,
        supportPhone: tenant.organizationProfile?.supportPhone || brand.supportPhone || '',
        registrationCode:
          tenant.organizationProfile?.registrationCode || tenant.taxIdentifier || '',
        affiliationCode: tenant.organizationProfile?.affiliationCode || '',
        signatoryName: tenant.organizationProfile?.signatoryName || '',
        signatoryTitle: tenant.organizationProfile?.signatoryTitle || '',
        address: {
          line1: tenant.organizationProfile?.address?.line1 || '',
          line2: tenant.organizationProfile?.address?.line2 || '',
          city: tenant.organizationProfile?.address?.city || '',
          state: tenant.organizationProfile?.address?.state || '',
          postalCode: tenant.organizationProfile?.address?.postalCode || '',
          country: tenant.organizationProfile?.address?.country || '',
        },
      });
      setMetaForm({
        name: tenant.name,
        website: tenant.website || '',
        currency: tenant.currency || 'INR',
        timezone: tenant.timezone || 'Asia/Kolkata',
      });
      setCustomFields(
        tenant.organizationProfile?.customVisibleFields || brand.customVisibleFields || []
      );
      setPlanId(ent.planId);
      setAllowCustomDomainOverride(ent.featureFlags.customDomainEnabled);
      setAllowHideBadgeOverride(ent.featureFlags.hidePlatformBadgeAllowed);
      setErrorNotice(null);
      setBrokenLogo(false);
      setBrokenFavicon(false);
    },
    [tenantAssignments, plans]
  );

  useEffect(() => {
    if (!selectedTenant) return;
    if (hydratedTenantIdRef.current !== selectedTenant.id) {
      hydratedTenantIdRef.current = selectedTenant.id;
      syncFormFromTenant(selectedTenant);
    }
  }, [selectedTenant, syncFormFromTenant]);

  const filteredTenants = useMemo(() => {
    const q = tenantSearch.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        (t.customDomain || '').toLowerCase().includes(q)
    );
  }, [tenants, tenantSearch]);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant) return;
    setErrorNotice(null);
    setSavedNotice(null);
    setSaving(true);
    try {
      // Auto-commit pending Custom Visible Field if the admin typed one without clicking "+ Add"
      let nextCustomFields = [...customFields];
      if (newLabel.trim() && newValue.trim()) {
        const pendingKey = newLabel
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '');
        nextCustomFields.push({
          id: `cf-sa-${Date.now()}`,
          key: pendingKey || `custom_${nextCustomFields.length + 1}`,
          label: newLabel.trim(),
          value: newValue.trim(),
          fieldType: newType,
          visibilityScopes: newScopes.length > 0 ? newScopes : ['login', 'portal'],
          sortOrder: nextCustomFields.length + 1,
          isActive: true,
        });
        setCustomFields(nextCustomFields);
        setNewLabel('');
        setNewValue('');
      }

      const normalizedWebsite = metaForm.website.trim();
      const safeWebsite =
        normalizedWebsite && !/^https?:\/\//i.test(normalizedWebsite)
          ? `https://${normalizedWebsite}`
          : normalizedWebsite;

      const resolvedLegalName =
        orgForm.legalName?.trim() || brandForm.appName.trim() || selectedTenant.name;
      const resolvedDisplayName =
        metaForm.name.trim() || resolvedLegalName || selectedTenant.name;
      const resolvedEmail = (
        orgForm.officialEmail ??
        brandForm.supportEmail ??
        ''
      )
        .trim()
        .toLowerCase();
      const resolvedPhone = (orgForm.supportPhone ?? brandForm.supportPhone ?? '').trim();
      const resolvedAppName = (brandForm.appName || resolvedDisplayName).trim().slice(0, 28);
      const resolvedTagline = (
        brandForm.tagline?.trim() || `${resolvedAppName} Operations & Portal`
      ).slice(0, 160);
      const resolvedFooter = (
        brandForm.footerText?.trim() ||
        `© ${new Date().getFullYear()} ${resolvedAppName}. All rights reserved.`
      ).slice(0, 200);
      const resolvedLogo = isRenderableImageSrc(brandForm.logoUrl)
        ? brandForm.logoUrl?.trim() || ''
        : '';
      const resolvedFavicon = isRenderableImageSrc(brandForm.faviconUrl)
        ? brandForm.faviconUrl?.trim() || ''
        : '';
      const resolvedCurrency = (metaForm.currency || selectedTenant.currency || 'INR')
        .trim()
        .slice(0, 3)
        .toUpperCase();
      const resolvedTimezone =
        (metaForm.timezone || selectedTenant.timezone || 'Asia/Kolkata').trim() ||
        'Asia/Kolkata';

      const selectedPlan = plans.find((p) => p.id === planId);

      // Update plan & overrides first so backend entitlement checks allow custom domains / badge hiding
      await assignTenantSubscription(selectedTenant.id, {
        planId,
        planCode: selectedPlan?.code,
        status: SubscriptionStatus.ACTIVE,
        overrides: {
          featureFlags: {
            customDomainEnabled: allowCustomDomainOverride,
            hidePlatformBadgeAllowed: allowHideBadgeOverride,
          },
        },
      });

      const cleanOrgProfile: Partial<IOrganizationProfile> = {
        legalName: resolvedLegalName,
        officialEmail: resolvedEmail,
        supportPhone: resolvedPhone,
        registrationCode: (orgForm.registrationCode || '').trim(),
        affiliationCode: (orgForm.affiliationCode || '').trim(),
        signatoryName: (orgForm.signatoryName || '').trim(),
        signatoryTitle: (orgForm.signatoryTitle || '').trim(),
        address: {
          line1: (orgForm.address?.line1 || '').trim(),
          line2: (orgForm.address?.line2 || '').trim(),
          city: (orgForm.address?.city || '').trim(),
          state: (orgForm.address?.state || '').trim(),
          postalCode: (orgForm.address?.postalCode || '').trim(),
          country: (orgForm.address?.country || '').trim(),
        },
        customVisibleFields: nextCustomFields,
      };

      const cleanBranding: Partial<IWhiteLabelBranding> = {
        enabled: Boolean(brandForm.enabled),
        appName: resolvedAppName,
        tagline: resolvedTagline,
        customDomain: (brandForm.customDomain || '').trim().toLowerCase(),
        domainVerified: Boolean(brandForm.domainVerified),
        cnameTarget: brandForm.cnameTarget || undefined,
        verificationToken: brandForm.verificationToken || undefined,
        sslStatus: brandForm.sslStatus || undefined,
        verifiedAt: brandForm.verifiedAt || undefined,
        logoUrl: resolvedLogo,
        faviconUrl: resolvedFavicon,
        primaryColor: brandForm.primaryColor || '#4F46E5',
        secondaryColor: brandForm.secondaryColor || '#0F172A',
        welcomeHeadline: (
          brandForm.welcomeHeadline?.trim() || `Welcome to ${resolvedAppName}`
        ).slice(0, 160),
        welcomeDescription: (
          brandForm.welcomeDescription?.trim() ||
          `Official workspace and client portal for ${resolvedLegalName}.`
        ).slice(0, 400),
        supportEmail: resolvedEmail,
        supportPhone: resolvedPhone,
        legalName: resolvedLegalName,
        footerText: resolvedFooter,
        terminology: {
          customerLabel: (brandForm.terminology?.customerLabel || 'Customer').slice(0, 40),
          staffLabel: (brandForm.terminology?.staffLabel || 'Member').slice(0, 40),
          workspaceLabel: (brandForm.terminology?.workspaceLabel || 'Portal').slice(0, 40),
        },
        hidePlatformBadge: allowHideBadgeOverride ? Boolean(brandForm.hidePlatformBadge) : false,
        customVisibleFields: nextCustomFields,
        ...(brandForm.loginExperience ? { loginExperience: brandForm.loginExperience } : {}),
      };

      await updateTenantWhiteLabelById(selectedTenant.id, {
        name: resolvedDisplayName,
        website: safeWebsite,
        taxIdentifier: (orgForm.registrationCode || '').trim(),
        currency: resolvedCurrency,
        timezone: resolvedTimezone,
        organizationProfile: cleanOrgProfile,
        branding: cleanBranding,
      });

      hydratedTenantIdRef.current = '';
      await fetchRemoteTenants();
      setSavedNotice(
        `Saved & published all white-label settings, organization details, logo/favicon, and plan gates for ${resolvedDisplayName}.`
      );
      setTimeout(() => setSavedNotice(null), 5000);
    } catch (err: any) {
      setErrorNotice(err?.message || 'Unable to save white-label configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyDomain = async () => {
    if (!selectedTenant) return;
    setErrorNotice(null);
    const clean = brandForm.customDomain.trim().toLowerCase();
    if (!clean || !/^(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(clean)) {
      setErrorNotice('Enter a valid custom domain hostname (e.g. campus.nalandacollege.edu).');
      return;
    }
    setVerifying(true);
    try {
      const res = await verifyTenantCustomDomainById(selectedTenant.id, clean);
      if (!res.verified) {
        setErrorNotice(res.error || 'DNS verification failed.');
        return;
      }
      setBrandForm((prev) => ({
        ...prev,
        customDomain: clean,
        domainVerified: true,
        sslStatus: 'active',
      }));
      await fetchRemoteTenants();
      setSavedNotice(`Verified domain '${clean}' for ${selectedTenant.name} (${res.verifiedVia}).`);
      setTimeout(() => setSavedNotice(null), 4000);
    } finally {
      setVerifying(false);
    }
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'faviconUrl'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedTenant) return;
    setErrorNotice(null);
    setUploadingField(field);
    try {
      const dataUrl = await processImageUpload(file, {
        maxDimension: field === 'faviconUrl' ? 128 : 480,
      });
      setBrandForm((p) => ({ ...p, [field]: dataUrl }));
      if (field === 'logoUrl') setBrokenLogo(false);
      else setBrokenFavicon(false);

      if (isLiveSession) {
        await updateTenantWhiteLabelById(selectedTenant.id, {
          branding: { [field]: dataUrl },
        });
        setRemoteTenants((prev) =>
          prev.map((t) =>
            t.id === selectedTenant.id
              ? {
                  ...t,
                  ...(field === 'logoUrl' ? { logoUrl: dataUrl } : {}),
                  branding: {
                    ...(t.branding || brandForm),
                    [field]: dataUrl,
                  },
                }
              : t
          )
        );
      }
      setSavedNotice(
        `${field === 'logoUrl' ? 'Brand Logo' : 'Browser Favicon'} uploaded and synced for ${selectedTenant.name}.`
      );
      setTimeout(() => setSavedNotice(null), 3500);
    } catch (err: any) {
      setErrorNotice(err?.message || 'Unable to upload selected image.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleAddField = () => {
    if (!newLabel.trim() || !newValue.trim()) {
      setErrorNotice('Enter both label and value for the custom visible field.');
      return;
    }
    const key = newLabel
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const field: ICustomBrandField = {
      id: `cf-sa-${Date.now()}`,
      key: key || `custom_${customFields.length + 1}`,
      label: newLabel.trim(),
      value: newValue.trim(),
      fieldType: newType,
      visibilityScopes: newScopes.length > 0 ? newScopes : ['login', 'portal'],
      sortOrder: customFields.length + 1,
      isActive: true,
    };
    setCustomFields((prev) => [...prev, field]);
    setNewLabel('');
    setNewValue('');
  };

  const copyRecord = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const primaryContrast = getContrastTextColor(brandForm.primaryColor);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Super Admin White-Label, Domain & Identity Control Center
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure custom domains, DNS verification, organization addresses, logos, custom visible fields & subscription overrides per tenant.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-mono border ${
              socketConnected
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : isLiveSession
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-indigo-400'
              }`}
            />
            {socketConnected ? 'LIVE SOCKET STREAM' : isLiveSession ? 'API SYNCED' : 'DEMO PREVIEW'}
          </span>
          <button
            type="button"
            onClick={fetchRemoteTenants}
            title="Refresh tenants from API"
            className="p-2 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingTenants ? 'animate-spin' : ''}`} />
          </button>
          {brandForm.customDomain && (
            <Link
              href={`/login?domain=${encodeURIComponent(brandForm.customDomain)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
              <span>Preview Branded Login</span>
            </Link>
          )}
          {brandForm.customDomain && brandForm.domainVerified && (
            <a
              href={`https://${brandForm.customDomain}/login`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-300 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Live Domain</span>
            </a>
          )}
          <Link
            href="/super-admin/subscriptions"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
            <span>Manage Plan Catalog</span>
          </Link>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {errorNotice && (
        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Tenant Directory Picker */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Select Tenant ({filteredTenants.length})
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={tenantSearch}
                onChange={(e) => setTenantSearch(e.target.value)}
                placeholder="Search organization or domain..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
              {filteredTenants.map((t) => {
                const isSelected = t.id === selectedTenant?.id;
                const ind = INDUSTRY_REGISTRY[t.industry];
                const b = resolveTenantBranding(t);
                const ent = resolveTenantEntitlements(
                  { subscription: tenantAssignments[t.id] || t.subscription, settings: t.settings },
                  null,
                  plans
                );
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTenantId(t.id)}
                    className={`w-full text-left p-3 rounded-2xl border transition space-y-1.5 ${
                      isSelected
                        ? 'bg-indigo-600/15 border-indigo-500 shadow-md'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-white truncate">{t.name}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-indigo-300 shrink-0">
                        {ent.planCode}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between">
                      <span className="truncate">{ind?.name || t.industry}</span>
                      <span
                        className={`text-[10px] font-mono ${
                          b.domainVerified ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {b.domainVerified ? 'Verified' : 'Pending DNS'}
                      </span>
                    </div>
                    {b.customDomain && (
                      <div className="text-[10px] font-mono text-slate-500 truncate">
                        {b.customDomain}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Form: Complete Super Admin White-Label Studio */}
        {selectedTenant && (
          <form onSubmit={handleSaveAll} className="lg:col-span-8 space-y-6 text-xs">
            {/* 1. Custom Domain, DNS & Plan Gate Assignment */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-sm font-bold text-white">
                    Custom Domain & Plan Entitlements — {selectedTenant.name}
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    brandForm.domainVerified
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {brandForm.domainVerified ? 'DNS Verified (SSL Active)' : 'DNS Pending Verification'}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={brandForm.customDomain}
                  onChange={(e) =>
                    setBrandForm((p) => ({
                      ...p,
                      customDomain: e.target.value.toLowerCase(),
                      domainVerified: false,
                    }))
                  }
                  placeholder="campus.nalandacollege.edu"
                  className="flex-1 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                />
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleVerifyDomain}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold shrink-0 transition"
                >
                  {verifying ? 'Verifying DNS...' : 'Verify DNS Now'}
                </button>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 divide-y divide-slate-800">
                {[
                  {
                    type: 'A',
                    host: brandForm.customDomain || 'portal.client.com',
                    val: '82.29.167.230',
                  },
                  {
                    type: 'CNAME',
                    host: brandForm.customDomain || 'portal.client.com',
                    val:
                      !brandForm.cnameTarget || brandForm.cnameTarget === 'cname.businessos.io'
                        ? 'app.barinatech.online'
                        : brandForm.cnameTarget,
                  },
                  {
                    type: 'TXT',
                    host: `_businessos-verify.${brandForm.customDomain || 'portal.client.com'}`,
                    val: brandForm.verificationToken || `bos-verify=${selectedTenant.slug}`,
                  },
                ].map((rec) => (
                  <div key={rec.type} className="px-4 py-2 flex items-center justify-between gap-2 font-mono text-[11px]">
                    <div className="truncate">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 mr-2 font-bold">
                        {rec.type}
                      </span>
                      <span className="text-slate-300">{rec.host}</span>
                      <span className="text-slate-500 mx-1.5">→</span>
                      <span className="text-indigo-400">{rec.val}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyRecord(rec.type, rec.val)}
                      className="text-slate-400 hover:text-white inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedKey === rec.type ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === rec.type ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="text-slate-400 block mb-1">Subscription Plan</label>
                  <select
                    value={planId}
                    onChange={(e) => {
                      const matched = plans.find((p) => p.id === e.target.value);
                      setPlanId(e.target.value);
                      if (matched) {
                        setAllowCustomDomainOverride(matched.featureFlags.customDomainEnabled);
                        setAllowHideBadgeOverride(matched.featureFlags.hidePlatformBadgeAllowed);
                      }
                    }}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (${p.priceMonthly}/mo)
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowCustomDomainOverride}
                    onChange={(e) => setAllowCustomDomainOverride(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-indigo-500"
                  />
                  <span>Unlock Custom Domain</span>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowHideBadgeOverride}
                    onChange={(e) => setAllowHideBadgeOverride(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-indigo-500"
                  />
                  <span>Allow Hide Platform Badge</span>
                </label>
              </div>
            </div>

            {/* 2. Complete Title, Legal Name, Mail, Phone & Address */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Building2 className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold text-white">
                  Full Organization Details, Contact Mail & Address
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Portal App Title (Max 28)</label>
                  <input
                    type="text"
                    maxLength={28}
                    value={brandForm.appName}
                    onChange={(e) => setBrandForm((p) => ({ ...p, appName: e.target.value }))}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Legal / Official Name</label>
                  <input
                    type="text"
                    value={orgForm.legalName || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOrgForm((p) => ({ ...p, legalName: val }));
                      setMetaForm((m) => ({ ...m, name: val || m.name }));
                      setBrandForm((b) => ({ ...b, legalName: val }));
                    }}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Official Email / Support Email</label>
                  <input
                    type="email"
                    value={orgForm.officialEmail ?? brandForm.supportEmail ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOrgForm((p) => ({ ...p, officialEmail: val }));
                      setBrandForm((b) => ({ ...b, supportEmail: val }));
                    }}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Official Phone / Helpline</label>
                  <input
                    type="text"
                    value={orgForm.supportPhone || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOrgForm((p) => ({ ...p, supportPhone: val }));
                      setBrandForm((b) => ({ ...b, supportPhone: val }));
                    }}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Tax ID / GSTIN / Registration</label>
                  <input
                    type="text"
                    value={orgForm.registrationCode || ''}
                    onChange={(e) =>
                      setOrgForm((p) => ({ ...p, registrationCode: e.target.value }))
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Affiliation / Accreditation No.</label>
                  <input
                    type="text"
                    value={orgForm.affiliationCode || ''}
                    onChange={(e) =>
                      setOrgForm((p) => ({ ...p, affiliationCode: e.target.value }))
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>

                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="sm:col-span-2 flex items-center gap-1.5 text-slate-300 font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-rose-400" />
                    <span>Registered Street & Campus Address</span>
                  </div>
                  <input
                    type="text"
                    placeholder="Address Line 1"
                    value={orgForm.address?.line1 || ''}
                    onChange={(e) =>
                      setOrgForm((p) => ({
                        ...p,
                        address: { ...(p.address || {}), line1: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Address Line 2 / Locality"
                    value={orgForm.address?.line2 || ''}
                    onChange={(e) =>
                      setOrgForm((p) => ({
                        ...p,
                        address: { ...(p.address || {}), line2: e.target.value },
                      }))
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="City"
                      value={orgForm.address?.city || ''}
                      onChange={(e) =>
                        setOrgForm((p) => ({
                          ...p,
                          address: { ...(p.address || {}), city: e.target.value },
                        }))
                      }
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                    <input
                      type="text"
                      placeholder="State"
                      value={orgForm.address?.state || ''}
                      onChange={(e) =>
                        setOrgForm((p) => ({
                          ...p,
                          address: { ...(p.address || {}), state: e.target.value },
                        }))
                      }
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Postal Code"
                      value={orgForm.address?.postalCode || ''}
                      onChange={(e) =>
                        setOrgForm((p) => ({
                          ...p,
                          address: { ...(p.address || {}), postalCode: e.target.value },
                        }))
                      }
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                    <input
                      type="text"
                      placeholder="Country"
                      value={orgForm.address?.country || ''}
                      onChange={(e) =>
                        setOrgForm((p) => ({
                          ...p,
                          address: { ...(p.address || {}), country: e.target.value },
                        }))
                      }
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Theme Colors, Logo/Favicon & Portal Copy */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-blue-400" />
                  <h2 className="text-sm font-bold text-white">Logo, Favicon, Theme & Copy</h2>
                </div>
                <label className="inline-flex items-center gap-2 text-slate-200 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={brandForm.enabled}
                    onChange={(e) => setBrandForm((p) => ({ ...p, enabled: e.target.checked }))}
                    className="rounded bg-slate-950 border-slate-700 text-indigo-500"
                  />
                  <span>White-Label Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center gap-3">
                    <div
                      style={{ backgroundColor: brandForm.primaryColor, color: primaryContrast }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold overflow-hidden shrink-0"
                    >
                      {isRenderableImageSrc(brandForm.logoUrl) && !brokenLogo ? (
                        <img
                          src={brandForm.logoUrl!.trim()}
                          alt="Logo"
                          onError={() => setBrokenLogo(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        brandForm.appName.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 relative flex items-center">
                      <input
                        type="text"
                        name="wl_brand_logo_src"
                        autoComplete="new-password"
                        data-lpignore="true"
                        value={isRenderableImageSrc(brandForm.logoUrl) ? brandForm.logoUrl || '' : ''}
                        onChange={(e) => {
                          setBrokenLogo(false);
                          setBrandForm((p) => ({ ...p, logoUrl: e.target.value }));
                        }}
                        placeholder="https://... or upload logo"
                        className="w-full p-2 pr-8 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                      {brandForm.logoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setBrokenLogo(false);
                            setBrandForm((p) => ({ ...p, logoUrl: '' }));
                          }}
                          title="Clear logo"
                          className="absolute right-2 text-slate-400 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{uploadingField === 'logoUrl' ? 'Uploading Logo...' : 'Upload Brand Logo (up to 5 MB)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'logoUrl')}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                      {isRenderableImageSrc(brandForm.faviconUrl) && !brokenFavicon ? (
                        <img
                          src={brandForm.faviconUrl!.trim()}
                          alt="Favicon"
                          onError={() => setBrokenFavicon(true)}
                          className="w-6 h-6 object-contain"
                        />
                      ) : (
                        <Globe className="w-4 h-4 text-slate-500" />
                      )}
                    </div>
                    <div className="flex-1 relative flex items-center">
                      <input
                        type="text"
                        name="wl_brand_favicon_src"
                        autoComplete="new-password"
                        data-lpignore="true"
                        value={isRenderableImageSrc(brandForm.faviconUrl) ? brandForm.faviconUrl || '' : ''}
                        onChange={(e) => {
                          setBrokenFavicon(false);
                          setBrandForm((p) => ({ ...p, faviconUrl: e.target.value }));
                        }}
                        placeholder="https://... or upload favicon"
                        className="w-full p-2 pr-8 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                      {brandForm.faviconUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setBrokenFavicon(false);
                            setBrandForm((p) => ({ ...p, faviconUrl: '' }));
                          }}
                          title="Clear favicon"
                          className="absolute right-2 text-slate-400 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{uploadingField === 'faviconUrl' ? 'Uploading Favicon...' : 'Upload Favicon (up to 5 MB)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'faviconUrl')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {WEB_BRAND_PRESETS.map((preset) => (
                  <button
                    key={preset.primary}
                    type="button"
                    onClick={() =>
                      setBrandForm((p) => ({
                        ...p,
                        primaryColor: preset.primary,
                        secondaryColor: preset.secondary,
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950 border border-slate-800 text-slate-200 hover:border-indigo-500"
                  >
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: preset.primary }} />
                    <span>{preset.name}</span>
                  </button>
                ))}
                <input
                  type="color"
                  value={brandForm.primaryColor}
                  onChange={(e) => setBrandForm((p) => ({ ...p, primaryColor: e.target.value }))}
                  className="w-8 h-8 rounded border border-slate-700 bg-slate-950 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={brandForm.tagline}
                  onChange={(e) => setBrandForm((p) => ({ ...p, tagline: e.target.value }))}
                  placeholder="Header Tagline"
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
                <input
                  type="text"
                  value={brandForm.footerText}
                  onChange={(e) => setBrandForm((p) => ({ ...p, footerText: e.target.value }))}
                  placeholder="Footer Notice"
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <label
                className={`inline-flex items-center gap-2 font-semibold ${
                  allowHideBadgeOverride ? 'text-slate-200 cursor-pointer' : 'text-slate-500 cursor-not-allowed'
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!allowHideBadgeOverride}
                  checked={allowHideBadgeOverride ? Boolean(brandForm.hidePlatformBadge) : false}
                  onChange={(e) =>
                    setBrandForm((p) => ({ ...p, hidePlatformBadge: e.target.checked }))
                  }
                  className="rounded bg-slate-950 border-slate-700 text-indigo-500 disabled:opacity-40"
                />
                <span>
                  Hide &quot;Powered by BusinessOS&quot; badge across this organization&apos;s portals & login
                </span>
              </label>
            </div>

            {/* 4. Custom Visible Fields Builder */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-violet-400" />
                  <h2 className="text-sm font-bold text-white">
                    Custom Visible Organization Fields ({customFields.length})
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label (e.g. NAAC Grade)"
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
                <input
                  type="text"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  placeholder="Value (e.g. A++ Accredited)"
                  className="sm:col-span-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
                <div className="flex gap-2">
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="badge">Badge</option>
                    <option value="text">Text</option>
                    <option value="link">Link</option>
                    <option value="date">Date</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddField}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {SCOPE_OPTIONS.map((opt) => {
                  const active = newScopes.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        setNewScopes((prev) =>
                          prev.includes(opt.key)
                            ? prev.filter((k) => k !== opt.key)
                            : [...prev, opt.key]
                        )
                      }
                      className={`px-2 py-0.5 rounded-full border font-semibold ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-slate-950 text-slate-400 border-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {customFields.length > 0 && (
                <div className="divide-y divide-slate-800 border border-slate-800 rounded-2xl overflow-hidden">
                  {customFields.map((cf) => (
                    <div key={cf.id} className="p-3 bg-slate-950/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-white">{cf.label}:</span>{' '}
                          <span className="font-mono text-indigo-300">{cf.value}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setCustomFields((prev) => prev.filter((item) => item.id !== cf.id))
                          }
                          className="text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {SCOPE_OPTIONS.map((opt) => {
                          const on = cf.visibilityScopes.includes(opt.key);
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() =>
                                setCustomFields((prev) =>
                                  prev.map((item) =>
                                    item.id === cf.id
                                      ? {
                                          ...item,
                                          visibilityScopes: on
                                            ? item.visibilityScopes.filter((s) => s !== opt.key)
                                            : [...item.visibilityScopes, opt.key],
                                        }
                                      : item
                                  )
                                )
                              }
                              className={`text-[10px] px-2 py-0.5 rounded border font-semibold ${
                                on
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : 'bg-slate-900 text-slate-500 border-slate-800'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {savedNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{savedNotice}</span>
              </div>
            )}

            {errorNotice && (
              <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorNotice}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold shadow-lg transition inline-flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {saving
                    ? `Publishing Settings for ${selectedTenant.name}...`
                    : `Save & Publish All White-Label Settings for ${selectedTenant.name}`}
                </span>
              </button>
            </div>
          </form>
        )}

        {!selectedTenant && (
          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center space-y-3 flex flex-col items-center justify-center">
            <Globe className="w-8 h-8 text-indigo-400" />
            <div className="text-sm font-bold text-white">No Companies Provisioned Yet</div>
            <p className="text-xs text-slate-400 max-w-md">
              Create your first company using <strong>+ Create Company</strong> in the top bar or Companies Directory to configure white-label domains, logos, and branding.
            </p>
            <Link
              href="/super-admin/tenants?create=1"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              + Create Company
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SuperAdminWhiteLabelPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-xs text-slate-400">
          Loading Super Admin White-Label Console...
        </div>
      }
    >
      <SuperAdminWhiteLabelInner />
    </Suspense>
  );
}
