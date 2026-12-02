'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Building2,
  Search,
  Filter,
  Plus,
  Globe,
  Users,
  DollarSign,
  MapPin,
  ExternalLink,
  ChevronRight,
  MoreVertical,
  X,
  FileText,
  Briefcase,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export interface ICompany {
  id: string;
  name: string;
  domain: string;
  industry: 'Real Estate' | 'Healthcare' | 'Retail & Wholesale' | 'Technology' | 'Education' | 'Hospitality';
  employees: string;
  tier: 'Enterprise' | 'Mid-Market' | 'Growth' | 'Startup';
  location: string;
  primaryContact: { name: string; title: string; email: string; avatar: string };
  activeDealsValue: number;
  dealsCount: number;
  status: 'ACTIVE' | 'PROSPECT' | 'PARTNER' | 'CHURNED';
  logoBg: string;
  notes: string;
}

const INITIAL_COMPANIES: ICompany[] = [
  {
    id: 'comp-1',
    name: 'Vance Refrigeration Corp',
    domain: 'vancerefrig.com',
    industry: 'Retail & Wholesale',
    employees: '250-500',
    tier: 'Enterprise',
    location: 'Chicago, IL',
    primaryContact: { name: 'Marcus Vance', title: 'CFO', email: 'marcus@vance.com', avatar: 'MV' },
    activeDealsValue: 75000,
    dealsCount: 1,
    status: 'ACTIVE',
    logoBg: 'bg-indigo-600 text-white',
    notes: 'Longstanding commercial tenant. Expansion into Logistics Hub 4 underway.',
  },
  {
    id: 'comp-2',
    name: 'Good Place Sustainable Living',
    domain: 'goodplace.io',
    industry: 'Real Estate',
    employees: '50-100',
    tier: 'Growth',
    location: 'Phoenix, AZ',
    primaryContact: { name: 'Eleanor Shellstrop', title: 'Managing Director', email: 'eleanor@goodplace.io', avatar: 'ES' },
    activeDealsValue: 180000,
    dealsCount: 2,
    status: 'ACTIVE',
    logoBg: 'bg-emerald-600 text-white',
    notes: 'Pioneering zero-carbon residential properties across the Southwest.',
  },
  {
    id: 'comp-3',
    name: 'CareWell Polyclinic Network',
    domain: 'carewellclinics.com',
    industry: 'Healthcare',
    employees: '500-1000',
    tier: 'Enterprise',
    location: 'Boston, MA',
    primaryContact: { name: 'Dr. Sarah Smith', title: 'Medical Director', email: 'ssmith@carewell.com', avatar: 'SS' },
    activeDealsValue: 240000,
    dealsCount: 1,
    status: 'PROSPECT',
    logoBg: 'bg-blue-600 text-white',
    notes: 'Procuring 12,000 sq ft clinical wing in the metropolitan health center.',
  },
  {
    id: 'comp-4',
    name: 'Apex Horizon Ventures',
    domain: 'horizonvc.co',
    industry: 'Technology',
    employees: '20-50',
    tier: 'Mid-Market',
    location: 'San Francisco, CA',
    primaryContact: { name: 'Julian Henderson', title: 'General Partner', email: 'jhenderson@horizonvc.co', avatar: 'JH' },
    activeDealsValue: 120000,
    dealsCount: 1,
    status: 'PARTNER',
    logoBg: 'bg-amber-600 text-white',
    notes: 'Strategic real estate investment firm managing multi-family portfolios.',
  },
  {
    id: 'comp-5',
    name: 'FreshBite Cloud Kitchens',
    domain: 'freshbite.com',
    industry: 'Hospitality',
    employees: '100-250',
    tier: 'Growth',
    location: 'Austin, TX',
    primaryContact: { name: 'Tanya Morales', title: 'VP Ops', email: 'tmorales@freshbite.com', avatar: 'TM' },
    activeDealsValue: 95000,
    dealsCount: 1,
    status: 'ACTIVE',
    logoBg: 'bg-purple-600 text-white',
    notes: '14 commercial kitchen sites currently active across South Central regions.',
  },
];

