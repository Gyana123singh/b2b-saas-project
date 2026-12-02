'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Layers,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Archive,
  Copy,
  Edit,
  Trash2,
  X,
  ExternalLink,
  ChevronDown,
  Lock,
  Check,
} from 'lucide-react';
import { IndustryType, normalizeModuleKey } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { useSubscriptionStore } from '@/store/subscription-store';

export interface IModuleItem {
  id: string;
  name: string;
  code: string;
  industry: string;
  description: string;
  version: string;
  dependencies: string[];
  status: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  tenantUsage: number;
  publishedDate: string;
  subscriptionTier: 'STARTER' | 'GROWTH' | 'ENTERPRISE';
}

const INITIAL_MODULES: IModuleItem[] = [
  {
    id: 'MOD-EDU-01',
    name: 'Academic Batch & Course Engine',
    code: 'edu-batches',
    industry: 'Education & Coaching',
    description: 'Cohort scheduling, timetable room mapping, and faculty allocations.',
    version: 'v2.4.0',
    dependencies: ['core-users', 'core-calendar'],
    status: 'PUBLISHED',
    tenantUsage: 42,
    publishedDate: '2026-05-10',
    subscriptionTier: 'STARTER',
  },
  {
    id: 'MOD-EDU-02',
    name: 'Fee Collection & Tuition Billing',
    code: 'edu-fees',
    industry: 'Education & Coaching',
    description: 'Installment invoicing, scholarship offsets, and payment receipt tracking.',
    version: 'v2.4.1',
    dependencies: ['core-billing'],
    status: 'PUBLISHED',
    tenantUsage: 38,
    publishedDate: '2026-05-18',
    subscriptionTier: 'GROWTH',
  },
  {
    id: 'MOD-RE-01',
    name: 'Property Portfolio & Listing Hub',
    code: 're-properties',
    industry: 'Real Estate',
    description: 'Commercial asset tracking, unit square-footage, and document vault.',
    version: 'v2.3.8',
    dependencies: ['core-documents'],
    status: 'PUBLISHED',
    tenantUsage: 112,
    publishedDate: '2026-04-20',
    subscriptionTier: 'STARTER',
  },
  {
    id: 'MOD-RE-02',
    name: 'Site Visit Scheduling & Escort Logs',
    code: 're-site-visits',
    industry: 'Real Estate',
    description: 'Field inspection bookings, client tour confirmations, and broker assignments.',
    version: 'v2.3.9',
    dependencies: ['re-properties', 'core-calendar'],
    status: 'PUBLISHED',
    tenantUsage: 94,
    publishedDate: '2026-05-01',
    subscriptionTier: 'GROWTH',
  },
  {
    id: 'MOD-RET-01',
    name: 'OmniPOS Barcode Checkout Register',
    code: 'ret-pos',
    industry: 'Retail & Wholesale',
    description: 'Hardware laser scanning, offline receipt caching, and tax calculation.',
    version: 'v2.4.0',
    dependencies: ['core-inventory', 'core-billing'],
    status: 'PUBLISHED',
    tenantUsage: 88,
    publishedDate: '2026-05-15',
    subscriptionTier: 'STARTER',
  },
  {
    id: 'MOD-HLT-01',
    name: 'HIPAA Encrypted Patient EHR',
    code: 'hlt-patients',
    industry: 'Healthcare & Clinics',
    description: 'Clinical history, diagnosis records, and MRN indexation.',
    version: 'v2.2.0',
    dependencies: ['core-security-audit'],
    status: 'PUBLISHED',
    tenantUsage: 46,
    publishedDate: '2026-04-12',
    subscriptionTier: 'GROWTH',
  },
  {
    id: 'MOD-RST-01',
    name: 'Kitchen Display KDS & Order Bump',
    code: 'rst-kds',
    industry: 'Restaurant & Hotel',
    description: 'Ticket line routing, culinary station timers, and server expediter views.',
    version: 'v2.1.4',
    dependencies: ['rst-tables'],
    status: 'PUBLISHED',
    tenantUsage: 34,
    publishedDate: '2026-05-04',
    subscriptionTier: 'GROWTH',
  },
];

