'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Building2,
  Check,
  ChevronRight,
  User,
  DollarSign,
  Calendar,
  Layers,
  ArrowRight,
  MessageSquare,
  FileCode,
  Tag,
  ExternalLink,
  GraduationCap,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
} from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';

type RequestStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'IN_DEVELOPMENT'
  | 'TESTING'
  | 'DEPLOYED'
  | 'REJECTED';

interface FeatureRequest {
  id: string;
  tenantName: string;
  tenantSlug: string;
  industry: IndustryType;
  title: string;
  description: string;
  scope: 'TENANT_CUSTOM' | 'INDUSTRY_CORE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: RequestStatus;
  quotedPrice: number;
  estimatedDays: number;
  assignedEngineer: string;
  submittedAt: string;
  requestedBy: string;
}

const INITIAL_REQUESTS: FeatureRequest[] = [
  {
    id: 'REQ-1042',
    tenantName: 'Horizon Academy & Institute',
    tenantSlug: 'horizon-academy',
    industry: IndustryType.EDUCATION,
    title: 'Biometric Face-ID Attendance Integration with Kiosk Hardware',
    description:
      'Direct API gateway sync with ZKTeco facial recognition cameras at school entrance gates to automatically update student and faculty daily attendance ledgers in real-time.',
    scope: 'INDUSTRY_CORE',
    priority: 'HIGH',
    status: 'IN_DEVELOPMENT',
    quotedPrice: 3500,
    estimatedDays: 14,
    assignedEngineer: 'Alexei V.',
    submittedAt: '2026-11-12',
    requestedBy: 'Prof. Julian Vance',
  },
  {
    id: 'REQ-1043',
    tenantName: 'Apex Real Estate Partners',
    tenantSlug: 'apex-realty',
    industry: IndustryType.REAL_ESTATE,
    title: 'Matterport 3D Digital Twin Viewer & Interactive Floorplans',
    description:
      'Embed interactive 3D virtual walkthroughs inside property listings with automatic hotspot tagging and broker contact cards.',
    scope: 'INDUSTRY_CORE',
    priority: 'MEDIUM',
    status: 'APPROVED',
    quotedPrice: 2200,
    estimatedDays: 8,
    assignedEngineer: 'Maria Santos',
    submittedAt: '2026-11-15',
    requestedBy: 'Sarah Connor',
  },
  {
    id: 'REQ-1044',
    tenantName: 'CareWell Polyclinics Group',
    tenantSlug: 'carewell-med',
    industry: IndustryType.HEALTHCARE,
    title: 'FHIR / HL7 Smart Health Records Electronic Exchange Gateway',
    description:
      'Federated health records interoperability connector allowing patient electronic health records to be securely transferred to state hospital networks.',
    scope: 'TENANT_CUSTOM',
    priority: 'CRITICAL',
    status: 'TESTING',
    quotedPrice: 6800,
    estimatedDays: 21,
    assignedEngineer: 'Devon Miller',
    submittedAt: '2026-10-28',
    requestedBy: 'Dr. Emily Chen',
  },
  {
    id: 'REQ-1045',
    tenantName: 'Bella Vista Gourmet & Suites',
    tenantSlug: 'bellavista-resort',
    industry: IndustryType.RESTAURANT_HOTEL,
    title: 'Kitchen Expediter Multi-Screen Kitchen Display System (KDS)',
    description:
      'Split KDS view for Cold Prep, Hot Line, and Expediter station with color-coded ticket timers (warning at 8 mins, critical at 15 mins).',
    scope: 'INDUSTRY_CORE',
    priority: 'HIGH',
    status: 'DEPLOYED',
    quotedPrice: 0,
    estimatedDays: 10,
    assignedEngineer: 'Chen Wei',
    submittedAt: '2026-10-14',
    requestedBy: 'Marco Rossi',
  },
  {
    id: 'REQ-1046',
    tenantName: 'Sunrise Wholesale Distro',
    tenantSlug: 'sunrise-wholesale',
    industry: IndustryType.RETAIL_WHOLESALE,
    title: 'Thermal Barcode Direct Printing over Bluetooth ESC/POS Protocol',
    description:
      'Support Zebra and Epson portable wireless thermal printers directly from mobile web dispatch view without requiring local print drivers.',
    scope: 'INDUSTRY_CORE',
    priority: 'MEDIUM',
    status: 'UNDER_REVIEW',
    quotedPrice: 1800,
    estimatedDays: 7,
    assignedEngineer: 'Unassigned',
    submittedAt: '2026-11-19',
    requestedBy: 'Rajesh Kumar',
  },
  {
    id: 'REQ-1047',
    tenantName: 'NovaScale Digital Studio',
    tenantSlug: 'novascale-agency',
    industry: IndustryType.SERVICE_AGENCY,
    title: 'Real-Time Figma Component Sync with Billable Milestone Checkpoints',
    description:
      'Webhook listener syncing client Figma design progress with automated invoice milestones in the agency dashboard.',
    scope: 'TENANT_CUSTOM',
    priority: 'LOW',
    status: 'SUBMITTED',
    quotedPrice: 2400,
    estimatedDays: 6,
    assignedEngineer: 'Unassigned',
    submittedAt: '2026-11-21',
    requestedBy: 'Alex Rivera',
  },
];

