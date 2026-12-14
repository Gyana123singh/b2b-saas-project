'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Layers,
  Plus,
  Shield,
  Sparkles,
  Tag,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  CreateIndustryBlueprintSchema,
  CustomBrandFieldScope,
  CustomFieldType,
  ICustomBrandField,
  ICustomIndustryBlueprint,
  IIndustryBlueprintEntityField,
  IIndustryBlueprintModuleItem,
  IIndustryBlueprintRoleTemplate,
  IndustryType,
  SubscriptionPlanTier,
} from '@businessos/shared';
import {
  DEFAULT_ROLE_TEMPLATES,
  PLATFORM_MODULE_BUILDING_BLOCKS,
  useIndustryBlueprintStore,
} from '@/store/industry-blueprint-store';
import { WEB_BRAND_PRESETS } from '@/lib/white-label';

const COMPLIANCE_PRESETS = ['GST / VAT', 'DPDP Act', 'GDPR', 'HIPAA', 'FERPA', 'ISO-27001', 'PCI-DSS'];

const ICON_OPTIONS = [
  'Building2',
  'Truck',
  'Scale',
  'Factory',
  'Stethoscope',
  'GraduationCap',
  'Landmark',
  'ShoppingBag',
  'Briefcase',
];

const SCOPE_LABELS: { key: CustomBrandFieldScope; label: string }[] = [
  { key: 'login', label: 'Login' },
  { key: 'portal', label: 'Portal' },
  { key: 'receipt', label: 'Receipt' },
  { key: 'gate_pass', label: 'Token/Pass' },
  { key: 'mobile', label: 'Mobile' },
];

