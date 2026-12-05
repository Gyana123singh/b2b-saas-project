'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Settings,
  MapPin,
  CheckCircle2,
  Globe,
  Palette,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  Type,
  Eye,
  Lock,
  Plus,
  Trash2,
  Building2,
  Tag,
} from 'lucide-react';
import {
  CustomBrandFieldScope,
  DEFAULT_SUBSCRIPTION_PLANS,
  ICustomBrandField,
  IOrganizationProfile,
  IWhiteLabelBranding,
  resolveTenantEntitlements,
  WhiteLabelBrandingSchema,
} from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { useSubscriptionStore } from '@/store/subscription-store';
import {
  getContrastTextColor,
  getRelativeLuminance,
  resolveTenantBranding,
  WEB_BRAND_PRESETS,
} from '@/lib/white-label';
import { CustomVisibleFieldsBar } from '@/components/branding/CustomVisibleFieldsBar';
import { TenantLetterhead } from '@/components/branding/TenantLetterhead';
import { LoginStudioSection } from '@/components/branding/LoginStudioSection';
import TimetableSettingsRemindersView from '@/components/timetable/TimetableSettingsRemindersView';

const SCOPE_OPTIONS: { key: CustomBrandFieldScope; label: string }[] = [
  { key: 'login', label: 'Login Screen' },
  { key: 'sidebar', label: 'Sidebar' },
  { key: 'portal', label: 'Portal' },
  { key: 'receipt', label: 'Receipts / Invoices' },
  { key: 'gate_pass', label: 'Gate Pass / Tokens' },
  { key: 'email', label: 'Emails' },
  { key: 'mobile', label: 'Mobile App' },
];