const STATUS_CONFIG: Record<
  RequestStatus,
  { label: string; color: string; badge: string; icon: any }
> = {
  SUBMITTED: { label: 'Submitted', color: 'text-slate-400', badge: 'bg-slate-800 text-slate-300', icon: Clock },
  UNDER_REVIEW: { label: 'Under Review', color: 'text-amber-400', badge: 'bg-amber-500/20 text-amber-400', icon: AlertCircle },
  APPROVED: { label: 'Approved', color: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-400', icon: CheckCircle2 },
  IN_DEVELOPMENT: { label: 'In Development', color: 'text-indigo-400', badge: 'bg-indigo-500/20 text-indigo-400', icon: FileCode },
  TESTING: { label: 'Testing / QA', color: 'text-purple-400', badge: 'bg-purple-500/20 text-purple-400', icon: Layers },
  DEPLOYED: { label: 'Deployed & Live', color: 'text-emerald-400', badge: 'bg-emerald-500/20 text-emerald-400', icon: CheckCircle2 },
  REJECTED: { label: 'Declined', color: 'text-rose-400', badge: 'bg-rose-500/20 text-rose-400', icon: XCircle },
};

export default function CustomFeatureRequestsPage() {
  const [requests, setRequests] = useState<FeatureRequest[]>(INITIAL_REQUESTS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [industryFilter, setIndustryFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [selectedRequest, setSelectedRequest] = useState<FeatureRequest | null>(null);

  const filtered = requests.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.tenantName.toLowerCase().includes(search.toLowerCase()) ||
      r.id.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const matchesInd = industryFilter === 'ALL' || r.industry === industryFilter;
    return matchesSearch && matchesStatus && matchesInd;
  });

  const handleUpdateStatus = (id: string, newStatus: RequestStatus) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );
    if (selectedRequest && selectedRequest.id === id) {
      setSelectedRequest((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
  };

  const PIPELINE_COLUMNS: RequestStatus[] = [
    'SUBMITTED',
    'UNDER_REVIEW',
    'APPROVED',
    'IN_DEVELOPMENT',
    'TESTING',
    'DEPLOYED',
  ];

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <Sparkles className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Tenant Custom Feature Request Pipeline</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded-md border border-amber-500/30">
                  {requests.filter((r) => r.status !== 'DEPLOYED' && r.status !== 'REJECTED').length} Active Requests
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Review, scope, approve, and track custom feature requests across all industry tenants.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1 rounded-lg transition ${viewMode === 'kanban' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
            >
              Pipeline Kanban
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 rounded-lg transition ${viewMode === 'table' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
            >
              List Ledger
            </button>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl">
        <div className="flex items-center space-x-2 flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search request ID, feature title, tenant..."
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 text-xs text-slate-300 focus:outline-none"
          >
            <option value="ALL">All Industries</option>
            {Object.values(INDUSTRY_REGISTRY)
              .filter((i) => i.id !== IndustryType.CUSTOM)
              .map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.name}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 overflow-x-auto pb-4">
          {PIPELINE_COLUMNS.map((colKey) => {
            const colConfig = STATUS_CONFIG[colKey];
            const colItems = filtered.filter((r) => r.status === colKey);

            return (
              <div key={colKey} className="bg-slate-900/80 border border-slate-800 rounded-2xl flex flex-col min-w-[240px]">
                {/* Column Header */}
                <div className="p-3 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={`w-2 h-2 rounded-full ${colKey === 'DEPLOYED' ? 'bg-emerald-400' : 'bg-indigo-400'}`}></span>
                    <span className="text-xs font-bold text-white uppercase tracking-wider">{colConfig.label}</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-950 rounded-full text-slate-400 border border-slate-800">
                    {colItems.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="p-2 space-y-2 flex-1 min-h-[500px]">
                  {colItems.length === 0 ? (
                    <div className="text-center py-10 text-[11px] text-slate-600">No requests in stage</div>
                  ) : (
                    colItems.map((item) => {
                      const indMeta = INDUSTRY_REGISTRY[item.industry] || INDUSTRY_REGISTRY[IndustryType.REAL_ESTATE];
                      const IndIcon = indMeta.icon;

                      return (
                        <div
                          key={item.id}
                          onClick={() => setSelectedRequest(item)}
                          className="bg-slate-950 border border-slate-800/80 hover:border-indigo-500/50 rounded-xl p-3 shadow-md cursor-pointer transition space-y-2 group"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono text-slate-400 font-semibold">{item.id}</span>
                            <span
                              className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded font-semibold ${
                                item.priority === 'CRITICAL'
                                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                  : item.priority === 'HIGH'
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {item.priority}
                            </span>
                          </div>

                          <h4 className="text-xs font-bold text-slate-100 group-hover:text-indigo-300 transition line-clamp-2">
                            {item.title}
                          </h4>

                          <div className="flex items-center space-x-1.5 text-[10px] text-slate-400">
                            <IndIcon className="w-3 h-3 text-indigo-400 shrink-0" />
                            <span className="truncate">{item.tenantName}</span>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-900 text-[10px] font-mono">
                            <span className="text-emerald-400 font-bold">
                              {item.quotedPrice > 0 ? `$${item.quotedPrice}` : 'CORE / FREE'}
                            </span>
                            <span className="text-slate-500">{item.estimatedDays}d est.</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <table className="w-full text-left border-collapse text-sm text-slate-300">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-xs uppercase font-mono tracking-wider text-slate-400">
                <th className="py-3 px-6">Request & Title</th>
                <th className="py-3 px-4">Organization & Industry</th>
                <th className="py-3 px-4">Scope & Priority</th>
                <th className="py-3 px-4">Quote & Timeframe</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((item) => {
                const colConfig = STATUS_CONFIG[item.status];
                const indMeta = INDUSTRY_REGISTRY[item.industry] || INDUSTRY_REGISTRY[IndustryType.REAL_ESTATE];
                const IndIcon = indMeta.icon;

                return (
                  <tr key={item.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-4 px-6">
                      <div className="text-xs font-mono font-bold text-indigo-400">{item.id}</div>
                      <div className="font-semibold text-white text-xs mt-0.5">{item.title}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{item.description}</div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="text-xs font-medium text-white">{item.tenantName}</div>
                      <div className="flex items-center space-x-1 text-[11px] text-slate-400 mt-0.5">
                        <IndIcon className="w-3 h-3 text-indigo-400" />
                        <span>{indMeta.name}</span>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-300">
                        {item.scope}
                      </span>
                      <div className="text-[10px] font-mono text-slate-400 mt-1 uppercase">
                        Priority: {item.priority}
                      </div>
                    </td>

                    <td className="py-4 px-4 font-mono text-xs">
                      <div className="text-emerald-400 font-bold">
                        {item.quotedPrice > 0 ? `$${item.quotedPrice}` : 'Included'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.estimatedDays} days sprint</div>
                    </td>

                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-mono ${colConfig.badge}`}>
                        <span>{colConfig.label}</span>
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => setSelectedRequest(item)}
                        className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs transition"
                      >
                        Inspect Request
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* DETAIL & APPROVAL DRAWER */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex justify-end">
          <div className="bg-slate-900 border-l border-slate-800 w-full max-w-xl h-full flex flex-col justify-between shadow-2xl p-6 overflow-y-auto space-y-6">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono font-bold text-indigo-400">{selectedRequest.id}</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-xs font-mono text-slate-400">{selectedRequest.submittedAt}</span>
                </div>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="text-slate-400 hover:text-white text-xs font-mono"
                >
                  Close [ESC]
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <h2 className="text-lg font-bold text-white leading-snug">{selectedRequest.title}</h2>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5 text-xs">
                  <div className="text-slate-400">Requesting Organization:</div>
                  <div className="font-semibold text-white flex items-center space-x-2">
                    <Building2 className="w-4 h-4 text-indigo-400" />
                    <span>{selectedRequest.tenantName}</span>
                    <span className="text-[10px] font-mono text-slate-500">({selectedRequest.industry})</span>
                  </div>
                  <div className="text-slate-400 pt-1">Contact: {selectedRequest.requestedBy}</div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono uppercase text-slate-400">Specification & Objective</label>
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    {selectedRequest.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                    <div className="text-[10px] font-mono text-slate-500 uppercase">Commercial Quote</div>
                    <div className="text-lg font-mono font-bold text-emerald-400 mt-1">
                      {selectedRequest.quotedPrice > 0 ? `$${selectedRequest.quotedPrice}` : '$0 (Core)'}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                    <div className="text-[10px] font-mono text-slate-500 uppercase">Estimated Dev Sprint</div>
                    <div className="text-lg font-mono font-bold text-white mt-1">
                      {selectedRequest.estimatedDays} Business Days
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <label className="text-xs font-mono uppercase text-slate-400">Pipeline Stage Transition</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        'SUBMITTED',
                        'UNDER_REVIEW',
                        'APPROVED',
                        'IN_DEVELOPMENT',
                        'TESTING',
                        'DEPLOYED',
                      ] as RequestStatus[]
                    ).map((st) => (
                      <button
                        key={st}
                        onClick={() => handleUpdateStatus(selectedRequest.id, st)}
                        className={`p-2 rounded-xl text-xs font-medium border text-center transition ${
                          selectedRequest.status === st
                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {STATUS_CONFIG[st].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-between">
              <button
                onClick={() => handleUpdateStatus(selectedRequest.id, 'REJECTED')}
                className="px-4 py-2 border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 rounded-xl text-xs font-medium transition"
              >
                Reject Request
              </button>
              <button
                onClick={() => setSelectedRequest(null)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-medium shadow-lg transition"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