export default function CompaniesPage() {
  const { activeTenant } = useAuthStore();
  const [companies, setCompanies] = useState<ICompany[]>(INITIAL_COMPANIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [activeCompany, setActiveCompany] = useState<ICompany | null>(null);

  // Add Company Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [compName, setCompName] = useState('');
  const [compDomain, setCompDomain] = useState('');
  const [compIndustry, setCompIndustry] = useState<ICompany['industry']>('Real Estate');
  const [compEmployees, setCompEmployees] = useState('50-100');
  const [compTier, setCompTier] = useState<ICompany['tier']>('Growth');
  const [compLocation, setCompLocation] = useState('');

  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesInd = industryFilter === 'ALL' || c.industry === industryFilter;
      const matchesTier = tierFilter === 'ALL' || c.tier === tierFilter;
      return matchesSearch && matchesInd && matchesTier;
    });
  }, [companies, searchQuery, industryFilter, tierFilter]);

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compName) return;

    const newC: ICompany = {
      id: `comp-${Date.now()}`,
      name: compName,
      domain: compDomain || `${compName.toLowerCase().replace(/\s+/g, '')}.com`,
      industry: compIndustry,
      employees: compEmployees,
      tier: compTier,
      location: compLocation || 'Headquarters',
      primaryContact: { name: 'Alex Chen', title: 'Account Executive', email: 'alex@apexrealestate.com', avatar: 'AC' },
      activeDealsValue: 0,
      dealsCount: 0,
      status: 'PROSPECT',
      logoBg: 'bg-indigo-600 text-white',
      notes: 'New account registered.',
    };

    setCompanies([newC, ...companies]);
    setShowAddModal(false);
    setCompName('');
    setCompDomain('');
    setCompLocation('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Companies & Accounts</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {filteredCompanies.length} Organizations
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            B2B client organizations, landlords, suppliers, and enterprise partners.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Company</span>
        </button>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Total Accounts</span>
          <div className="text-xl font-bold text-ink-primary mt-1">342</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">+18 this quarter</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Active Pipeline Value</span>
          <div className="text-xl font-bold text-ink-primary mt-1">$1.77M</div>
          <span className="text-[11px] text-primary font-semibold mt-1 block">across 84 open deals</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Enterprise Tier</span>
          <div className="text-xl font-bold text-ink-primary mt-1">42 Orgs</div>
          <span className="text-[11px] text-ink-muted mt-1 block">avg contract $145k</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Retention Health</span>
          <div className="text-xl font-bold text-ink-primary mt-1">98.4%</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">0.6% churn rate</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search companies, domains, cities..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-surface-card transition"
            />
          </div>

          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Industries</option>
            <option value="Real Estate">Real Estate</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Retail & Wholesale">Retail & Wholesale</option>
            <option value="Technology">Technology</option>
            <option value="Hospitality">Hospitality</option>
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Tiers</option>
            <option value="Enterprise">Enterprise</option>
            <option value="Mid-Market">Mid-Market</option>
            <option value="Growth">Growth</option>
          </select>
        </div>
      </div>

      {/* Companies Table */}
      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Organization Name</th>
                <th className="py-3 px-4">Industry & Tier</th>
                <th className="py-3 px-4">Scale</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Primary Contact</th>
                <th className="py-3 px-4">Active Pipeline</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredCompanies.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setActiveCompany(c)}
                  className="hover:bg-surface-subtle/70 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${c.logoBg}`}>
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-semibold text-ink-primary hover:text-primary transition">{c.name}</span>
                        <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                          <Globe className="w-3 h-3" />
                          <span>{c.domain}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-medium text-ink-primary">{c.industry}</div>
                    <span className="text-[10px] font-semibold text-primary-dark bg-primary-soft px-1.5 py-0.2 rounded">
                      {c.tier}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="text-ink-secondary flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-ink-muted" />
                      <span>{c.employees} staff</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="text-ink-secondary flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                      <span>{c.location}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                        {c.primaryContact.avatar}
                      </span>
                      <div>
                        <span className="font-medium text-ink-primary block leading-none">{c.primaryContact.name}</span>
                        <span className="text-[10px] text-ink-muted">{c.primaryContact.title}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-bold text-ink-primary">${c.activeDealsValue.toLocaleString()}</span>
                    <span className="text-[11px] text-ink-muted block">{c.dealsCount} deals</span>
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        c.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : c.status === 'PROSPECT'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setActiveCompany(c)}
                      className="px-2.5 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-[11px] font-semibold"
                    >
                      Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SLIDE-OVER COMPANY DRAWER */}
      {activeCompany && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs" onClick={() => setActiveCompany(null)} />
          <div className="relative w-full max-w-lg bg-surface-card shadow-2xl border-l border-line h-full flex flex-col justify-between z-10 animate-in slide-in-from-right duration-200">
            <div className="p-6 border-b border-line bg-surface-subtle/40">
              <div className="flex items-center justify-between mb-3">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
                  {activeCompany.tier} Tier Account
                </span>
                <button onClick={() => setActiveCompany(null)} className="p-1 text-ink-muted hover:text-ink-primary">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-base shrink-0 ${activeCompany.logoBg}`}>
                  {activeCompany.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink-primary">{activeCompany.name}</h2>
                  <a
                    href={`https://${activeCompany.domain}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <span>{activeCompany.domain}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              <div className="bg-surface-subtle/60 p-4 rounded-xl border border-line space-y-2">
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Industry</span>
                  <span className="font-semibold text-ink-primary">{activeCompany.industry}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Organization Size</span>
                  <span className="font-semibold text-ink-primary">{activeCompany.employees}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Headquarters</span>
                  <span className="font-semibold text-ink-primary">{activeCompany.location}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-ink-muted">Total Open Deals</span>
                  <span className="font-bold text-primary">${activeCompany.activeDealsValue.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">Primary Key Contact</h3>
                <div className="p-3.5 rounded-xl border border-line bg-surface-card flex items-center justify-between">
                  <div>
                    <span className="font-bold text-ink-primary block">{activeCompany.primaryContact.name}</span>
                    <span className="text-ink-muted text-[11px]">{activeCompany.primaryContact.title}</span>
                  </div>
                  <Link href="/contacts" className="text-primary font-semibold hover:underline">
                    View in Contacts →
                  </Link>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">Account Notes</h3>
                <div className="p-3.5 rounded-xl border border-line bg-surface-card text-ink-primary leading-relaxed">
                  {activeCompany.notes}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-line bg-surface-subtle/40 flex items-center justify-between text-xs">
              <Link href="/deals" className="text-primary font-semibold hover:underline">
                View Deals in Pipeline →
              </Link>
              <button onClick={() => setActiveCompany(null)} className="px-3 py-1.5 rounded-lg border border-line text-ink-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD COMPANY MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-ink-primary">Register New Account</h2>
              <button onClick={() => setShowAddModal(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCompany} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-secondary font-medium mb-1">Company Legal Name *</label>
                <input
                  type="text"
                  required
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  placeholder="e.g. Vance Refrigeration Corp"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Website Domain</label>
                  <input
                    type="text"
                    value={compDomain}
                    onChange={(e) => setCompDomain(e.target.value)}
                    placeholder="vancerefrig.com"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Industry</label>
                  <select
                    value={compIndustry}
                    onChange={(e) => setCompIndustry(e.target.value as any)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="Real Estate">Real Estate</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Retail & Wholesale">Retail & Wholesale</option>
                    <option value="Technology">Technology</option>
                    <option value="Hospitality">Hospitality</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Company Scale</label>
                  <select
                    value={compEmployees}
                    onChange={(e) => setCompEmployees(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="1-20">1-20 Employees</option>
                    <option value="20-50">20-50 Employees</option>
                    <option value="50-100">50-100 Employees</option>
                    <option value="100-250">100-250 Employees</option>
                    <option value="250-500">250-500 Employees</option>
                    <option value="500+">500+ Employees</option>
                  </select>
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Account Tier</label>
                  <select
                    value={compTier}
                    onChange={(e) => setCompTier(e.target.value as any)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="Enterprise">Enterprise</option>
                    <option value="Mid-Market">Mid-Market</option>
                    <option value="Growth">Growth</option>
                    <option value="Startup">Startup</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-ink-secondary font-medium mb-1">Headquarters Location</label>
                <input
                  type="text"
                  value={compLocation}
                  onChange={(e) => setCompLocation(e.target.value)}
                  placeholder="e.g. Chicago, IL"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-line rounded-xl text-ink-secondary hover:bg-surface-subtle font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl shadow-xs font-semibold"
                >
                  Register Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