export default function SuperAdminModulesPage() {
  const { plans, hydrate: hydratePlans, updatePlan } = useSubscriptionStore();
  const [modules, setModules] = useState<IModuleItem[]>(INITIAL_MODULES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('ALL');
  const [matrixIndustry, setMatrixIndustry] = useState<IndustryType>(
    IndustryType.RESIDENTIAL_COLLEGE
  );

  useEffect(() => {
    hydratePlans();
  }, [hydratePlans]);

  const liveIndustryRoutes = useMemo(() => {
    const def = INDUSTRY_REGISTRY[matrixIndustry];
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
  }, [matrixIndustry]);

  const toggleModuleOnPlan = async (planId: string, moduleKey: string) => {
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return;
    if (plan.allowedModules.includes('*')) {
      // Convert wildcard into explicit list minus toggled module
      const next = liveIndustryRoutes.map((r) => r.key).filter((k) => k !== moduleKey);
      await updatePlan(plan.id, { allowedModules: next });
      return;
    }
    const exists = plan.allowedModules.includes(moduleKey);
    const next = exists
      ? plan.allowedModules.filter((m) => m !== moduleKey)
      : [...plan.allowedModules, moduleKey];
    await updatePlan(plan.id, { allowedModules: next });
  };

  // Create Module Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [industry, setIndustry] = useState('Education & Coaching');
  const [desc, setDesc] = useState('');
  const [tier, setTier] = useState<'STARTER' | 'GROWTH' | 'ENTERPRISE'>('GROWTH');

  const filteredModules = useMemo(() => {
    return modules.filter((m) => {
      const matchSearch =
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.code.toLowerCase().includes(searchQuery.toLowerCase());
      const matchInd = selectedIndustry === 'ALL' || m.industry === selectedIndustry;
      return matchSearch && matchInd;
    });
  }, [modules, searchQuery, selectedIndustry]);

  const handleCreateModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) return;

    const created: IModuleItem = {
      id: `MOD-${Date.now()}`,
      name,
      code,
      industry,
      description: desc || 'Custom schema module.',
      version: 'v1.0.0-draft',
      dependencies: ['core-platform'],
      status: 'PUBLISHED',
      tenantUsage: 0,
      publishedDate: new Date().toISOString().split('T')[0],
      subscriptionTier: tier,
    };

    setModules([created, ...modules]);
    setShowCreateModal(false);
    setName('');
    setCode('');
    setDesc('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-white">Centralized Module Registry</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-500/20 text-indigo-400">
              {modules.length} Modules
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Global catalog of extensible business modules across all supported industry vertical schemas.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Register New Module</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 flex-wrap flex-1">
          <div className="relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search module name or code..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={selectedIndustry}
            onChange={(e) => setSelectedIndustry(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Industries</option>
            <option value="Education & Coaching">Education & Coaching</option>
            <option value="Real Estate">Real Estate</option>
            <option value="Retail & Wholesale">Retail & Wholesale</option>
            <option value="Healthcare & Clinics">Healthcare & Clinics</option>
            <option value="Restaurant & Hotel">Restaurant & Hotel</option>
            <option value="Digital & Service Agency">Digital & Service Agency</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Module Details</th>
                <th className="py-3 px-4">Industry Schema</th>
                <th className="py-3 px-4">Version</th>
                <th className="py-3 px-4">Dependencies</th>
                <th className="py-3 px-4">Entitlement</th>
                <th className="py-3 px-4">Tenants Active</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredModules.map((m) => (
                <tr key={m.id} className="hover:bg-slate-800/50 transition">
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-white block">{m.name}</span>
                    <span className="text-[11px] font-mono text-indigo-400">{m.code}</span>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-300">{m.industry}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-400">{m.version}</td>
                  <td className="py-3.5 px-4 text-slate-400">
                    <div className="flex flex-wrap gap-1">
                      {m.dependencies.map((d) => (
                        <span key={d} className="px-1.5 py-0.2 rounded bg-slate-800 text-[10px] font-mono">
                          {d}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px] font-bold">
                      {m.subscriptionTier}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-white">{m.tenantUsage} Tenants</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                      {m.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white font-semibold">
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* LIVE PLAN-TO-MODULE VISIBILITY MATRIX */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">
              Live Plan-to-Module Visibility Matrix
            </h2>
            <p className="text-xs text-slate-400">
              Click any cell to enable or hide a workspace route module on that subscription tier.
            </p>
          </div>
          <select
            value={matrixIndustry}
            onChange={(e) => setMatrixIndustry(e.target.value as IndustryType)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
          >
            {Object.values(INDUSTRY_REGISTRY)
              .filter((ind) => ind.id !== IndustryType.CUSTOM)
              .map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.name}
                </option>
              ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase font-semibold">
                <th className="py-2.5 px-3">Module / Route</th>
                <th className="py-2.5 px-3">Section</th>
                {plans.map((p) => (
                  <th key={p.id} className="py-2.5 px-3 text-center">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {liveIndustryRoutes.map((mod) => (
                <tr key={mod.key} className="hover:bg-slate-800/40">
                  <td className="py-2.5 px-3">
                    <span className="font-semibold text-white">{mod.label}</span>
                    <span className="ml-2 text-[10px] font-mono text-slate-500">/{mod.key}</span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">{mod.group}</td>
                  {plans.map((plan) => {
                    const included =
                      plan.allowedModules.includes('*') || plan.allowedModules.includes(mod.key);
                    return (
                      <td key={plan.id} className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleModuleOnPlan(plan.id, mod.key)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                            included
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                              : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-white'
                          }`}
                        >
                          {included ? <Check className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          <span>{included ? 'Visible' : 'Hidden'}</span>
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

      {/* CREATE MODULE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white">Register New Platform Module</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateModule} className="space-y-3">
              <div>
                <label className="block text-slate-400 font-medium mb-1">Module Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Automated Biometric Attendance"
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Module Code (Unique Identifier) *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. edu-biometric-attendance"
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Industry Vertical</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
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
                  <label className="block text-slate-400 font-medium mb-1">Tier Requirement</label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white"
                  >
                    <option value="STARTER">Starter</option>
                    <option value="GROWTH">Growth</option>
                    <option value="ENTERPRISE">Enterprise</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Detail module scope and capabilities..."
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 rounded-xl hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-xs"
                >
                  Publish Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