export function CreateIndustryWizardModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (blueprint: ICustomIndustryBlueprint) => void;
}) {
  const createIndustryBlueprint = useIndustryBlueprintStore((s) => s.createIndustryBlueprint);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Vertical Identity & Visuals
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [badge, setBadge] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [baseIndustry, setBaseIndustry] = useState<IndustryType>(IndustryType.CUSTOM);
  const [accentColor, setAccentColor] = useState('#4F46E5');
  const [iconName, setIconName] = useState('Building2');
  const [complianceStandards, setComplianceStandards] = useState<string[]>(['GDPR', 'ISO-27001']);

  // Step 2: Terminology, Currency & Localization
  const [customerLabel, setCustomerLabel] = useState('Client');
  const [staffLabel, setStaffLabel] = useState('Specialist');
  const [workspaceLabel, setWorkspaceLabel] = useState('Branch');
  const [unitLabel, setUnitLabel] = useState('Record');
  const [recordLabel, setRecordLabel] = useState('Case');
  const [defaultCurrency, setDefaultCurrency] = useState('INR');
  const [defaultTimezone, setDefaultTimezone] = useState('Asia/Kolkata');
  const [defaultPlanCode, setDefaultPlanCode] = useState('GROWTH');

  // Step 3: Modules & Navigation Structure
  const [selectedModules, setSelectedModules] = useState<IIndustryBlueprintModuleItem[]>(
    PLATFORM_MODULE_BUILDING_BLOCKS.filter((m) =>
      ['dashboard', 'portal', 'clients', 'projects', 'billing', 'employees', 'reports', 'settings'].includes(m.key)
    )
  );
  const [customModLabel, setCustomModLabel] = useState('');
  const [customModKey, setCustomModKey] = useState('');
  const [customModGroup, setCustomModGroup] = useState('INDUSTRY OPERATIONS');

  // Step 4: Default White-Label Fields + Entity Schema Fields
  const [brandFields, setBrandFields] = useState<ICustomBrandField[]>([
    {
      id: 'ind-cf-1',
      key: 'regulatory_license',
      label: 'Regulatory Registration No.',
      value: 'REG-2026-IND',
      fieldType: 'badge',
      visibilityScopes: ['login', 'portal', 'receipt', 'mobile'],
      sortOrder: 1,
      isActive: true,
    },
  ]);
  const [bfLabel, setBfLabel] = useState('');
  const [bfValue, setBfValue] = useState('');

  const [entityFields, setEntityFields] = useState<IIndustryBlueprintEntityField[]>([
    {
      entityName: 'customer',
      name: 'Primary Registration ID',
      fieldKey: 'primary_reg_id',
      fieldType: CustomFieldType.TEXT,
      required: true,
    },
  ]);
  const [efEntity, setEfEntity] = useState('customer');
  const [efName, setEfName] = useState('');
  const [efType, setEfType] = useState<CustomFieldType>(CustomFieldType.TEXT);
  const [efRequired, setEfRequired] = useState(false);

  // Step 5: Roles & KPIs
  const [roles, setRoles] = useState<IIndustryBlueprintRoleTemplate[]>(DEFAULT_ROLE_TEMPLATES);
  const [kpis, setKpis] = useState([
    { label: 'Active Records', metricHint: 'Total active entities this period' },
    { label: 'Monthly Revenue', metricHint: 'Collected receipts MTD' },
    { label: 'Staff Utilization', metricHint: 'Active assigned team members' },
    { label: 'Completion SLA', metricHint: 'On-time workflow completion %' },
  ]);

  const autoCode = useMemo(
    () =>
      (code || name || 'CUSTOM_VERTICAL')
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 36),
    [code, name]
  );

  const toggleModule = (mod: IIndustryBlueprintModuleItem) => {
    setSelectedModules((prev) =>
      prev.some((m) => m.key === mod.key) ? prev.filter((m) => m.key !== mod.key) : [...prev, mod]
    );
  };

  const addCustomModule = () => {
    if (!customModLabel.trim()) return;
    const key = (customModKey || customModLabel)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    if (selectedModules.some((m) => m.key === key)) return;
    setSelectedModules((prev) => [
      ...prev,
      {
        key,
        label: customModLabel.trim(),
        group: customModGroup.trim() || 'INDUSTRY OPERATIONS',
        href: `/${key}`,
        tier: SubscriptionPlanTier.GROWTH,
      },
    ]);
    setCustomModLabel('');
    setCustomModKey('');
  };

  const addBrandField = () => {
    if (!bfLabel.trim() || !bfValue.trim()) return;
    const key = bfLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
    setBrandFields((prev) => [
      ...prev,
      {
        id: `ind-cf-${Date.now()}`,
        key: key || `field_${prev.length + 1}`,
        label: bfLabel.trim(),
        value: bfValue.trim(),
        fieldType: 'badge',
        visibilityScopes: ['login', 'portal', 'receipt', 'mobile'],
        sortOrder: prev.length + 1,
        isActive: true,
      },
    ]);
    setBfLabel('');
    setBfValue('');
  };

  const addEntityField = () => {
    if (!efName.trim()) return;
    const key = efName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    setEntityFields((prev) => [
      ...prev,
      {
        entityName: efEntity,
        name: efName.trim(),
        fieldKey: key || `custom_${prev.length + 1}`,
        fieldType: efType,
        required: efRequired,
      },
    ]);
    setEfName('');
  };

  const goNext = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (name.trim().length < 2) {
        setErrorMsg('Enter an Industry Vertical Name (e.g. Logistics & Fleet Transport).');
        return;
      }
      if (!badge.trim()) {
        setBadge(`${name.trim().split(' ')[0]} OS`.slice(0, 20));
      }
      if (!tagline.trim()) {
        setTagline(`${name.trim()} Operations, Billing & Portals`);
      }
      if (!description.trim()) {
        setDescription(`Complete isolated vertical SaaS blueprint for ${name.trim()} organizations.`);
      }
    }
    if (step === 3 && selectedModules.length === 0) {
      setErrorMsg('Select or add at least one module for this industry blueprint.');
      return;
    }
    setStep((s) => Math.min(5, s + 1) as any);
  };

  const handlePublish = async () => {
    setErrorMsg(null);
    const payload = {
      code: autoCode,
      name: name.trim(),
      badge: (badge || `${name.trim().split(' ')[0]} OS`).trim().slice(0, 28),
      tagline: (tagline || `${name.trim()} Operations Suite`).trim(),
      description: (description || `Isolated blueprint for ${name.trim()}.`).trim(),
      accentColor,
      iconName,
      baseIndustry,
      defaultCurrency,
      defaultTimezone,
      complianceStandards,
      terminology: {
        customerLabel: customerLabel.trim() || 'Client',
        staffLabel: staffLabel.trim() || 'Staff',
        workspaceLabel: workspaceLabel.trim() || 'Branch',
        unitLabel: unitLabel.trim() || 'Record',
        recordLabel: recordLabel.trim() || 'Case',
      },
      modules: selectedModules,
      defaultCustomBrandFields: brandFields,
      entitySchemaFields: entityFields,
      defaultRoles: roles,
      defaultKpis: kpis,
      defaultPlanCode,
      version: 'v1.0.0',
      isActive: true,
    };

    const parsed = CreateIndustryBlueprintSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Verify required industry blueprint fields.');
      return;
    }

    setSubmitting(true);
    const res = await createIndustryBlueprint(parsed.data);
    setSubmitting(false);

    if (!res.ok || !res.blueprint) {
      setErrorMsg(res.error || 'Could not publish industry blueprint.');
      return;
    }
    onCreated(res.blueprint);
  };

  const STEPS = [
    { id: 1, title: 'Identity' },
    { id: 2, title: 'Terminology' },
    { id: 3, title: 'Modules' },
    { id: 4, title: 'Schema Fields' },
    { id: 5, title: 'Roles & Publish' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              style={{ backgroundColor: accentColor }}
              className="w-10 h-10 rounded-xl text-white flex items-center justify-center font-bold shrink-0"
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Create New Industry Vertical Blueprint
              </h2>
              <p className="text-[11px] text-slate-400">
                Step {step} of 5 — Define vertical metadata, domain terminology, active modules, schema fields & permissions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => s.id < step && setStep(s.id as any)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition ${
                s.id === step
                  ? 'bg-indigo-600 text-white'
                  : s.id < step
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-pointer'
                    : 'bg-slate-900 text-slate-500 border border-slate-800'
              }`}
            >
              <span>{s.id < step ? '✓' : s.id}.</span>
              <span>{s.title}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: IDENTITY & CLASSIFICATION */}
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 block mb-1">Industry Vertical Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. FinTech NBFC / Legal Practice / Fleet Logistics"
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Unique Schema Code *</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder={autoCode}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Brand OS Badge</label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. LegalOS / FleetOS"
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Base Engine Template</label>
                <select
                  value={baseIndustry}
                  onChange={(e) => setBaseIndustry(e.target.value as IndustryType)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                >
                  <option value={IndustryType.CUSTOM}>Standalone Custom Engine</option>
                  <option value={IndustryType.SERVICE_AGENCY}>Service & Project Engine</option>
                  <option value={IndustryType.EDUCATION}>Education & Batch Engine</option>
                  <option value={IndustryType.RESIDENTIAL_COLLEGE}>Residential Campus & Hostel Engine</option>
                  <option value={IndustryType.HEALTHCARE}>Healthcare & Compliance Engine</option>
                  <option value={IndustryType.REAL_ESTATE}>Property & Brokerage Engine</option>
                  <option value={IndustryType.RETAIL_WHOLESALE}>Inventory & POS Commerce Engine</option>
                  <option value={IndustryType.RESTAURANT_HOTEL}>Hospitality & Booking Engine</option>
                  <option value={IndustryType.GYM_FITNESS}>Gym, QR Gate & Fitness Club Engine</option>
                  <option value={IndustryType.APARTMENT_SOCIETY}>Apartment Gate, RWA & Society ERP Engine</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1">Tagline</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Short operational summary shown in onboarding & workspace header"
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1">Schema Scope Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe entities, compliance guarantees & workflows for this industry..."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="text-slate-400 block">Theme Accent Color & Icon</label>
                <div className="flex flex-wrap items-center gap-2">
                  {WEB_BRAND_PRESETS.map((p) => (
                    <button
                      key={p.primary}
                      type="button"
                      onClick={() => setAccentColor(p.primary)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                        accentColor === p.primary
                          ? 'bg-slate-800 border-white text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.primary }} />
                      <span>{p.name}</span>
                    </button>
                  ))}
                  <select
                    value={iconName}
                    onChange={(e) => setIconName(e.target.value)}
                    className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white ml-auto"
                  >
                    {ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        Icon: {ic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-slate-400 block">Compliance & Regulatory Standards</label>
                <div className="flex flex-wrap gap-1.5">
                  {COMPLIANCE_PRESETS.map((std) => {
                    const active = complianceStandards.includes(std);
                    return (
                      <button
                        key={std}
                        type="button"
                        onClick={() =>
                          setComplianceStandards((prev) =>
                            active ? prev.filter((x) => x !== std) : [...prev, std]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg border font-semibold ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {std}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: TERMINOLOGY & LOCALIZATION */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-indigo-300 font-bold">
                <Type className="w-4 h-4" />
                <span>Domain Terminology Dictionary (Replaces Generic Labels Everywhere)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Customer Noun *</label>
                  <input
                    type="text"
                    value={customerLabel}
                    onChange={(e) => setCustomerLabel(e.target.value)}
                    placeholder="e.g. Borrower / Client / Consignor"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Staff Noun *</label>
                  <input
                    type="text"
                    value={staffLabel}
                    onChange={(e) => setStaffLabel(e.target.value)}
                    placeholder="e.g. Advocate / Dispatcher / Advisor"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Workspace Noun *</label>
                  <input
                    type="text"
                    value={workspaceLabel}
                    onChange={(e) => setWorkspaceLabel(e.target.value)}
                    placeholder="e.g. Chambers / Hub / Branch"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Primary Work Unit Noun</label>
                  <input
                    type="text"
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    placeholder="e.g. Shipment / Case / Loan"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Primary Document / Record</label>
                  <input
                    type="text"
                    value={recordLabel}
                    onChange={(e) => setRecordLabel(e.target.value)}
                    placeholder="e.g. Waybill / Dossier / Contract"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Recommended Subscription Tier</label>
                  <select
                    value={defaultPlanCode}
                    onChange={(e) => setDefaultPlanCode(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="STARTER">Starter Plan</option>
                    <option value="GROWTH">Growth Plan</option>
                    <option value="ENTERPRISE">Enterprise White-Label</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Default Currency</label>
                  <select
                    value={defaultCurrency}
                    onChange={(e) => setDefaultCurrency(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-slate-400 block mb-1">Default Timezone</label>
                  <select
                    value={defaultTimezone}
                    onChange={(e) => setDefaultTimezone(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: MODULES & NAVIGATION BUILDER */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-300 font-bold">
                  <Layers className="w-4 h-4" />
                  <span>Select Included Platform Modules ({selectedModules.length} Selected)</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-1">
                {PLATFORM_MODULE_BUILDING_BLOCKS.map((mod) => {
                  const active = selectedModules.some((m) => m.key === mod.key);
                  return (
                    <button
                      key={mod.key}
                      type="button"
                      onClick={() => toggleModule(mod)}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                        active
                          ? 'bg-indigo-500/15 border-indigo-500/40 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{mod.label}</div>
                        <div className="text-[10px] font-mono text-slate-500">{mod.group}</div>
                      </div>
                      {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="font-semibold text-slate-300">Add Custom Industry Module Item</div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={customModLabel}
                    onChange={(e) => setCustomModLabel(e.target.value)}
                    placeholder="Module label (e.g. Case Dockets)"
                    className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <input
                    type="text"
                    value={customModKey}
                    onChange={(e) => setCustomModKey(e.target.value)}
                    placeholder="Route slug (optional)"
                    className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                  <input
                    type="text"
                    value={customModGroup}
                    onChange={(e) => setCustomModGroup(e.target.value)}
                    placeholder="Sidebar Group"
                    className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                  <button
                    type="button"
                    onClick={addCustomModule}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Module</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: DEFAULT WHITE-LABEL & ENTITY SCHEMA FIELDS */}
          {step === 4 && (
            <div className="space-y-5">
              {/* Organization Visible Profile Defaults */}
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 font-bold text-violet-300">
                  <Tag className="w-4 h-4" />
                  <span>Default Organization White-Label Visible Fields</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={bfLabel}
                    onChange={(e) => setBfLabel(e.target.value)}
                    placeholder="Label (e.g. BAR Council / Permit)"
                    className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    value={bfValue}
                    onChange={(e) => setBfValue(e.target.value)}
                    placeholder="Default value"
                    className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                  <button
                    type="button"
                    onClick={addBrandField}
                    className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Profile Field</span>
                  </button>
                </div>
                {brandFields.map((bf) => (
                  <div key={bf.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div>
                      <span className="font-bold text-white">{bf.label}:</span>{' '}
                      <span className="text-indigo-300 font-mono">{bf.value}</span>
                      <span className="ml-2 text-[10px] text-slate-400">
                        ({bf.visibilityScopes.map((sc) => SCOPE_LABELS.find((x) => x.key === sc)?.label || sc).join(', ')})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBrandFields((prev) => prev.filter((x) => x.id !== bf.id))}
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Record Entity Schema Builder */}
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 font-bold text-emerald-300">
                  <Building2 className="w-4 h-4" />
                  <span>Dynamic Entity Schema Fields (Auto-Provisioned per Organization)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <select
                    value={efEntity}
                    onChange={(e) => setEfEntity(e.target.value)}
                    className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="customer">Entity: {customerLabel}</option>
                    <option value="staff">Entity: {staffLabel}</option>
                    <option value="project">Entity: {unitLabel}</option>
                    <option value="invoice">Entity: Invoice</option>
                  </select>
                  <input
                    type="text"
                    value={efName}
                    onChange={(e) => setEfName(e.target.value)}
                    placeholder="Field name (e.g. License No.)"
                    className="sm:col-span-2 p-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                  <select
                    value={efType}
                    onChange={(e) => setEfType(e.target.value as CustomFieldType)}
                    className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    {Object.values(CustomFieldType).map((ft) => (
                      <option key={ft} value={ft}>
                        {ft}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addEntityField}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                <label className="inline-flex items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={efRequired}
                    onChange={(e) => setEfRequired(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700"
                  />
                  <span>Mark new entity schema field as required</span>
                </label>

                <div className="space-y-1.5">
                  {entityFields.map((ef, i) => (
                    <div key={`${ef.fieldKey}-${i}`} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                      <div>
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 mr-2">
                          {ef.entityName}
                        </span>
                        <span className="font-bold text-white">{ef.name}</span>
                        <span className="ml-2 text-[10px] font-mono text-slate-400">
                          ({ef.fieldType}{ef.required ? ' • Required' : ''})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEntityFields((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: ROLES, KPIs & FINAL REVIEW */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-800 flex items-center gap-2 font-bold text-white">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  <span>Default Role Permission Template</span>
                </div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                      <th className="py-2 px-3">Role</th>
                      <th className="py-2 px-2 text-center">View</th>
                      <th className="py-2 px-2 text-center">Create</th>
                      <th className="py-2 px-2 text-center">Edit</th>
                      <th className="py-2 px-2 text-center">Delete</th>
                      <th className="py-2 px-2 text-center">Approve</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {roles.map((r, idx) => (
                      <tr key={r.role}>
                        <td className="py-2 px-3 font-semibold text-white">{r.label}</td>
                        {(['canView', 'canCreate', 'canEdit', 'canDelete', 'canApprove'] as const).map(
                          (permKey) => (
                            <td key={permKey} className="py-2 px-2 text-center">
                              <input
                                type="checkbox"
                                checked={r[permKey]}
                                onChange={(e) =>
                                  setRoles((prev) =>
                                    prev.map((row, rIdx) =>
                                      rIdx === idx ? { ...row, [permKey]: e.target.checked } : row
                                    )
                                  )
                                }
                                className="rounded bg-slate-900 border-slate-700 text-indigo-500"
                              />
                            </td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {kpis.map((k, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <label className="text-[10px] text-slate-400 block mb-1">KPI Widget {idx + 1}</label>
                    <input
                      type="text"
                      value={k.label}
                      onChange={(e) =>
                        setKpis((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                        )
                      }
                      className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold"
                    />
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-1 text-slate-200">
                <div className="font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Ready to Publish Blueprint: {name || 'Custom Industry'} ({autoCode})</span>
                </div>
                <div className="text-[11px] text-slate-300">
                  {selectedModules.length} Modules • {brandFields.length} White-Label Fields •{' '}
                  {entityFields.length} Schema Fields • Currency: {defaultCurrency} • Default Plan: {defaultPlanCode}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1) as any)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-40"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg"
            >
              <span>Continue to Step {step + 1}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Publishing...' : 'Publish Industry Blueprint'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
