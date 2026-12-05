'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CreditCard,
  Globe,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  IndustryType,
  ISubscriptionFeatureFlags,
  ISubscriptionPlan,
  ISubscriptionQuotas,
  normalizeModuleKey,
  SubscriptionPlanTier,
} from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { useSubscriptionStore } from '@/store/subscription-store';
import { useAuthStore } from '@/store/auth-store';

const FEATURE_META: {
  key: keyof ISubscriptionFeatureFlags;
  label: string;
  desc: string;
}[] = [
  {
    key: 'customDomainEnabled',
    label: 'Custom White-Label Domain',
    desc: 'Allow tenants to bind custom domain + DNS SSL',
  },
  {
    key: 'hidePlatformBadgeAllowed',
    label: 'Hide BusinessOS Badge',
    desc: 'Remove platform attribution in portal, login & headers',
  },
  {
    key: 'customBrandFieldsEnabled',
    label: 'Custom Visible Profile Fields',
    desc: 'Add extra fields visible on tokens, receipts & login',
  },
  {
    key: 'loginCustomizationEnabled',
    label: 'Dynamic Login Page Customizer',
    desc: 'Allow tenants to customize login layout, colors, copy & background',
  },
  {
    key: 'multiBranchEnabled',
    label: 'Multi-Campus / Multi-Branch',
    desc: 'Allow creating additional campuses or branches',
  },
  {
    key: 'advancedAnalytics',
    label: 'Smart Analytics & Exports',
    desc: 'Executive intelligence views & custom reports',
  },
  {
    key: 'apiWebhookAccess',
    label: 'REST API & Webhooks',
    desc: 'External integrations and event webhooks',
  },
];