export default function SettingsPage() {
  const {
    activeTenant,
    hydrateBranding,
    updateTenantBranding,
    updateOrganizationProfile,
    verifyCustomDomain,
    resetTenantBranding,
  } = useAuthStore();
  const { plans, hydrate: hydratePlans } = useSubscriptionStore();

  const [tab, setTab] = useState<'WORKSPACE' | 'BRANDING' | 'LOGIN_PAGE' | 'ACADEMIC_TIMETABLE'>('BRANDING');
  const [branches, setBranches] = useState([
    { id: 'BR-1', name: 'HQ - Main Branch', code: 'HQ', isMain: true, address: 'Ocean Drive, Sector 4' },
    { id: 'BR-2', name: 'West Branch Office', code: 'WST', isMain: false, address: 'Westside Commerce Blvd' },
    { id: 'BR-3', name: 'Central Administrative Block', code: 'CAB', isMain: false, address: 'Knowledge Park Ring Road' },
  ]);

  const resolvedBranding = resolveTenantBranding(activeTenant);
  const entitlements =
    activeTenant?.entitlements ||
    resolveTenantEntitlements(activeTenant, null, plans || DEFAULT_SUBSCRIPTION_PLANS);
  const currentPlan =
    plans.find((p) => p.id === entitlements.planId || p.code === entitlements.planCode) ||
    DEFAULT_SUBSCRIPTION_PLANS[0];

  const [form, setForm] = useState<IWhiteLabelBranding>(resolvedBranding);
  const [orgForm, setOrgForm] = useState<IOrganizationProfile>({
    legalName: activeTenant?.organizationProfile?.legalName || activeTenant?.name || '',
    officialEmail: activeTenant?.organizationProfile?.officialEmail || resolvedBranding.supportEmail,
    supportPhone: activeTenant?.organizationProfile?.supportPhone || resolvedBranding.supportPhone || '',
    registrationCode: activeTenant?.organizationProfile?.registrationCode || activeTenant?.taxIdentifier || '',
    affiliationCode: activeTenant?.organizationProfile?.affiliationCode || '',
    signatoryName: activeTenant?.organizationProfile?.signatoryName || '',
    signatoryTitle: activeTenant?.organizationProfile?.signatoryTitle || '',
    address: {
      line1: activeTenant?.organizationProfile?.address?.line1 || '',
      line2: activeTenant?.organizationProfile?.address?.line2 || '',
      city: activeTenant?.organizationProfile?.address?.city || '',
      state: activeTenant?.organizationProfile?.address?.state || '',
      postalCode: activeTenant?.organizationProfile?.address?.postalCode || '',
      country: activeTenant?.organizationProfile?.address?.country || '',
    },
  });
  const [tenantMeta, setTenantMeta] = useState({
    name: activeTenant?.name || '',
    website: activeTenant?.website || '',
    currency: activeTenant?.currency || 'USD',
    timezone: activeTenant?.timezone || 'UTC',
  });

  const [customFields, setCustomFields] = useState<ICustomBrandField[]>(
    resolvedBranding.customVisibleFields || []
  );
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'link' | 'badge' | 'date'>('badge');
  const [newFieldScopes, setNewFieldScopes] = useState<CustomBrandFieldScope[]>([
    'login',
    'portal',
    'receipt',
    'gate_pass',
    'mobile',
  ]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    hydratePlans();
    hydrateBranding();
  }, [hydratePlans, hydrateBranding]);

  useEffect(() => {
    const nextBrand = resolveTenantBranding(activeTenant);
    setForm(nextBrand);
    setCustomFields(
      nextBrand.customVisibleFields ||
        activeTenant?.organizationProfile?.customVisibleFields ||
        []
    );
    setOrgForm({
      legalName: activeTenant?.organizationProfile?.legalName || activeTenant?.name || '',
      officialEmail: activeTenant?.organizationProfile?.officialEmail || nextBrand.supportEmail,
      supportPhone: activeTenant?.organizationProfile?.supportPhone || nextBrand.supportPhone || '',
      registrationCode:
        activeTenant?.organizationProfile?.registrationCode || activeTenant?.taxIdentifier || '',
      affiliationCode: activeTenant?.organizationProfile?.affiliationCode || '',
      signatoryName: activeTenant?.organizationProfile?.signatoryName || '',
      signatoryTitle: activeTenant?.organizationProfile?.signatoryTitle || '',
      address: {
        line1: activeTenant?.organizationProfile?.address?.line1 || '',
        line2: activeTenant?.organizationProfile?.address?.line2 || '',
        city: activeTenant?.organizationProfile?.address?.city || '',
        state: activeTenant?.organizationProfile?.address?.state || '',
        postalCode: activeTenant?.organizationProfile?.address?.postalCode || '',
        country: activeTenant?.organizationProfile?.address?.country || '',
      },
    });
    setTenantMeta({
      name: activeTenant?.name || '',
      website: activeTenant?.website || '',
      currency: activeTenant?.currency || 'USD',
      timezone: activeTenant?.timezone || 'UTC',
    });
    setErrors({});
  }, [activeTenant]);

  const primaryContrast = getContrastTextColor(form.primaryColor);
  const lowContrastWarn = getRelativeLuminance(form.primaryColor) > 0.65;

  const canCustomDomain = entitlements.featureFlags.customDomainEnabled;
  const canHideBadge = entitlements.featureFlags.hidePlatformBadgeAllowed;
  const canCustomFields = entitlements.featureFlags.customBrandFieldsEnabled;
  const canCustomizeLogin = Boolean(entitlements.featureFlags.loginCustomizationEnabled);
  const maxCustomFields = entitlements.quotas.maxCustomBrandFields;

  const showNotice = (msg: string) => {
    setErrorBanner(null);
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 3200);
  };

  const handleSaveBranding = async () => {
    setErrorBanner(null);
    const payload: IWhiteLabelBranding = {
      ...form,
      hidePlatformBadge: canHideBadge ? Boolean(form.hidePlatformBadge) : false,
      customVisibleFields: customFields,
      loginExperience: canCustomizeLogin ? form.loginExperience : undefined,
    };
    const parsed = WhiteLabelBrandingSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.');
        nextErr[key] = issue.message;
      }
      setErrors(nextErr);
      return;
    }
    setErrors({});
    await updateTenantBranding({
      ...parsed.data,
      legalName: orgForm.legalName || parsed.data.appName,
      supportPhone: orgForm.supportPhone,
      customVisibleFields: customFields,
    });
    await updateOrganizationProfile(
      {
        ...orgForm,
        customVisibleFields: customFields,
      },
      tenantMeta
    );
    showNotice('White-label branding, organization details, and custom visible fields published!');
  };

  const handleSaveWorkspaceProfile = async () => {
    setErrorBanner(null);
    await updateOrganizationProfile(
      {
        ...orgForm,
        customVisibleFields: customFields,
      },
      tenantMeta
    );
    showNotice('Organization legal profile, address, currency, and signatory details saved!');
  };

  const handleVerifyDomain = async () => {
    setErrorBanner(null);
    if (!canCustomDomain) {
      setErrorBanner(
        `Custom domains require Growth or Enterprise tier (active plan: ${entitlements.planName}).`
      );
      return;
    }
    const clean = form.customDomain.trim().toLowerCase();
    if (!clean || !/^(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(clean)) {
      setErrors((prev) => ({
        ...prev,
        customDomain: 'Enter a valid hostname like portal.yourbusiness.com before verifying DNS.',
      }));
      return;
    }
    setErrors((prev) => ({ ...prev, customDomain: '' }));
    const res = await verifyCustomDomain(clean);
    if (!res.verified) {
      setErrorBanner(res.error || 'DNS verification failed.');
      return;
    }
    setForm((prev) => ({ ...prev, customDomain: clean, domainVerified: true, sslStatus: 'active' }));
    showNotice(`Verified DNS CNAME/TXT mapping for ${clean} (${res.verifiedVia || 'active'})!`);
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'faviconUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setErrors((p) => ({ ...p, [field]: 'Please select a compact PNG/JPG/SVG under 512 KB.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((p) => ({ ...p, [field]: reader.result as string }));
        setErrors((p) => ({ ...p, [field]: '' }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddCustomField = () => {
    setErrorBanner(null);
    if (!canCustomFields) {
      setErrorBanner(`Custom visible fields are locked on ${entitlements.planName}.`);
      return;
    }
    if (customFields.length >= maxCustomFields) {
      setErrorBanner(
        `Plan quota reached: ${entitlements.planName} supports up to ${maxCustomFields} custom visible fields.`
      );
      return;
    }
    if (!newFieldLabel.trim() || !newFieldValue.trim()) {
      setErrorBanner('Enter both field label and visible value.');
      return;
    }

    const key = newFieldLabel
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

    const created: ICustomBrandField = {
      id: `cf-${Date.now()}`,
      key: key || `field_${customFields.length + 1}`,
      label: newFieldLabel.trim(),
      value: newFieldValue.trim(),
      fieldType: newFieldType,
      visibilityScopes: newFieldScopes.length > 0 ? newFieldScopes : ['portal'],
      sortOrder: customFields.length + 1,
      isActive: true,
    };

    const nextList = [...customFields, created];
    setCustomFields(nextList);
    setForm((prev) => ({ ...prev, customVisibleFields: nextList }));
    setNewFieldLabel('');
    setNewFieldValue('');
  };

  const toggleFieldScope = (fieldId: string, scope: CustomBrandFieldScope) => {
    const nextList = customFields.map((f) => {
      if (f.id !== fieldId) return f;
      const has = f.visibilityScopes.includes(scope);
      const nextScopes = has
        ? f.visibilityScopes.filter((s) => s !== scope)
        : [...f.visibilityScopes, scope];
      return { ...f, visibilityScopes: nextScopes };
    });
    setCustomFields(nextList);
    setForm((prev) => ({ ...prev, customVisibleFields: nextList }));
  };

  const removeCustomField = (fieldId: string) => {
    const nextList = customFields.filter((f) => f.id !== fieldId);
    setCustomFields(nextList);
    setForm((prev) => ({ ...prev, customVisibleFields: nextList }));
  };

  const copyRecord = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const previewTenant = activeTenant
    ? {
        ...activeTenant,
        name: tenantMeta.name || activeTenant.name,
        taxIdentifier: orgForm.registrationCode || activeTenant.taxIdentifier,
        branding: { ...form, customVisibleFields: customFields },
        organizationProfile: { ...orgForm, customVisibleFields: customFields },
      }
    : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div
            style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
            className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-md font-extrabold text-lg overflow-hidden shrink-0"
          >
            {form.logoUrl ? (
              <img src={form.logoUrl} alt={form.appName} className="w-full h-full object-cover" />
            ) : (
              <Settings className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">
                White-Label Studio & Organization Settings
              </h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {entitlements.planName}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure custom domain, complete institution address & contact details, custom visible fields, and portal branding.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setTab('BRANDING')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'BRANDING'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            White-Label, Domain & Custom Fields
          </button>
          <button
            onClick={() => setTab('LOGIN_PAGE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'LOGIN_PAGE'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Login Page Studio
          </button>
          <button
            onClick={() => setTab('WORKSPACE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'WORKSPACE'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Organization Address & Branches
          </button>
          <button
            onClick={() => setTab('ACADEMIC_TIMETABLE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'ACADEMIC_TIMETABLE'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Timetable Visibility & Reminders
          </button>
          {tab === 'BRANDING' ? (
            <button
              onClick={handleSaveBranding}
              style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition hover:opacity-95"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Publish Branding</span>
            </button>
          ) : tab === 'WORKSPACE' ? (
            <button
              onClick={handleSaveWorkspaceProfile}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save Organization Profile</span>
            </button>
          ) : null}
        </div>
      </div>

      {savedMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {errorBanner && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <Link
            href="/super-admin/subscriptions"
            className="text-[11px] font-bold px-3 py-1 rounded-lg bg-slate-900 text-white shrink-0"
          >
            Review Plans
          </Link>
        </div>
      )}

      {tab === 'ACADEMIC_TIMETABLE' ? (
        <TimetableSettingsRemindersView />
      ) : tab === 'BRANDING' ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Left 2 Columns */}
          <div className="xl:col-span-2 space-y-6">
            {/* 1. App Name, Enablement, Logo & Favicon */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Client Brand Identity, Logo & Favicon</h2>
                    <p className="text-[11px] text-slate-500">
                      Replaces default platform branding across login pages, browser tabs, receipts, gate passes & mobile apps.
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enabled}
                    onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>White-Label Active</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Branded App Title (2–28 chars)</label>
                  <input
                    type="text"
                    maxLength={28}
                    value={form.appName}
                    onChange={(e) => setForm((p) => ({ ...p, appName: e.target.value }))}
                    placeholder="e.g. Nalanda Campus Portal"
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                  {errors.appName && <p className="text-[11px] text-red-600 mt-1">{errors.appName}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Header / Portal Tagline</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={form.tagline}
                    onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                    placeholder="e.g. Campus Self-Service & Operations"
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                  {errors.tagline && <p className="text-[11px] text-red-600 mt-1">{errors.tagline}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Legal / Official Institution Name</label>
                  <input
                    type="text"
                    value={orgForm.legalName || ''}
                    onChange={(e) =>
                      setOrgForm((p) => ({ ...p, legalName: e.target.value }))
                    }
                    placeholder="Used on Fee Receipts & Official Letters"
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Support Phone Number</label>
                  <input
                    type="text"
                    value={orgForm.supportPhone || ''}
                    onChange={(e) =>
                      setOrgForm((p) => ({ ...p, supportPhone: e.target.value }))
                    }
                    placeholder="+91 80 4120 8899"
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="sm:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="font-semibold text-slate-600">Primary Brand Logo</div>
                    <div className="flex items-center gap-3">
                      <div
                        style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                        className="w-11 h-11 rounded-xl flex items-center justify-center font-bold overflow-hidden shrink-0 border border-slate-200"
                      >
                        {form.logoUrl ? (
                          <img src={form.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                          form.appName.slice(0, 1).toUpperCase() || 'B'
                        )}
                      </div>
                      <input
                        type="text"
                        value={form.logoUrl || ''}
                        onChange={(e) => setForm((p) => ({ ...p, logoUrl: e.target.value }))}
                        placeholder="https://cdn.client.com/logo.png"
                        className="flex-1 p-2 border border-slate-200 rounded-lg bg-white text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                        <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Upload Logo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, 'logoUrl')}
                          className="hidden"
                        />
                      </label>
                      {form.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, logoUrl: '' }))}
                          className="text-[11px] font-semibold text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="font-semibold text-slate-600">Browser Tab Favicon</div>
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-white flex items-center justify-center overflow-hidden shrink-0 border border-slate-200">
                        {form.faviconUrl ? (
                          <img src={form.faviconUrl} alt="Favicon" className="w-6 h-6 object-contain" />
                        ) : (
                          <Globe className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <input
                        type="text"
                        value={form.faviconUrl || ''}
                        onChange={(e) => setForm((p) => ({ ...p, faviconUrl: e.target.value }))}
                        placeholder="Optional custom favicon URL"
                        className="flex-1 p-2 border border-slate-200 rounded-lg bg-white text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                        <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Upload Favicon</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, 'faviconUrl')}
                          className="hidden"
                        />
                      </label>
                      {form.faviconUrl && (
                        <button
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, faviconUrl: '' }))}
                          className="text-[11px] font-semibold text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Plan-Gated Custom Domain & DNS Mapping */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-5 h-5 text-emerald-600" />
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">White-Label Custom Domain & SSL</h2>
                    <p className="text-[11px] text-slate-500">
                      Serve client login, student portal & issued tokens directly on your organization&apos;s domain.
                    </p>
                  </div>
                </div>
                {!canCustomDomain ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    Locked on {entitlements.planName}
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                      form.domainVerified
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {form.domainVerified ? 'DNS Verified (SSL Active)' : 'Pending DNS CNAME/TXT Check'}
                  </span>
                )}
              </div>

              {!canCustomDomain && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-3">
                  <span>
                    Custom domain mapping is disabled on <strong>{entitlements.planName}</strong>. Ask your Super Admin to upgrade your plan to Growth or Enterprise.
                  </span>
                  <Link href="/super-admin/tenants" className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-[11px] shrink-0">
                    Open Plan Console
                  </Link>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2 text-xs">
                <input
                  type="text"
                  disabled={!canCustomDomain}
                  value={form.customDomain}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      customDomain: e.target.value.toLowerCase(),
                      domainVerified: false,
                    }))
                  }
                  placeholder="portal.clientbusiness.com"
                  className="flex-1 p-2.5 border border-slate-200 rounded-xl font-mono disabled:bg-slate-100 disabled:text-slate-400"
                />
                <button
                  type="button"
                  disabled={!canCustomDomain}
                  onClick={handleVerifyDomain}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs transition shrink-0"
                >
                  Verify DNS Record
                </button>
                {form.customDomain && (
                  <Link
                    href={`/login?domain=${encodeURIComponent(form.customDomain)}`}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Preview Login</span>
                  </Link>
                )}
              </div>
              {errors.customDomain && <p className="text-[11px] text-red-600">{errors.customDomain}</p>}

              <div className="rounded-2xl border border-slate-200/80 overflow-hidden text-xs">
                <div className="bg-slate-50 px-4 py-2 font-bold text-slate-600 border-b border-slate-200/80">
                  Required DNS Records at Organization Registrar
                </div>
                <div className="divide-y divide-slate-100">
                  {[
                    {
                      type: 'CNAME',
                      host: form.customDomain || 'portal.domain.com',
                      value: form.cnameTarget || 'cname.businessos.io',
                    },
                    {
                      type: 'TXT',
                      host: `_businessos-verify.${form.customDomain || 'portal.domain.com'}`,
                      value: form.verificationToken || 'bos-verify=tenant',
                    },
                  ].map((rec) => (
                    <div
                      key={rec.type}
                      className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 font-mono">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[10px]">
                          {rec.type}
                        </span>
                        <span className="text-slate-700 truncate">{rec.host}</span>
                        <span className="text-slate-400">→</span>
                        <span className="text-indigo-700 font-semibold">{rec.value}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyRecord(rec.type, rec.value)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900"
                      >
                        {copiedKey === rec.type ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === rec.type ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Custom Visible Organization & Document Fields Builder */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <Tag className="w-5 h-5 text-violet-600" />
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Custom Visible Profile Fields (Tokens, Receipts, Login & Mobile)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Add organization-specific attributes (e.g., NAAC Grade, AISHE Code, GSTIN, 24x7 Helpline) and choose exactly where they display.
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                  {customFields.length} / {maxCustomFields} Used
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                <input
                  type="text"
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.target.value)}
                  placeholder="Label (e.g. NAAC Grade)"
                  className="p-2.5 border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  value={newFieldValue}
                  onChange={(e) => setNewFieldValue(e.target.value)}
                  placeholder="Value (e.g. A++ Accredited)"
                  className="sm:col-span-2 p-2.5 border border-slate-200 rounded-xl"
                />
                <div className="flex gap-2">
                  <select
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value as any)}
                    className="p-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="badge">Badge</option>
                    <option value="text">Text</option>
                    <option value="link">Link</option>
                    <option value="date">Date</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCustomField}
                    disabled={!canCustomFields || customFields.length >= maxCustomFields}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-semibold text-slate-500 mr-1">Default Visible Surfaces:</span>
                {SCOPE_OPTIONS.map((opt) => {
                  const selected = newFieldScopes.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        setNewFieldScopes((prev) =>
                          prev.includes(opt.key) ? prev.filter((k) => k !== opt.key) : [...prev, opt.key]
                        )
                      }
                      className={`px-2 py-0.5 rounded-full border font-semibold transition ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {customFields.length > 0 && (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {customFields.map((field) => (
                    <div key={field.id} className="p-3.5 bg-slate-50/60 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-slate-900">{field.label}:</span>
                          <span className="font-mono text-indigo-700 font-semibold">{field.value}</span>
                          <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 font-bold">
                            {field.fieldType}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeCustomField(field.id)}
                          className="p-1 text-slate-400 hover:text-red-600 transition"
                          title="Delete custom field"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {SCOPE_OPTIONS.map((opt) => {
                          const active = field.visibilityScopes.includes(opt.key);
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => toggleFieldScope(field.id, opt.key)}
                              className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold transition ${
                                active
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-white text-slate-400 border-slate-200'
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

            {/* 4. Theme Colors & Business Copy / Terminology */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <Palette className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Theme Palette & Business Copy</h2>
                  <p className="text-[11px] text-slate-500">
                    Accessible hex colors plus customizable welcome headlines, terminology nouns, and footer notices.
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <span className="block font-semibold text-slate-600">Primary Brand Color (Curated or Custom Hex)</span>
                <div className="flex flex-wrap gap-2">
                  {WEB_BRAND_PRESETS.map((preset) => {
                    const active = form.primaryColor.toLowerCase() === preset.primary.toLowerCase();
                    return (
                      <button
                        key={preset.primary}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            primaryColor: preset.primary,
                            secondaryColor: preset.secondary,
                          }))
                        }
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-bold transition ${
                          active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: preset.primary }} />
                        <span>{preset.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <label className="flex items-center gap-2">
                    <span className="font-semibold text-slate-600">Primary Hex:</span>
                    <input
                      type="color"
                      value={form.primaryColor}
                      onChange={(e) => setForm((p) => ({ ...p, primaryColor: e.target.value }))}
                      className="w-9 h-9 rounded-lg border border-slate-200 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={form.primaryColor}
                      onChange={(e) => setForm((p) => ({ ...p, primaryColor: e.target.value }))}
                      className="w-24 p-2 border border-slate-200 rounded-lg font-mono text-xs"
                    />
                  </label>
                  {lowContrastWarn && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Light shade — switching button text automatically to dark slate for WCAG readability
                    </span>
                  )}
                </div>
                {errors.primaryColor && <p className="text-[11px] text-red-600">{errors.primaryColor}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">Client Portal Welcome Headline</label>
                  <input
                    type="text"
                    value={form.welcomeHeadline}
                    onChange={(e) => setForm((p) => ({ ...p, welcomeHeadline: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                  {errors.welcomeHeadline && <p className="text-[11px] text-red-600 mt-1">{errors.welcomeHeadline}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">Business Welcome Message</label>
                  <textarea
                    rows={2}
                    value={form.welcomeDescription}
                    onChange={(e) => setForm((p) => ({ ...p, welcomeDescription: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                  {errors.welcomeDescription && (
                    <p className="text-[11px] text-red-600 mt-1">{errors.welcomeDescription}</p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={form.supportEmail}
                    onChange={(e) => setForm((p) => ({ ...p, supportEmail: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                  {errors.supportEmail && <p className="text-[11px] text-red-600 mt-1">{errors.supportEmail}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Footer / Receipt Notice</label>
                  <input
                    type="text"
                    value={form.footerText}
                    onChange={(e) => setForm((p) => ({ ...p, footerText: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                  {errors.footerText && <p className="text-[11px] text-red-600 mt-1">{errors.footerText}</p>}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Type className="w-4 h-4 text-slate-500" />
                  <span>Client Business Terminology Overrides</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Customer Noun</label>
                    <input
                      type="text"
                      maxLength={24}
                      value={form.terminology.customerLabel}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          terminology: { ...p.terminology, customerLabel: e.target.value },
                        }))
                      }
                      placeholder="Student / Patient / Client"
                      className="w-full p-2 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Staff Noun</label>
                    <input
                      type="text"
                      maxLength={24}
                      value={form.terminology.staffLabel}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          terminology: { ...p.terminology, staffLabel: e.target.value },
                        }))
                      }
                      placeholder="Educator / Physician"
                      className="w-full p-2 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Workspace Unit</label>
                    <input
                      type="text"
                      maxLength={24}
                      value={form.terminology.workspaceLabel}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          terminology: { ...p.terminology, workspaceLabel: e.target.value },
                        }))
                      }
                      placeholder="Campus / Clinic / Store"
                      className="w-full p-2 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <label
                  className={`inline-flex items-center gap-2 font-semibold pt-1 ${
                    canHideBadge ? 'text-slate-700 cursor-pointer' : 'text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!canHideBadge}
                    checked={canHideBadge ? Boolean(form.hidePlatformBadge) : false}
                    onChange={(e) => setForm((p) => ({ ...p, hidePlatformBadge: e.target.checked }))}
                    className="rounded border-slate-300 text-indigo-600 disabled:opacity-50"
                  />
                  <span>
                    Hide &quot;Powered by BusinessOS&quot; badge{' '}
                    {!canHideBadge && `(Requires Enterprise Plan — current: ${entitlements.planName})`}
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Live Branded Portal + Letterhead Preview */}
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4 sticky top-20">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Eye className="w-4 h-4 text-indigo-600" />
                  <span>Live Portal & Token Preview</span>
                </span>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                  {form.customDomain || 'default.businessos.io'}
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 shadow-sm">
                <div className="bg-slate-200/80 px-3 py-1.5 flex items-center gap-1.5 text-[10px] text-slate-600 font-mono">
                  <span className="w-2 h-2 rounded-full bg-red-400" />
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="ml-2 truncate">https://{form.customDomain || 'portal.businessos.io'}</span>
                </div>

                <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                      className="w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-sm overflow-hidden shrink-0"
                    >
                      {form.logoUrl ? (
                        <img src={form.logoUrl} alt={form.appName} className="w-full h-full object-cover" />
                      ) : (
                        form.appName.slice(0, 1).toUpperCase() || 'B'
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{form.appName}</div>
                      <div className="text-[10px] text-slate-500 truncate">{form.tagline}</div>
                    </div>
                  </div>
                  <span
                    style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0"
                  >
                    {form.terminology.customerLabel} Sign In
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900">{form.welcomeHeadline}</h3>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{form.welcomeDescription}</p>
                  <CustomVisibleFieldsBar scope="login" tenant={previewTenant} compact />
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <span className="text-slate-400">{form.terminology.workspaceLabel}</span>
                      <div className="font-bold text-slate-800 mt-0.5">{orgForm.legalName || form.appName}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <span className="text-slate-400">{form.terminology.staffLabel} Desk</span>
                      <div className="font-bold text-slate-800 mt-0.5 truncate">{form.supportEmail}</div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200/70 text-[10px] text-slate-400 flex items-center justify-between gap-2">
                    <span className="truncate">{form.footerText}</span>
                    {!(canHideBadge && form.hidePlatformBadge) && (
                      <span className="shrink-0">Powered by BusinessOS</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-600">Receipt / Gate-Pass Letterhead Preview</div>
                <TenantLetterhead
                  tenant={previewTenant}
                  documentTitle="Official Fee Receipt"
                  referenceNumber="RCP-2026-0041"
                  scope="receipt"
                  compact
                />
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleSaveBranding}
                  style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                  className="w-full py-2.5 rounded-xl text-xs font-bold shadow-sm transition hover:opacity-95"
                >
                  Save & Apply Live Everywhere
                </button>
                <Link
                  href="/portal"
                  className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Client Portal</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    resetTenantBranding();
                    showNotice('Reset white-label settings to industry default.');
                  }}
                  className="w-full py-2 rounded-xl text-slate-500 hover:text-red-600 text-[11px] font-semibold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Industry Default</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Workspace, Full Address & Subscription Plan Tab */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-sm">Complete Organization Identity & Address</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Workspace Display Name</label>
                <input
                  type="text"
                  value={tenantMeta.name}
                  onChange={(e) => setTenantMeta((p) => ({ ...p, name: e.target.value }))}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Legal Registered Name</label>
                <input
                  type="text"
                  value={orgForm.legalName || ''}
                  onChange={(e) => setOrgForm((p) => ({ ...p, legalName: e.target.value }))}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Official Contact Mail</label>
                <input
                  type="email"
                  value={orgForm.officialEmail || ''}
                  onChange={(e) => setOrgForm((p) => ({ ...p, officialEmail: e.target.value }))}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Official Support Phone</label>
                <input
                  type="text"
                  value={orgForm.supportPhone || ''}
                  onChange={(e) => setOrgForm((p) => ({ ...p, supportPhone: e.target.value }))}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Tax ID / GSTIN / VAT Registration</label>
                <input
                  type="text"
                  value={orgForm.registrationCode || ''}
                  onChange={(e) => setOrgForm((p) => ({ ...p, registrationCode: e.target.value }))}
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Affiliation / Accreditation Code</label>
                <input
                  type="text"
                  value={orgForm.affiliationCode || ''}
                  onChange={(e) => setOrgForm((p) => ({ ...p, affiliationCode: e.target.value }))}
                  placeholder="UGC / CBSE / NABH / RERA Code"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Address Line 1</label>
                <input
                  type="text"
                  value={orgForm.address?.line1 || ''}
                  onChange={(e) =>
                    setOrgForm((p) => ({ ...p, address: { ...(p.address || {}), line1: e.target.value } }))
                  }
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Address Line 2</label>
                <input
                  type="text"
                  value={orgForm.address?.line2 || ''}
                  onChange={(e) =>
                    setOrgForm((p) => ({ ...p, address: { ...(p.address || {}), line2: e.target.value } }))
                  }
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">City & State</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={orgForm.address?.city || ''}
                    onChange={(e) =>
                      setOrgForm((p) => ({ ...p, address: { ...(p.address || {}), city: e.target.value } }))
                    }
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={orgForm.address?.state || ''}
                    onChange={(e) =>
                      setOrgForm((p) => ({ ...p, address: { ...(p.address || {}), state: e.target.value } }))
                    }
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Postal Code & Country</label>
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
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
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
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Authorized Signatory Name</label>
                <input
                  type="text"
                  value={orgForm.signatoryName || ''}
                  onChange={(e) => setOrgForm((p) => ({ ...p, signatoryName: e.target.value }))}
                  placeholder="Principal / Bursar / Director"
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Signatory Designation</label>
                <input
                  type="text"
                  value={orgForm.signatoryTitle || ''}
                  onChange={(e) => setOrgForm((p) => ({ ...p, signatoryTitle: e.target.value }))}
                  placeholder="e.g. Registrar & Chief Warden"
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Operating Currency</label>
                <select
                  value={tenantMeta.currency}
                  onChange={(e) => setTenantMeta((p) => ({ ...p, currency: e.target.value }))}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="USD">USD ($) - US Dollar</option>
                  <option value="EUR">EUR (€) - Euro</option>
                  <option value="GBP">GBP (£) - British Pound</option>
                  <option value="INR">INR (₹) - Indian Rupee</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Timezone</label>
                <select
                  value={tenantMeta.timezone}
                  onChange={(e) => setTenantMeta((p) => ({ ...p, timezone: e.target.value }))}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="UTC">UTC (Universal Coordinated Time)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                </select>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <span>
                    Operating Branches ({branches.length} / {entitlements.quotas.maxBranches})
                  </span>
                </h3>
                <button
                  onClick={() => {
                    if (branches.length >= entitlements.quotas.maxBranches) {
                      setErrorBanner(
                        `Branch limit (${entitlements.quotas.maxBranches}) reached for plan ${entitlements.planName}.`
                      );
                      return;
                    }
                    const name = prompt('Enter new branch name:');
                    if (name) {
                      setBranches([
                        ...branches,
                        {
                          id: `BR-${branches.length + 1}`,
                          name,
                          code: name.substring(0, 3).toUpperCase(),
                          isMain: false,
                          address: orgForm.address?.city || 'New Location',
                        },
                      ]);
                    }
                  }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  + Add Branch
                </button>
              </div>

              <div className="space-y-3">
                {branches.map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900 text-xs">{b.name}</span>
                        {b.isMain && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                            Main HQ
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{b.address}</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-400">{b.code}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <h3 className="font-bold text-slate-900 text-sm">Assigned Subscription Plan</h3>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                  {entitlements.planCode}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div
                  style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                  className="p-4 rounded-2xl"
                >
                  <span className="text-[11px] opacity-80 uppercase font-semibold">
                    {entitlements.planName}
                  </span>
                  <p className="text-2xl font-extrabold mt-1">
                    {currentPlan.currency} {currentPlan.priceMonthly} / month
                  </p>
                  <p className="text-[11px] opacity-90 mt-1">{currentPlan.tagline}</p>
                </div>

                <div className="divide-y divide-slate-100 text-slate-600 pt-2">
                  <div className="py-2 flex justify-between">
                    <span>Allowed Modules:</span>
                    <span className="font-bold text-slate-900">
                      {entitlements.allowAllModules
                        ? 'All Industry Modules'
                        : `${entitlements.allowedModules.length} Modules`}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span>Custom Domain:</span>
                    <span className="font-bold text-slate-900">
                      {canCustomDomain ? form.customDomain || 'Unlocked' : 'Locked by Plan'}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span>Hide BusinessOS Badge:</span>
                    <span className="font-bold text-slate-900">
                      {canHideBadge ? 'Allowed' : 'Locked by Plan'}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span>Custom Visible Fields:</span>
                    <span className="font-bold text-slate-900">
                      {customFields.length} of {maxCustomFields} used
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span>Operating Branches:</span>
                    <span className="font-bold text-slate-900">
                      {branches.length} of {entitlements.quotas.maxBranches} used
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 mt-6">
              <button
                onClick={() => setTab('BRANDING')}
                className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold text-xs transition"
              >
                Configure White-Label Branding
              </button>
              <Link
                href="/super-admin/tenants"
                className="w-full py-2 rounded-xl bg-slate-900 text-white text-center font-bold text-xs block hover:bg-slate-800 transition"
              >
                Manage Plan in Super Admin
              </Link>
            </div>
          </div>
        </div>
      )}

      {tab === 'LOGIN_PAGE' && (
        <LoginStudioSection
          form={form}
          setForm={setForm}
          canCustomizeLogin={canCustomizeLogin}
          planName={entitlements.planName}
          tenantSlug={activeTenant?.slug}
          onSave={handleSaveBranding}
          copiedKey={copiedKey}
          onCopy={copyRecord}
        />
      )}
    </div>
  );
}
