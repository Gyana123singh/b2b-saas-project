'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  MapPin,
  RefreshCw,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CreateSuperAdminTenantSchema,
  DEFAULT_SUBSCRIPTION_PLANS,
  IndustryType,
  ITenant,
  SubscriptionStatus,
} from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { useAuthStore } from '@/store/auth-store';
import { useSubscriptionStore } from '@/store/subscription-store';
import { useIndustryBlueprintStore } from '@/store/industry-blueprint-store';

const CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR (₹) — Indian Rupee' },
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'AED', label: 'AED — UAE Dirham' },
  { code: 'SGD', label: 'SGD ($) — Singapore Dollar' },
  { code: 'AUD', label: 'AUD ($) — Australian Dollar' },
  { code: 'CAD', label: 'CAD ($) — Canadian Dollar' },
];

const TIMEZONE_OPTIONS = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (EST)' },
  { value: 'America/Chicago', label: 'America/Chicago (CST)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT)' },
];

const COMPANY_SIZE_OPTIONS = [
  { value: '1-10', label: '1–10 Employees' },
  { value: '11-50', label: '11–50 Employees' },
  { value: '50-250', label: '50–250 Employees' },
  { value: '250-1000', label: '250–1,000 Employees' },
  { value: '1000+', label: '1,000+ Employees' },
];

const HOSTNAME_REGEX = /^(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/;

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$!%';
  const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];
  const base = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    pick(lower),
    pick(digits),
  ];
  return base.join('');
}

export interface CreateCompanyModalProps {
  onClose: () => void;
  onCreated: (tenant: ITenant) => void;
  defaultIndustry?: IndustryType;
  defaultBlueprintCode?: string;
}

