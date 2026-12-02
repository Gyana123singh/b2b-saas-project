'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  DollarSign,
  Search,
  Filter,
  Plus,
  Table as TableIcon,
  LayoutGrid,
  TrendingUp,
  Sparkles,
  Calendar,
  Building2,
  Clock,
  ArrowRight,
  MoreVertical,
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Layers,
  ChevronRight,
  Award,
  Trash2,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export type DealStage = 'DISCOVERY' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';

export interface IDeal {
  id: string;
  title: string;
  company: string;
  value: number;
  stage: DealStage;
  probability: number;
  expectedClose: string;
  owner: { name: string; avatar: string };
  priority: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
  nextActivity: string;
  notes: string;
}

const INITIAL_DEALS: IDeal[] = [
  {
    id: 'd-1',
    title: 'Commercial Logistics Hub 4 Lease',
    company: 'Vance Refrigeration Corp',
    value: 75000,
    stage: 'WON',
    probability: 100,
    expectedClose: '2026-06-15',
    owner: { name: 'Alex Chen', avatar: 'AC' },
    priority: 'HIGH',
    nextActivity: 'Handover inspection on June 20',
    notes: 'Long-term 5-year lease signed for commercial cold-storage facility.',
  },
  {
    id: 'd-2',
    title: 'Eco-Park Suites 12A Sustainable Development',
    company: 'Good Place Sustainable Living',
    value: 180000,
    stage: 'PROPOSAL',
    probability: 70,
    expectedClose: '2026-07-01',
    owner: { name: 'Elena Rostova', avatar: 'ER' },
    priority: 'URGENT',
    nextActivity: 'Executive committee presentation this Thursday',
    notes: 'Green building certified commercial compound proposal awaiting final board vote.',
  },
  {
    id: 'd-3',
    title: 'Metropolitan Medical Wing B Multi-Specialty Unit',
    company: 'CareWell Polyclinic Network',
    value: 240000,
    stage: 'NEGOTIATION',
    probability: 85,
    expectedClose: '2026-06-30',
    owner: { name: 'Elena Rostova', avatar: 'ER' },
    priority: 'URGENT',
    nextActivity: 'Legal clause review with hospital counsel',
    notes: 'Medical gas pipeline installation terms agreed. Moving to final contract signing.',
  },
  {
    id: 'd-4',
    title: 'Downtown Retail Ground Floor Showcase',
    company: 'Heritage Antiquities Group',
    value: 45000,
    stage: 'DISCOVERY',
    probability: 30,
    expectedClose: '2026-08-15',
    owner: { name: 'Alex Chen', avatar: 'AC' },
    priority: 'MEDIUM',
    nextActivity: 'Initial property site tour scheduled',
    notes: 'Client looking for high-footfall street exposure for gallery expansion.',
  },
  {
    id: 'd-5',
    title: 'Skyline Executive Penthouse & Floors 28-30',
    company: 'Apex Horizon Ventures',
    value: 120000,
    stage: 'QUALIFIED',
    probability: 50,
    expectedClose: '2026-07-20',
    owner: { name: 'David Kim', avatar: 'DK' },
    priority: 'HIGH',
    nextActivity: 'Financial creditworthiness verification',
    notes: 'Venture fund headquarters relocation. Needs open-concept floor layouts.',
  },
  {
    id: 'd-6',
    title: 'South Central Cloud Kitchen Complex',
    company: 'FreshBite Cloud Kitchens',
    value: 95000,
    stage: 'WON',
    probability: 100,
    expectedClose: '2026-05-30',
    owner: { name: 'Alex Chen', avatar: 'AC' },
    priority: 'MEDIUM',
    nextActivity: 'Key delivery completed',
    notes: 'Special zoning food-grade lease finalized.',
  },
  {
    id: 'd-7',
    title: 'Global Distribution Flagship Warehouse',
    company: 'Global Retail Hubs Inc',
    value: 310000,
    stage: 'PROPOSAL',
    probability: 60,
    expectedClose: '2026-07-15',
    owner: { name: 'David Kim', avatar: 'DK' },
    priority: 'HIGH',
    nextActivity: 'RFP final pricing round submission',
    notes: 'Huge 80,000 sq ft logistics depot bidding against 2 other brokerages.',
  },
];

