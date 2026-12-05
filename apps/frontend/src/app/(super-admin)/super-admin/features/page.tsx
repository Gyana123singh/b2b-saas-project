'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Sliders,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  ChevronRight,
  X,
  Lock,
  Check,
} from 'lucide-react';
import { ISubscriptionFeatureFlags } from '@businessos/shared';
import { useSubscriptionStore } from '@/store/subscription-store';

export interface IFeatureItem {
  id: string;
  name: string;
  code: string;
  industry: string;
  parentModule: string;
  version: string;
  tier: 'STARTER' | 'GROWTH' | 'ENTERPRISE';
  status: 'PUBLISHED' | 'BETA' | 'DISABLED';
}

const INITIAL_FEATURES: IFeatureItem[] = [
  { id: 'FT-1', name: 'Biometric RFID Attendance Sync', code: 'ft-bio-sync', industry: 'Education & Coaching', parentModule: 'Attendance', version: 'v2.4.0', tier: 'GROWTH', status: 'PUBLISHED' },
  { id: 'FT-2', name: 'Interactive Report Card Generator', code: 'ft-report-cards', industry: 'Education & Coaching', parentModule: 'Results', version: 'v2.4.0', tier: 'STARTER', status: 'PUBLISHED' },
  { id: 'FT-3', name: 'Site Visit GPS Location Check-in', code: 'ft-gps-checkin', industry: 'Real Estate', parentModule: 'Site Visits', version: 'v2.3.8', tier: 'GROWTH', status: 'PUBLISHED' },
  { id: 'FT-4', name: 'Automatic Commission Split Calculation', code: 'ft-comm-split', industry: 'Real Estate', parentModule: 'Brokers', version: 'v2.3.9', tier: 'ENTERPRISE', status: 'PUBLISHED' },
  { id: 'FT-5', name: 'POS Split Bill & Multi-tender Payment', code: 'ft-pos-split', industry: 'Retail & Wholesale', parentModule: 'POS Terminal', version: 'v2.4.0', tier: 'STARTER', status: 'PUBLISHED' },
  { id: 'FT-6', name: 'Digital RX Refill Authorization', code: 'ft-rx-refill', industry: 'Healthcare & Clinics', parentModule: 'Prescriptions', version: 'v2.2.0', tier: 'GROWTH', status: 'PUBLISHED' },
  { id: 'FT-7', name: 'Kitchen Order Bump Routing (KDS)', code: 'ft-kds-bump', industry: 'Restaurant & Hotel', parentModule: 'KDS', version: 'v2.1.4', tier: 'GROWTH', status: 'PUBLISHED' },
];

export default function SuperAdminFeaturesPage() {
  const { plans, hydrate: hydratePlans, updatePlan } = useSubscriptionStore();
  const [features, setFeatures] = useState<IFeatureItem[]>(INITIAL_FEATURES);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    hydratePlans();
  }, [hydratePlans]);

  const whiteLabelFlags: Array<{ key: keyof ISubscriptionFeatureFlags; label: string }> = [
    { key: 'customDomainEnabled', label: 'Custom White-Label Domain' },
    { key: 'hidePlatformBadgeAllowed', label: 'Hide BusinessOS Platform Badge' },
    { key: 'customBrandFieldsEnabled', label: 'Custom Visible Branding Fields' },
    { key: 'loginCustomizationEnabled', label: 'Dynamic Login Page Customizer' },
    { key: 'multiBranchEnabled', label: 'Multi-Branch / Multi-Campus' },
    { key: 'advancedAnalytics', label: 'Executive Analytics & Exports' },
    { key: 'apiWebhookAccess', label: 'REST API & Event Webhooks' },
  ];

  // Add Feature Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [featName, setFeatName] = useState('');
  const [featCode, setFeatCode] = useState('');
  const [featIndustry, setFeatIndustry] = useState('Education & Coaching');
  const [featModule, setFeatModule] = useState('');

  const filtered = features.filter(
    (f) =>
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.industry.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featName) return;

    const newFeat: IFeatureItem = {
      id: `FT-${Date.now()}`,
      name: featName,
      code: featCode || `ft-${featName.toLowerCase().replace(/\s+/g, '-')}`,
      industry: featIndustry,
      parentModule: featModule || 'Core Engine',
      version: 'v1.0.0',
      tier: 'GROWTH',
      status: 'PUBLISHED',
    };

    setFeatures([newFeat, ...features]);
    setShowAddModal(false);
    setFeatName('');
    setFeatCode('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-white">Centralized Feature Registry</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-500/20 text-indigo-400">
              {features.length} Registered Features
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Industry-scoped feature flags, subscription entitlements, and release lifecycle management.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Feature Flag</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Feature Name & Code</th>
              <th className="py-3 px-4">Industry Schema</th>
              <th className="py-3 px-4">Parent Module</th>
              <th className="py-3 px-4">Entitlement Tier</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((f) => (
              <tr key={f.id} className="hover:bg-slate-800/50 transition">
                <td className="py-3.5 px-4">
                  <span className="font-bold text-white block">{f.name}</span>
                  <span className="text-[11px] font-mono text-indigo-400">{f.code}</span>
                </td>
                <td className="py-3.5 px-4 font-medium text-slate-300">{f.industry}</td>
                <td className="py-3.5 px-4 text-slate-400">{f.parentModule}</td>
                <td className="py-3.5 px-4">
                  <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px] font-bold">
                    {f.tier}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                    {f.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ADD FEATURE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white">Create Feature Definition</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddFeature} className="space-y-3">
              <div>
                <label className="block text-slate-400 font-medium mb-1">Feature Name *</label>
                <input
                  type="text"
                  required
                  value={featName}
                  onChange={(e) => setFeatName(e.target.value)}
                  placeholder="e.g. Automated Student ID Card Print"
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Industry Scope</label>
                <select
                  value={featIndustry}
                  onChange={(e) => setFeatIndustry(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white"
                >
                  <option value="Education & Coaching">Education & Coaching</option>
                  <option value="Real Estate">Real Estate</option>
                  <option value="Retail & Wholesale">Retail & Wholesale</option>
                  <option value="Healthcare & Clinics">Healthcare & Clinics</option>
                  <option value="Restaurant & Hotel">Restaurant & Hotel</option>
                  <option value="Digital & Service Agency">Digital & Service Agency</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Parent Module</label>
                <input
                  type="text"
                  value={featModule}
                  onChange={(e) => setFeatModule(e.target.value)}
                  placeholder="e.g. Students Directory"
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 rounded-xl hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-xs"
                >
                  Save Feature Flag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIVE SUBSCRIPTION WHITE-LABEL FEATURE GATES */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white">
            White-Label & Platform Feature Gate Matrix by Subscription Plan
          </h2>
          <p className="text-xs text-slate-400">
            Toggle any white-label capability or platform entitlement per tier. Changes sync live to Tenant Settings and backend API guards.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase font-semibold">
                <th className="py-2.5 px-3">Feature Gate</th>
                {plans.map((p) => (
                  <th key={p.id} className="py-2.5 px-3 text-center">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {whiteLabelFlags.map((flag) => (
                <tr key={flag.key} className="hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 font-semibold text-white">{flag.label}</td>
                  {plans.map((plan) => {
                    const enabled = Boolean(plan.featureFlags[flag.key]);
                    return (
                      <td key={plan.id} className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updatePlan(plan.id, {
                              featureFlags: {
                                ...plan.featureFlags,
                                [flag.key]: !enabled,
                              },
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                            enabled
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                              : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-white'
                          }`}
                        >
                          {enabled ? <Check className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          <span>{enabled ? 'Unlocked' : 'Locked'}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