export default function SubscriptionsManagementPage() {
  const {
    plans,
    tenantAssignments,
    hydrate,
    fetchPlansFromApi,
    createPlan,
    updatePlan,
    deletePlan,
    resetPlansToDefaults,
  } = useSubscriptionStore();
  const { availableTenants } = useAuthStore();

  const [editingPlan, setEditingPlan] = useState<ISubscriptionPlan | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedIndustryTab, setSelectedIndustryTab] = useState<IndustryType>(
    IndustryType.RESIDENTIAL_COLLEGE
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
    fetchPlansFromApi();
  }, [hydrate, fetchPlansFromApi]);

  const industryModules = useMemo(() => {
    const def = INDUSTRY_REGISTRY[selectedIndustryTab];
    if (!def) return [];
    const seen = new Set<string>();
    const list: { key: string; label: string; group: string }[] = [];
    for (const grp of def.navigation) {
      for (const item of grp.items) {
        const key = normalizeModuleKey(item.href);
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ key, label: item.label, group: grp.group });
        }
      }
    }
    return list;
  }, [selectedIndustryTab]);

  const tenantCountByPlan = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const pair of availableTenants) {
      const assigned = tenantAssignments[pair.tenant.id] || pair.tenant.subscription;
      const code = (assigned?.planCode || 'ENTERPRISE').toUpperCase();
      counts[code] = (counts[code] || 0) + 1;
    }
    return counts;
  }, [availableTenants, tenantAssignments]);

  const openCreateModal = () => {
    setIsCreating(true);
    setEditingPlan({
      id: '',
      code: `CUSTOM_${plans.length + 1}`,
      name: 'Custom Institutional Plan',
      tier: SubscriptionPlanTier.GROWTH,
      tagline: 'Tailored modules, custom domain, and white-label limits.',
      priceMonthly: 199,
      priceAnnual: 1990,
      currency: 'USD',
      isActive: true,
      isPopular: false,
      sortOrder: plans.length + 1,
      industryScope: 'ALL',
      allowedModules: ['dashboard', 'portal', 'settings', 'students', 'fees', 'attendance'],
      featureFlags: {
        customDomainEnabled: true,
        hidePlatformBadgeAllowed: false,
        customBrandFieldsEnabled: true,
        advancedAnalytics: true,
        multiBranchEnabled: true,
        apiWebhookAccess: false,
      },
      quotas: {
        maxUsers: 50,
        maxCustomersOrStudents: 1000,
        maxBranches: 3,
        maxCustomBrandFields: 8,
        maxStorageMb: 10240,
      },
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;

    if (isCreating) {
      await createPlan(editingPlan);
      setSaveNotice(`Created subscription plan '${editingPlan.name}'.`);
    } else {
      await updatePlan(editingPlan.id, editingPlan);
      setSaveNotice(
        `Updated '${editingPlan.name}'. Module visibility and white-label flags synced live across assigned tenants.`
      );
    }
    setEditingPlan(null);
    setIsCreating(false);
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const toggleModuleInEditor = (moduleKey: string) => {
    if (!editingPlan) return;
    const isWildcard = editingPlan.allowedModules.includes('*');
    let nextModules: string[];

    if (isWildcard) {
      nextModules = industryModules.map((m) => m.key).filter((k) => k !== moduleKey);
    } else if (editingPlan.allowedModules.includes(moduleKey)) {
      nextModules = editingPlan.allowedModules.filter((k) => k !== moduleKey);
    } else {
      nextModules = [...editingPlan.allowedModules, moduleKey];
    }
    setEditingPlan({ ...editingPlan, allowedModules: nextModules });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <CreditCard className="w-5 h-5 text-indigo-400" />
            <span>Subscription Plans, Module Visibility & White-Label Quotas</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Control which modules, custom domain options, badge removals, and custom field quotas every plan unlocks. Changes reflect immediately in tenant sidebars and portals.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              resetPlansToDefaults();
              setSaveNotice('Restored default Starter, Growth, and Enterprise plan definitions.');
              setTimeout(() => setSaveNotice(null), 3000);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Plan</span>
          </button>
        </div>
      </div>

      {saveNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((p) => {
          const isWildcard = p.allowedModules.includes('*');
          const assignedCount = tenantCountByPlan[p.code.toUpperCase()] || 0;
          return (
            <div
              key={p.id}
              className={`bg-slate-900 border ${
                p.isPopular ? 'border-indigo-500 shadow-indigo-500/10 shadow-xl' : 'border-slate-800'
              } rounded-3xl p-6 flex flex-col justify-between relative`}
            >
              {p.isPopular && (
                <span className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-indigo-600 text-[10px] font-bold text-white uppercase tracking-wider shadow-md">
                  Recommended Tier
                </span>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white">{p.name}</h2>
                    <span className="text-[10px] font-mono text-indigo-400">{p.code} • {p.tier}</span>
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                    {assignedCount} tenant{assignedCount === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline space-x-1">
                  <span className="text-3xl font-extrabold text-white">${p.priceMonthly}</span>
                  <span className="text-xs text-slate-500">/ mo (${p.priceAnnual}/yr)</span>
                </div>
                <p className="text-xs text-slate-400 mt-1.5 min-h-[32px]">{p.tagline}</p>

                <div className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Visible Modules</span>
                    </span>
                    <span className="font-bold text-white">
                      {isWildcard ? 'All Modules (*)' : `${p.allowedModules.length} Selected`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Custom Domain</span>
                    </span>
                    <span className={p.featureFlags.customDomainEnabled ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                      {p.featureFlags.customDomainEnabled ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Hide Platform Badge</span>
                    </span>
                    <span className={p.featureFlags.hidePlatformBadgeAllowed ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                      {p.featureFlags.hidePlatformBadgeAllowed ? 'Allowed' : 'Locked'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Custom Brand Fields Quota</span>
                    <span className="font-mono font-bold text-white">{p.quotas.maxCustomBrandFields}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Staff / Branches Limit</span>
                    <span className="font-mono text-white">
                      {p.quotas.maxUsers > 10000 ? 'Unlimited' : p.quotas.maxUsers} users •{' '}
                      {p.quotas.maxBranches} branches
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2">
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setEditingPlan(JSON.parse(JSON.stringify(p)));
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
                >
                  Configure Plan & Modules
                </button>
                {plans.length > 1 && assignedCount === 0 && (
                  <button
                    onClick={() => deletePlan(p.id)}
                    className="p-2.5 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 transition"
                    title="Delete unused plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* PLAN EDITOR & MODULE VISIBILITY MODAL */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePlan}
            className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">
                  {isCreating ? 'Create New Subscription Plan' : `Configure Plan: ${editingPlan.name}`}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Assign prices, white-label feature gates, quotas, and exact industry module visibility.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingPlan(null);
                  setIsCreating(false);
                }}
                className="p-1.5 rounded-lg bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-xs">
              {/* Plan Identity & Pricing */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Plan Name</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.name}
                    onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Plan Code</label>
                  <input
                    type="text"
                    required
                    disabled={!isCreating}
                    value={editingPlan.code}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, code: e.target.value.toUpperCase() })
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Tier Category</label>
                  <select
                    value={editingPlan.tier}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, tier: e.target.value as SubscriptionPlanTier })
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    {Object.values(SubscriptionPlanTier).map((tier) => (
                      <option key={tier} value={tier}>
                        {tier}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Monthly Price ({editingPlan.currency})</label>
                  <input
                    type="number"
                    min={0}
                    value={editingPlan.priceMonthly}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, priceMonthly: Number(e.target.value) || 0 })
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Annual Price ({editingPlan.currency})</label>
                  <input
                    type="number"
                    min={0}
                    value={editingPlan.priceAnnual}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, priceAnnual: Number(e.target.value) || 0 })
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Currency</label>
                  <select
                    value={editingPlan.currency}
                    onChange={(e) => setEditingPlan({ ...editingPlan, currency: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="INR">INR</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="text-slate-400 block mb-1">Plan Description</label>
                  <input
                    type="text"
                    value={editingPlan.tagline}
                    onChange={(e) => setEditingPlan({ ...editingPlan, tagline: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>

              {/* White-Label Feature Flags & Quotas */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 border-t border-slate-800">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    White-Label & Platform Feature Flags
                  </h4>
                  <div className="space-y-2">
                    {FEATURE_META.map((feat) => {
                      const active = editingPlan.featureFlags[feat.key];
                      return (
                        <label
                          key={feat.key}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer hover:border-slate-700"
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={(e) =>
                              setEditingPlan({
                                ...editingPlan,
                                featureFlags: {
                                  ...editingPlan.featureFlags,
                                  [feat.key]: e.target.checked,
                                },
                              })
                            }
                            className="mt-0.5 rounded bg-slate-900 border-slate-700 text-indigo-500"
                          />
                          <div>
                            <div className="font-semibold text-white">{feat.label}</div>
                            <div className="text-[11px] text-slate-400">{feat.desc}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Usage & White-Label Quotas
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        ['maxUsers', 'Max Staff / Users'],
                        ['maxCustomersOrStudents', 'Max Students / Customers'],
                        ['maxBranches', 'Max Branches / Campuses'],
                        ['maxCustomBrandFields', 'Max Custom Visible Fields'],
                        ['maxStorageMb', 'Storage Limit (MB)'],
                      ] as Array<[keyof ISubscriptionQuotas, string]>
                    ).map(([qKey, qLabel]) => (
                      <div key={qKey} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                        <label className="text-[11px] text-slate-400 block mb-1">{qLabel}</label>
                        <input
                          type="number"
                          min={0}
                          value={editingPlan.quotas[qKey]}
                          onChange={(e) =>
                            setEditingPlan({
                              ...editingPlan,
                              quotas: {
                                ...editingPlan.quotas,
                                [qKey]: Math.max(0, Number(e.target.value) || 0),
                              },
                            })
                          }
                          className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Visible Modules Matrix */}
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      Visible Industry Modules in This Plan
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Unchecked modules are automatically hidden from the tenant&apos;s sidebar and blocked at API level.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPlan.allowedModules.includes('*')}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          allowedModules: e.target.checked
                            ? ['*']
                            : industryModules.slice(0, 8).map((m) => m.key),
                        })
                      }
                      className="rounded bg-slate-900 border-slate-700 text-indigo-500"
                    />
                    <span>Unlock All Industry Modules (*)</span>
                  </label>
                </div>

                {!editingPlan.allowedModules.includes('*') && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {Object.values(INDUSTRY_REGISTRY)
                        .filter((ind) => ind.id !== IndustryType.CUSTOM)
                        .map((ind) => (
                          <button
                            key={ind.id}
                            type="button"
                            onClick={() => setSelectedIndustryTab(ind.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              selectedIndustryTab === ind.id
                                ? 'bg-indigo-600 text-white border-indigo-500'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            {ind.name}
                          </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-1">
                      {industryModules.map((mod) => {
                        const checked = editingPlan.allowedModules.includes(mod.key);
                        return (
                          <button
                            key={mod.key}
                            type="button"
                            onClick={() => toggleModuleInEditor(mod.key)}
                            className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                              checked
                                ? 'bg-indigo-500/15 border-indigo-500/40 text-white'
                                : 'bg-slate-950/60 border-slate-800 text-slate-400'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-semibold truncate">{mod.label}</div>
                              <div className="text-[10px] font-mono text-slate-500 truncate">/{mod.key}</div>
                            </div>
                            {checked ? (
                              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingPlan(null);
                  setIsCreating(false);
                }}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg"
              >
                Save Plan & Sync Entitlements
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