const STAGE_CONFIG: Record<DealStage, { label: string; dot: string; color: string }> = {
  DISCOVERY: { label: 'Discovery', dot: 'bg-blue-500', color: 'text-blue-700 bg-blue-50' },
  QUALIFIED: { label: 'Qualified', dot: 'bg-indigo-500', color: 'text-indigo-700 bg-indigo-50' },
  PROPOSAL: { label: 'Proposal Sent', dot: 'bg-amber-500', color: 'text-amber-700 bg-amber-50' },
  NEGOTIATION: { label: 'Negotiation', dot: 'bg-purple-500', color: 'text-purple-700 bg-purple-50' },
  WON: { label: 'Closed Won', dot: 'bg-emerald-500', color: 'text-emerald-700 bg-emerald-50' },
  LOST: { label: 'Closed Lost', dot: 'bg-slate-400', color: 'text-slate-600 bg-slate-100' },
};

export default function DealsPage() {
  const { activeTenant } = useAuthStore();
  const [deals, setDeals] = useState<IDeal[]>(INITIAL_DEALS);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDeal, setActiveDeal] = useState<IDeal | null>(null);

  // Add Deal Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [dealTitle, setDealTitle] = useState('');
  const [dealCompany, setDealCompany] = useState('');
  const [dealValue, setDealValue] = useState('75000');
  const [dealStage, setDealStage] = useState<DealStage>('DISCOVERY');
  const [dealCloseDate, setDealCloseDate] = useState('2026-07-31');

  // Stats calculation
  const totalPipeline = useMemo(() => deals.reduce((acc, d) => acc + d.value, 0), [deals]);
  const weightedPipeline = useMemo(
    () => deals.reduce((acc, d) => acc + (d.value * d.probability) / 100, 0),
    [deals]
  );
  const wonDealsCount = useMemo(() => deals.filter((d) => d.stage === 'WON').length, [deals]);

  const filteredDeals = useMemo(() => {
    return deals.filter(
      (d) =>
        d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.company.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [deals, searchQuery]);

  const advanceStage = (dealId: string) => {
    const sequence: DealStage[] = ['DISCOVERY', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON'];
    setDeals((prev) =>
      prev.map((d) => {
        if (d.id !== dealId) return d;
        const currIdx = sequence.indexOf(d.stage);
        if (currIdx >= 0 && currIdx < sequence.length - 1) {
          const nextSt = sequence[currIdx + 1];
          return {
            ...d,
            stage: nextSt,
            probability: nextSt === 'WON' ? 100 : Math.min(100, d.probability + 20),
          };
        }
        return d;
      })
    );
  };

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealTitle || !dealCompany) return;

    const newDeal: IDeal = {
      id: `d-${Date.now()}`,
      title: dealTitle,
      company: dealCompany,
      value: Number(dealValue) || 50000,
      stage: dealStage,
      probability: dealStage === 'WON' ? 100 : dealStage === 'NEGOTIATION' ? 80 : 30,
      expectedClose: dealCloseDate,
      owner: { name: 'Alex Chen', avatar: 'AC' },
      priority: 'HIGH',
      nextActivity: 'Follow-up meeting scheduled',
      notes: 'New sales pipeline opportunity registered.',
    };

    setDeals([newDeal, ...deals]);
    setShowAddModal(false);
    setDealTitle('');
    setDealCompany('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Deals Pipeline</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {deals.length} Active Deals
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Visual revenue pipeline stages for {activeTenant?.name || 'Apex Real Estate Partners'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'kanban' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Pipeline Board</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'table' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Deal</span>
          </button>
        </div>
      </div>

      {/* 4 Pipeline Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Total Pipeline Value</span>
          <div className="text-xl font-bold text-ink-primary mt-1">${(totalPipeline / 1000).toFixed(0)}k</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">+18.5% vs previous quarter</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Weighted Forecast</span>
          <div className="text-xl font-bold text-ink-primary mt-1">${(weightedPipeline / 1000).toFixed(0)}k</div>
          <span className="text-[11px] text-primary font-semibold mt-1 block">risk-adjusted expected close</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Win Conversion Rate</span>
          <div className="text-xl font-bold text-ink-primary mt-1">68.4%</div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">benchmark 55%</span>
        </div>
        <div className="bg-surface-card p-4 rounded-xl border border-line shadow-xs">
          <span className="text-ink-secondary text-xs font-medium">Average Deal Cycle</span>
          <div className="text-xl font-bold text-ink-primary mt-1">24.2 Days</div>
          <span className="text-[11px] text-ink-muted mt-1 block">from lead capture to signature</span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search deals or organizations..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-surface-card border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary transition"
        />
      </div>

      {/* VIEW 1: Full Kanban Pipeline Board */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3.5 overflow-x-auto pb-4">
          {(['DISCOVERY', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'] as DealStage[]).map((stage) => {
            const stageDeals = filteredDeals.filter((d) => d.stage === stage);
            const stageSum = stageDeals.reduce((acc, d) => acc + d.value, 0);
            const conf = STAGE_CONFIG[stage];

            return (
              <div
                key={stage}
                className="bg-surface-subtle/80 rounded-2xl p-3 border border-line min-w-[230px] flex flex-col justify-between"
              >
                <div>
                  {/* Column Header */}
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${conf.dot}`} />
                      <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wide">
                        {conf.label}
                      </h3>
                    </div>
                    <span className="text-[10px] font-bold bg-white border border-line text-ink-secondary px-1.5 py-0.2 rounded-md">
                      {stageDeals.length}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-ink-secondary mb-3">
                    ${stageSum.toLocaleString()}
                  </div>

                  {/* Deals in stage */}
                  <div className="space-y-2.5">
                    {stageDeals.map((deal) => (
                      <div
                        key={deal.id}
                        onClick={() => setActiveDeal(deal)}
                        className="bg-surface-card p-3 rounded-xl border border-line shadow-xs hover:border-primary/50 hover:shadow-card transition cursor-pointer space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-ink-primary text-xs">
                            ${deal.value.toLocaleString()}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                              deal.priority === 'URGENT'
                                ? 'bg-rose-50 text-rose-700'
                                : deal.priority === 'HIGH'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {deal.priority}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-semibold text-ink-primary leading-tight hover:text-primary">
                            {deal.title}
                          </h4>
                          <p className="text-[11px] text-ink-secondary mt-0.5">{deal.company}</p>
                        </div>

                        <div className="pt-2 border-t border-line-soft flex items-center justify-between text-[10px] text-ink-muted">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {deal.expectedClose}
                          </span>
                          <span className="font-semibold text-ink-secondary">{deal.probability}% win</span>
                        </div>

                        {stage !== 'WON' && stage !== 'LOST' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              advanceStage(deal.id);
                            }}
                            className="w-full mt-1 py-1 bg-surface-subtle hover:bg-primary-soft hover:text-primary border border-line rounded-lg text-[10px] font-semibold text-ink-secondary flex items-center justify-center gap-1 transition"
                          >
                            <span>Advance Stage</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setShowAddModal(true)}
                  className="mt-3 w-full py-1.5 text-center border border-dashed border-line rounded-xl text-[11px] font-medium text-ink-secondary hover:text-ink-primary hover:bg-surface-card transition"
                >
                  + Add Deal
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: Table View */}
      {viewMode === 'table' && (
        <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Deal Opportunity</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Deal Amount</th>
                  <th className="py-3 px-4">Win Probability</th>
                  <th className="py-3 px-4">Expected Close</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredDeals.map((deal) => {
                  const conf = STAGE_CONFIG[deal.stage];
                  return (
                    <tr
                      key={deal.id}
                      onClick={() => setActiveDeal(deal)}
                      className="hover:bg-surface-subtle/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-semibold text-ink-primary hover:text-primary">
                        {deal.title}
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary">{deal.company}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${conf.color}`}>
                          {conf.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-ink-primary">
                        ${deal.value.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-ink-secondary">
                        {deal.probability}%
                      </td>
                      <td className="py-3.5 px-4 text-ink-muted">{deal.expectedClose}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                            {deal.owner.avatar}
                          </span>
                          <span className="text-ink-primary">{deal.owner.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setActiveDeal(deal)}
                          className="px-2.5 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-[11px] font-semibold"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEAL DETAIL SLIDE-OVER */}
      {activeDeal && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs" onClick={() => setActiveDeal(null)} />
          <div className="relative w-full max-w-lg bg-surface-card shadow-2xl border-l border-line h-full flex flex-col justify-between z-10 animate-in slide-in-from-right duration-200">
            <div className="p-6 border-b border-line bg-surface-subtle/40">
              <div className="flex items-center justify-between mb-3">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STAGE_CONFIG[activeDeal.stage].color}`}>
                  {STAGE_CONFIG[activeDeal.stage].label}
                </span>
                <button onClick={() => setActiveDeal(null)} className="p-1 text-ink-muted hover:text-ink-primary">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h2 className="text-lg font-bold text-ink-primary">{activeDeal.title}</h2>
              <div className="flex items-center gap-2 text-xs text-ink-secondary mt-1">
                <Building2 className="w-3.5 h-3.5 text-ink-muted" />
                <span>{activeDeal.company}</span>
              </div>
              <div className="text-2xl font-black text-ink-primary mt-3">
                ${activeDeal.value.toLocaleString()}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              <div className="bg-surface-subtle/60 p-4 rounded-xl border border-line space-y-2">
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Win Probability</span>
                  <span className="font-bold text-ink-primary">{activeDeal.probability}%</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Expected Close Date</span>
                  <span className="font-semibold text-ink-primary">{activeDeal.expectedClose}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-line">
                  <span className="text-ink-muted">Deal Owner</span>
                  <span className="font-semibold text-ink-primary">{activeDeal.owner.name}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-ink-muted">Priority</span>
                  <span className="font-bold text-ink-primary">{activeDeal.priority}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">Next Scheduled Activity</h3>
                <div className="p-3.5 rounded-xl border border-line bg-surface-card flex items-center gap-2 text-ink-primary">
                  <Clock className="w-4 h-4 text-primary" />
                  <span>{activeDeal.nextActivity}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">Deal Notes</h3>
                <div className="p-3.5 rounded-xl border border-line bg-surface-card text-ink-primary leading-relaxed">
                  {activeDeal.notes}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-line bg-surface-subtle/40 flex items-center justify-between text-xs">
              <button
                onClick={() => {
                  advanceStage(activeDeal.id);
                  setActiveDeal(null);
                }}
                className="px-3 py-1.5 bg-primary text-white rounded-xl font-semibold hover:bg-primary-hover"
              >
                Advance Stage →
              </button>
              <button
                onClick={() => {
                  setDeals((prev) => prev.filter((d) => d.id !== activeDeal.id));
                  setActiveDeal(null);
                }}
                className="text-rose-600 font-semibold hover:underline"
              >
                Archive Deal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE DEAL MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-ink-primary">Add Pipeline Deal</h2>
              <button onClick={() => setShowAddModal(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDeal} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-secondary font-medium mb-1">Deal Title *</label>
                <input
                  type="text"
                  required
                  value={dealTitle}
                  onChange={(e) => setDealTitle(e.target.value)}
                  placeholder="e.g. Commercial Logistics Warehouse 4"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-ink-secondary font-medium mb-1">Associated Company *</label>
                <input
                  type="text"
                  required
                  value={dealCompany}
                  onChange={(e) => setDealCompany(e.target.value)}
                  placeholder="e.g. Vance Refrigeration Corp"
                  className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Deal Amount ($)</label>
                  <input
                    type="number"
                    value={dealValue}
                    onChange={(e) => setDealValue(e.target.value)}
                    placeholder="75000"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Initial Stage</label>
                  <select
                    value={dealStage}
                    onChange={(e) => setDealStage(e.target.value as DealStage)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="DISCOVERY">Discovery</option>
                    <option value="QUALIFIED">Qualified</option>
                    <option value="PROPOSAL">Proposal</option>
                    <option value="NEGOTIATION">Negotiation</option>
                    <option value="WON">Closed Won</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-ink-secondary font-medium mb-1">Target Close Date</label>
                <input
                  type="date"
                  value={dealCloseDate}
                  onChange={(e) => setDealCloseDate(e.target.value)}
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
                  Create Deal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