export function CreateCompanyModal({
  onClose,
  onCreated,
  defaultIndustry = IndustryType.REAL_ESTATE,
  defaultBlueprintCode,
}: CreateCompanyModalProps) {
  const provisionTenantOrganization = useAuthStore((s) => s.provisionTenantOrganization);
  const { plans: storePlans, hydrate: hydratePlans, fetchPlansFromApi } = useSubscriptionStore();
  const { customIndustries, hydrate: hydrateBlueprints } = useIndustryBlueprintStore();

  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    hydratePlans();
    hydrateBlueprints();
    fetchPlansFromApi();
  }, [hydratePlans, hydrateBlueprints, fetchPlansFromApi]);

  const plans = storePlans.length > 0 ? storePlans : DEFAULT_SUBSCRIPTION_PLANS;
  const builtInIndustries = useMemo(
    () => Object.values(INDUSTRY_REGISTRY).filter((i) => i.id !== IndustryType.CUSTOM),
    []
  );

  // Company Identity & Operations
  const [name, setName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [industrySelection, setIndustrySelection] = useState<string>(
    defaultBlueprintCode ? `bp:${defaultBlueprintCode.toUpperCase()}` : defaultIndustry
  );
  const [companySize, setCompanySize] = useState('50-250');
  const [currency, setCurrency] = useState(
    defaultIndustry === IndustryType.RESIDENTIAL_COLLEGE ? 'INR' : 'USD'
  );
  const [timezone, setTimezone] = useState(
    defaultIndustry === IndustryType.RESIDENTIAL_COLLEGE ? 'Asia/Kolkata' : 'UTC'
  );
  const [website, setWebsite] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  // Contact, Tax & Legal Registration
  const [officialEmail, setOfficialEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [taxIdentifier, setTaxIdentifier] = useState('');
  const [affiliationCode, setAffiliationCode] = useState('');
  const [signatoryName, setSignatoryName] = useState('');
  const [signatoryTitle, setSignatoryTitle] = useState('');

  // Registered Address & Headquarters Branch
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [branchName, setBranchName] = useState('Main Headquarters');
  const [branchCode, setBranchCode] = useState('HQ');

  // Primary Company Owner & Subscription Plan
  const [ownerFirstName, setOwnerFirstName] = useState('');
  const [ownerLastName, setOwnerLastName] = useState('');
  const [sameAsOfficialEmail, setSameAsOfficialEmail] = useState(true);
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [planId, setPlanId] = useState<string>(
    plans.find((p) => p.code === 'GROWTH')?.id || plans[0]?.id || 'plan-growth'
  );
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus>(
    SubscriptionStatus.ACTIVE
  );

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!plans.some((p) => p.id === planId) && plans[0]) {
      setPlanId(plans[0].id);
    }
  }, [plans, planId]);

  const selectedBlueprint = useMemo(() => {
    if (!industrySelection.startsWith('bp:')) return null;
    const code = industrySelection.slice(3);
    return customIndustries.find((b) => b.code.toUpperCase() === code.toUpperCase()) || null;
  }, [industrySelection, customIndustries]);

  const resolvedIndustry: IndustryType = selectedBlueprint
    ? selectedBlueprint.baseIndustry
    : (industrySelection as IndustryType);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) {
      setSlug(toSlug(value));
    }
  };

  const handleOfficialEmailChange = (value: string) => {
    setOfficialEmail(value);
    if (sameAsOfficialEmail) {
      setOwnerEmail(value);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 180 * 1024) {
      setErrorMsg('Please choose a compact logo image under 180 KB (PNG, JPG, or SVG).');
      bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const showError = (msg: string) => {
    setErrorMsg(msg);
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = name.trim();
    const cleanSlug = toSlug(slug || cleanName);
    const cleanDomain = customDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      .trim();

    if (cleanDomain && !HOSTNAME_REGEX.test(cleanDomain)) {
      showError('Enter a valid custom domain hostname (e.g. portal.company.com).');
      return;
    }

    const addressFields = {
      line1: addressLine1.trim() || undefined,
      line2: addressLine2.trim() || undefined,
      city: city.trim() || undefined,
      state: stateName.trim() || undefined,
      postalCode: postalCode.trim() || undefined,
      country: country.trim() || undefined,
    };
    const hasAddress = Object.values(addressFields).some(Boolean);

    const selectedPlan = plans.find((p) => p.id === planId) || plans[0];
    const effectiveOwnerEmail = (sameAsOfficialEmail ? officialEmail : ownerEmail).trim().toLowerCase();

    const payload = {
      name: cleanName,
      slug: cleanSlug,
      industry: resolvedIndustry,
      industryBlueprintCode: selectedBlueprint?.code,
      branchName: branchName.trim() || 'Main Headquarters',
      branchCode: (branchCode.trim() || 'HQ').toUpperCase(),
      legalName: legalName.trim() || undefined,
      officialEmail: officialEmail.trim().toLowerCase(),
      supportPhone: supportPhone.trim() || undefined,
      website: website.trim() || undefined,
      taxIdentifier: taxIdentifier.trim() || undefined,
      affiliationCode: affiliationCode.trim() || undefined,
      signatoryName: signatoryName.trim() || undefined,
      signatoryTitle: signatoryTitle.trim() || undefined,
      currency,
      timezone,
      address: hasAddress ? addressFields : undefined,
      customDomain: cleanDomain || undefined,
      logoUrl: logoUrl.trim() || undefined,
      ownerFirstName: ownerFirstName.trim(),
      ownerLastName: ownerLastName.trim(),
      ownerEmail: effectiveOwnerEmail,
      ownerPassword,
      securityPolicy: {
        companySize,
      },
      planId: selectedPlan?.id,
      planCode: selectedPlan?.code || 'GROWTH',
      billingCycle,
      subscriptionStatus,
    };

    const parsed = CreateSuperAdminTenantSchema.safeParse(payload);
    if (!parsed.success) {
      showError(parsed.error.issues[0]?.message || 'Please check required company fields.');
      return;
    }

    setSubmitting(true);
    const res = await provisionTenantOrganization(parsed.data, selectedBlueprint);
    setSubmitting(false);

    if (!res.ok || !res.tenant) {
      showError(res.error || 'Could not create company. Please try again.');
      return;
    }

    onCreated(res.tenant);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Create Company</h2>
              <p className="text-[11px] text-slate-400">
                Enter company identity, contact &amp; tax details, registered address, owner account &amp; plan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div ref={bodyRef} className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Section 1: Company Identity & Industry */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3.5">
              <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs uppercase tracking-wider">
                <Building2 className="w-4 h-4" />
                <span>1. Company Identity &amp; Operations</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="text-slate-400 block mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Acme Global Technologies"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Legal / Registered Name</label>
                  <input
                    type="text"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    placeholder="e.g. Acme Global Tech Pvt. Ltd."
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Workspace Slug *</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                    }}
                    placeholder="acme-global-tech"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Industry *</label>
                  <select
                    value={industrySelection}
                    onChange={(e) => setIndustrySelection(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <optgroup label="Core Industries">
                      {builtInIndustries.map((ind) => (
                        <option key={ind.id} value={ind.id}>
                          {ind.name}
                        </option>
                      ))}
                      <option value={IndustryType.CUSTOM}>Custom / General Business</option>
                    </optgroup>
                    {customIndustries.length > 0 && (
                      <optgroup label="Custom Industry Blueprints">
                        {customIndustries.map((bp) => (
                          <option key={bp.code} value={`bp:${bp.code}`}>
                            {bp.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Company Size</label>
                  <select
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {COMPANY_SIZE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Company Website</label>
                  <input
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://acme.com"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Operating Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Timezone</label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Custom Domain (Optional)</label>
                  <input
                    type="text"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value.toLowerCase())}
                    placeholder="portal.acme.com"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="text-slate-400 block mb-1">Company Logo (Optional)</label>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0 text-slate-400 font-bold">
                      {logoUrl ? (
                        <img src={logoUrl} alt="Company Logo" className="w-full h-full object-cover" />
                      ) : (
                        (name.trim().slice(0, 2) || 'CO').toUpperCase()
                      )}
                    </div>
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="https://cdn.company.com/logo.png or upload image"
                      className="flex-1 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                    />
                    <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold cursor-pointer shrink-0 transition">
                      <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl('')}
                        className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-rose-400 hover:text-rose-300 font-semibold shrink-0"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Contact, Tax & Legal Registration */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3.5">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs uppercase tracking-wider">
                <FileText className="w-4 h-4" />
                <span>2. Contact, Tax &amp; Legal Registration</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="text-slate-400 block mb-1">Official Company Email *</label>
                  <input
                    type="email"
                    required
                    value={officialEmail}
                    onChange={(e) => handleOfficialEmailChange(e.target.value)}
                    placeholder="contact@acme.com"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Company Phone / Helpline</label>
                  <input
                    type="text"
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    placeholder="+1 (555) 234-8900"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Tax ID / GSTIN / VAT / EIN</label>
                  <input
                    type="text"
                    value={taxIdentifier}
                    onChange={(e) => setTaxIdentifier(e.target.value)}
                    placeholder="e.g. 29AABCA1234F1Z5"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Registration / License No.</label>
                  <input
                    type="text"
                    value={affiliationCode}
                    onChange={(e) => setAffiliationCode(e.target.value)}
                    placeholder="CIN / UDYAM / RERA / NABH"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Authorized Signatory Name</label>
                  <input
                    type="text"
                    value={signatoryName}
                    onChange={(e) => setSignatoryName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Signatory Designation</label>
                  <input
                    type="text"
                    value={signatoryTitle}
                    onChange={(e) => setSignatoryTitle(e.target.value)}
                    placeholder="e.g. Managing Director / CEO"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Registered Address & Headquarters Branch */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3.5">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-xs uppercase tracking-wider">
                <MapPin className="w-4 h-4" />
                <span>3. Registered Address &amp; Headquarters Branch</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2 lg:col-span-2">
                  <label className="text-slate-400 block mb-1">Address Line 1</label>
                  <input
                    type="text"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="Building, street address, plot number"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Address Line 2 / Locality</label>
                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Suite, floor, tech park"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">State / Province</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State / Province"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1">Postal Code</label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="ZIP / PIN"
                      className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Country</label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Country"
                      className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-slate-400 block mb-1">Headquarters Branch Name</label>
                  <input
                    type="text"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="Main Headquarters"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">HQ Branch Code</label>
                  <input
                    type="text"
                    value={branchCode}
                    onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                    placeholder="HQ"
                    maxLength={16}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono uppercase focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Company Owner Account & Subscription */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
                  <UserCheck className="w-4 h-4" />
                  <span>4. Primary Owner Account &amp; Subscription Plan</span>
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameAsOfficialEmail}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSameAsOfficialEmail(checked);
                      if (checked) setOwnerEmail(officialEmail);
                    }}
                    className="rounded bg-slate-900 border-slate-700 text-indigo-500"
                  />
                  <span>Owner login email same as official company email</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="text-slate-400 block mb-1">Owner First Name *</label>
                  <input
                    type="text"
                    required
                    value={ownerFirstName}
                    onChange={(e) => setOwnerFirstName(e.target.value)}
                    placeholder="First name"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Owner Last Name *</label>
                  <input
                    type="text"
                    required
                    value={ownerLastName}
                    onChange={(e) => setOwnerLastName(e.target.value)}
                    placeholder="Last name"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Owner Login Email *</label>
                  <input
                    type="email"
                    required
                    value={sameAsOfficialEmail ? officialEmail : ownerEmail}
                    disabled={sameAsOfficialEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@acme.com"
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white disabled:opacity-60 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Initial Password * (min 8 chars)</label>
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <KeyRound className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        placeholder="Min 8 characters"
                        className="w-full pl-8 pr-8 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOwnerPassword(generateStrongPassword());
                        setShowPassword(true);
                      }}
                      title="Generate strong initial password"
                      className="px-2.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold inline-flex items-center gap-1 shrink-0 transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Auto</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 flex items-center gap-1">
                    <CreditCard className="w-3 h-3 text-indigo-400" />
                    <span>Subscription Plan *</span>
                  </label>
                  <select
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (${p.priceMonthly}/mo)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1">Billing Cycle</label>
                    <select
                      value={billingCycle}
                      onChange={(e) => setBillingCycle(e.target.value as 'monthly' | 'annual')}
                      className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="annual">Annual</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Account Status</label>
                    <select
                      value={subscriptionStatus}
                      onChange={(e) => setSubscriptionStatus(e.target.value as SubscriptionStatus)}
                      className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value={SubscriptionStatus.ACTIVE}>Active</option>
                      <option value={SubscriptionStatus.TRIAL}>Trial</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              Creates isolated company workspace, headquarters branch &amp; primary owner login.
            </span>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Creating Company...' : 'Create Company'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
