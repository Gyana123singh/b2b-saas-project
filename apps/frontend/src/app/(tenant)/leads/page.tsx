'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Filter,
  Plus,
  LayoutGrid,
  Table as TableIcon,
  ChevronDown,
  Check,
  X,
  Phone,
  Mail,
  Calendar,
  Building2,
  DollarSign,
  Sparkles,
  ArrowRight,
  MoreVertical,
  SlidersHorizontal,
  Flame,
  CheckCircle2,
  Clock,
  Send,
  FileText,
  Trash2,
  ExternalLink,
  UserCheck,
  CheckSquare,
  Layers,
  Download,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';

export interface ILead {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: LeadStatus;
  source: 'Organic Search' | 'LinkedIn' | 'Referral' | 'Outbound' | 'Event';
  priority: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
  score: number;
  dealValue: number;
  assignedTo: { name: string; avatar: string; email: string };
  createdAt: string;
  lastContacted: string;
  notes: Array<{ id: string; author: string; text: string; date: string }>;
  customFields: Record<string, string>;
}

const INITIAL_LEADS: ILead[] = [
  {
    id: 'lead-101',
    name: 'Robert Vance',
    company: 'Vance Refrigeration Corp',
    email: 'robert@vancerefrig.com',
    phone: '+1 (555) 019-2834',
    status: 'QUALIFIED',
    source: 'LinkedIn',
    priority: 'HIGH',
    score: 92,
    dealValue: 75000,
    assignedTo: { name: 'Alex Chen', avatar: 'AC', email: 'alex@apexrealestate.com' },
    createdAt: '2026-06-12',
    lastContacted: '2 hours ago',
    notes: [
      { id: 'n1', author: 'Alex Chen', text: 'Spoke with CFO. Interested in 4,500 sq ft industrial park warehouse lease.', date: 'Today, 10:15 AM' },
      { id: 'n2', author: 'Sarah Connor', text: 'Sent formal spec sheet and zoning compliance certificate.', date: 'Yesterday' },
    ],
    customFields: {
      'Target Property': 'Logistics Hub Zone 4',
      'Timeline': 'Q3 2026',
      'Budget Ceiling': '$85,000 / yr',
    },
  },
  {
    id: 'lead-102',
    name: 'Eleanor Shellstrop',
    company: 'Good Place Sustainable Living',
    email: 'eleanor@goodplace.io',
    phone: '+1 (555) 014-9921',
    status: 'PROPOSAL',
    source: 'Organic Search',
    priority: 'URGENT',
    score: 96,
    dealValue: 180000,
    assignedTo: { name: 'Elena Rostova', avatar: 'ER', email: 'elena@apexrealestate.com' },
    createdAt: '2026-06-10',
    lastContacted: 'Yesterday',
    notes: [
      { id: 'n3', author: 'Elena Rostova', text: 'Delivered customized eco-building design proposal. Decision committee meets Thursday.', date: 'Yesterday' },
    ],
    customFields: {
      'Target Property': 'Eco-Park Suites 12A',
      'Timeline': 'Immediate',
      'Budget Ceiling': '$200,000',
    },
  },
  {
    id: 'lead-103',
    name: 'Marcus Brody',
    company: 'Heritage Antiquities Group',
    email: 'marcus@heritagegroup.org',
    phone: '+1 (555) 018-4455',
    status: 'NEW',
    source: 'Referral',
    priority: 'MEDIUM',
    score: 68,
    dealValue: 45000,
    assignedTo: { name: 'Alex Chen', avatar: 'AC', email: 'alex@apexrealestate.com' },
    createdAt: '2026-06-14',
    lastContacted: 'Not contacted',
    notes: [],
    customFields: {
      'Target Property': 'Historic Downtown Retail',
      'Timeline': 'Q4 2026',
      'Budget Ceiling': '$50,000',
    },
  },
  {
    id: 'lead-104',
    name: 'Dr. Sarah Smith',
    company: 'CareWell Polyclinic Network',
    email: 'ssmith@carewellclinics.com',
    phone: '+1 (555) 017-8822',
    status: 'NEGOTIATION',
    source: 'Outbound',
    priority: 'URGENT',
    score: 98,
    dealValue: 240000,
    assignedTo: { name: 'Elena Rostova', avatar: 'ER', email: 'elena@apexrealestate.com' },
    createdAt: '2026-06-02',
    lastContacted: '3 hours ago',
    notes: [
      { id: 'n4', author: 'Elena Rostova', text: 'Finalizing medical gas pipeline fixture covenants in lease agreement.', date: '3 hours ago' },
    ],
    customFields: {
      'Target Property': 'Medical Center Wing B',
      'Timeline': 'Q3 2026',
      'Budget Ceiling': '$250,000',
    },
  },
  {
    id: 'lead-105',
    name: 'Julian Henderson',
    company: 'Apex Horizon Ventures',
    email: 'jhenderson@horizonvc.co',
    phone: '+1 (555) 011-3390',
    status: 'CONTACTED',
    source: 'Event',
    priority: 'HIGH',
    score: 84,
    dealValue: 120000,
    assignedTo: { name: 'David Kim', avatar: 'DK', email: 'david@apexrealestate.com' },
    createdAt: '2026-06-11',
    lastContacted: '2 days ago',
    notes: [
      { id: 'n5', author: 'David Kim', text: 'Initial discovery call completed. Requested site visit for senior partners.', date: '2 days ago' },
    ],
    customFields: {
      'Target Property': 'Skyline Executive Floors',
      'Timeline': 'Q3 2026',
      'Budget Ceiling': '$150,000',
    },
  },
  {
    id: 'lead-106',
    name: 'Tanya Morales',
    company: 'FreshBite Cloud Kitchens',
    email: 'tmorales@freshbite.com',
    phone: '+1 (555) 016-7788',
    status: 'WON',
    source: 'Referral',
    priority: 'MEDIUM',
    score: 99,
    dealValue: 95000,
    assignedTo: { name: 'Alex Chen', avatar: 'AC', email: 'alex@apexrealestate.com' },
    createdAt: '2026-05-20',
    lastContacted: '1 day ago',
    notes: [
      { id: 'n6', author: 'Alex Chen', text: 'Contract signed. Security deposit received via Stripe ACH.', date: '1 day ago' },
    ],
    customFields: {
      'Target Property': 'Commercial Kitchen Block 7',
      'Timeline': 'Completed',
      'Budget Ceiling': '$95,000',
    },
  },
];

const STATUS_CONFIG: Record<LeadStatus, { label: string; bg: string; text: string; dot: string }> = {
  NEW: { label: 'New Lead', bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500' },
  CONTACTED: { label: 'Contacted', bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-500' },
  QUALIFIED: { label: 'Qualified', bg: 'bg-indigo-50', text: 'text-indigo-700', dot: 'bg-indigo-500' },
  PROPOSAL: { label: 'Proposal Sent', bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500' },
  NEGOTIATION: { label: 'Negotiation', bg: 'bg-rose-50', text: 'text-rose-700', dot: 'bg-rose-500' },
  WON: { label: 'Closed Won', bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  LOST: { label: 'Closed Lost', bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400' },
};

export default function LeadsManagementPage() {
  const { activeTenant } = useAuthStore();
  
  // View mode: table or kanban
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  
  // Leads data state
  const [leads, setLeads] = useState<ILead[]>(INITIAL_LEADS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [selectedPriority, setSelectedPriority] = useState<string>('ALL');
  
  // Selection state
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  
  // Drawer state
  const [activeLead, setActiveLead] = useState<ILead | null>(null);
  const [drawerTab, setDrawerTab] = useState<'OVERVIEW' | 'TIMELINE' | 'NOTES' | 'TASKS'>('OVERVIEW');
  const [newNoteText, setNewNoteText] = useState('');

  // Add lead modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadCompany, setNewLeadCompany] = useState('');
  const [newLeadEmail, setNewLeadEmail] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadValue, setNewLeadValue] = useState('50000');
  const [newLeadSource, setNewLeadSource] = useState<'Organic Search' | 'LinkedIn' | 'Referral' | 'Outbound' | 'Event'>('LinkedIn');

  // Filtered leads
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchesSearch =
        lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.email.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = selectedStatus === 'ALL' || lead.status === selectedStatus;
      const matchesSource = selectedSource === 'ALL' || lead.source === selectedSource;
      const matchesPriority = selectedPriority === 'ALL' || lead.priority === selectedPriority;

      return matchesSearch && matchesStatus && matchesSource && matchesPriority;
    });
  }, [leads, searchQuery, selectedStatus, selectedSource, selectedPriority]);

  // Bulk actions
  const toggleSelectAll = () => {
    if (selectedLeadIds.length === filteredLeads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(filteredLeads.map((l) => l.id));
    }
  };

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Change status of a lead
  const updateLeadStatus = (leadId: string, nextStatus: LeadStatus) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status: nextStatus } : l))
    );
    if (activeLead && activeLead.id === leadId) {
      setActiveLead((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
  };

  // Add note to active lead
  const handleAddNote = () => {
    if (!newNoteText.trim() || !activeLead) return;
    const newNote = {
      id: `n-${Date.now()}`,
      author: 'You',
      text: newNoteText.trim(),
      date: 'Just now',
    };
    const updatedLead = {
      ...activeLead,
      notes: [newNote, ...activeLead.notes],
    };
    setActiveLead(updatedLead);
    setLeads((prev) => prev.map((l) => (l.id === activeLead.id ? updatedLead : l)));
    setNewNoteText('');
  };

  // Create lead handler
  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName || !newLeadCompany) return;

    const created: ILead = {
      id: `lead-${Date.now()}`,
      name: newLeadName,
      company: newLeadCompany,
      email: newLeadEmail || `${newLeadName.toLowerCase().replace(/\s+/g, '')}@example.com`,
      phone: newLeadPhone || '+1 (555) 000-1122',
      status: 'NEW',
      source: newLeadSource,
      priority: 'HIGH',
      score: 75,
      dealValue: Number(newLeadValue) || 50000,
      assignedTo: { name: 'Alex Chen', avatar: 'AC', email: 'alex@apexrealestate.com' },
      createdAt: new Date().toISOString().split('T')[0],
      lastContacted: 'Just created',
      notes: [
        { id: `n-${Date.now()}`, author: 'System', text: 'Lead manually registered into BusinessOS CRM.', date: 'Just now' },
      ],
      customFields: {
        'Target Property': 'General Inquiry',
        'Timeline': 'Standard',
      },
    };

    setLeads([created, ...leads]);
    setShowAddModal(false);
    setNewLeadName('');
    setNewLeadCompany('');
    setNewLeadEmail('');
    setNewLeadPhone('');
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* =========================================================================
          PAGE HEADER & CONTROLS
         ========================================================================= */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Leads Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {filteredLeads.length} Total
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Capture, score, and nurture enterprise inquiries across {activeTenant?.name || 'Apex Real Estate Partners'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Table / Kanban Toggle */}
          <div className="inline-flex bg-surface-subtle p-1 rounded-xl border border-line">
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'table' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'kanban' ? 'bg-surface-card text-ink-primary shadow-xs' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          FILTER TOOLBAR
         ========================================================================= */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-3 flex-wrap">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads, companies, emails..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-surface-card transition"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-2.5 text-ink-muted hover:text-ink-primary">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Dropdown Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">New Lead</option>
            <option value="CONTACTED">Contacted</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="PROPOSAL">Proposal Sent</option>
            <option value="NEGOTIATION">Negotiation</option>
            <option value="WON">Closed Won</option>
            <option value="LOST">Closed Lost</option>
          </select>

          {/* Source Dropdown Filter */}
          <select
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Sources</option>
            <option value="Organic Search">Organic Search</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Referral">Direct Referral</option>
            <option value="Outbound">Outbound</option>
            <option value="Event">Event</option>
          </select>

          {/* Priority Filter */}
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="text-xs bg-surface-subtle border border-line rounded-xl px-3 py-2 text-ink-primary focus:outline-none focus:border-primary"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {(selectedStatus !== 'ALL' || selectedSource !== 'ALL' || selectedPriority !== 'ALL' || searchQuery) && (
            <button
              onClick={() => {
                setSelectedStatus('ALL');
                setSelectedSource('ALL');
                setSelectedPriority('ALL');
                setSearchQuery('');
              }}
              className="text-xs text-primary font-semibold hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line text-ink-secondary hover:text-ink-primary text-xs font-medium hover:bg-surface-subtle transition">
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          BULK ACTIONS BAR (Visible when items selected)
         ========================================================================= */}
      {selectedLeadIds.length > 0 && (
        <div className="bg-primary text-white px-4 py-2.5 rounded-xl shadow-md flex items-center justify-between text-xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2">
            <span className="font-bold">{selectedLeadIds.length}</span>
            <span>leads selected across table</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setLeads((prev) =>
                  prev.map((l) => (selectedLeadIds.includes(l.id) ? { ...l, status: 'QUALIFIED' } : l))
                );
                setSelectedLeadIds([]);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 font-medium transition"
            >
              Mark Qualified
            </button>
            <button
              onClick={() => {
                setLeads((prev) => prev.filter((l) => !selectedLeadIds.includes(l.id)));
                setSelectedLeadIds([]);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-rose-600 font-medium transition"
            >
              Delete Selected
            </button>
            <button onClick={() => setSelectedLeadIds([])} className="p-1 hover:bg-white/20 rounded-md">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 1: LEADS DATA TABLE
         ========================================================================= */}
      {viewMode === 'table' && (
        <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={selectedLeadIds.length === filteredLeads.length && filteredLeads.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded text-primary focus:ring-0 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4">Lead & Organization</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority / Score</th>
                  <th className="py-3 px-4">Deal Value</th>
                  <th className="py-3 px-4">Assigned Rep</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredLeads.map((lead) => {
                  const statusInfo = STATUS_CONFIG[lead.status];
                  const isSelected = selectedLeadIds.includes(lead.id);

                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-surface-subtle/70 transition-colors group cursor-pointer ${
                        isSelected ? 'bg-primary-soft/40' : ''
                      }`}
                      onClick={() => setActiveLead(lead)}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectLead(lead.id)}
                          className="rounded text-primary focus:ring-0 cursor-pointer"
                        />
                      </td>

                      {/* Lead & Company */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-primary-soft text-primary-dark flex items-center justify-center font-bold text-xs shrink-0">
                            {lead.name.split(' ').map((n) => n[0]).join('')}
                          </div>
                          <div>
                            <span className="font-semibold text-ink-primary hover:text-primary transition">
                              {lead.name}
                            </span>
                            <div className="flex items-center gap-1.5 text-ink-secondary text-[11px] mt-0.5">
                              <Building2 className="w-3 h-3 text-ink-muted" />
                              <span>{lead.company}</span>
                              <span>•</span>
                              <span className="text-ink-muted">{lead.source}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3.5 px-4">
                        <div className="text-ink-primary font-medium">{lead.email}</div>
                        <div className="text-ink-secondary text-[11px] mt-0.5">{lead.phone}</div>
                      </td>

                      {/* Status with Inline Badge Changer */}
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="relative inline-block group/status">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusInfo.bg} ${statusInfo.text} cursor-pointer hover:shadow-xs`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                            {statusInfo.label}
                            <ChevronDown className="w-3 h-3 opacity-60" />
                          </span>

                          {/* Quick status selector flyout */}
                          <div className="hidden group-hover/status:block absolute left-0 top-full mt-1 bg-surface-card border border-line rounded-xl shadow-lg p-1.5 z-20 w-36">
                            {(Object.keys(STATUS_CONFIG) as LeadStatus[]).map((st) => (
                              <button
                                key={st}
                                onClick={() => updateLeadStatus(lead.id, st)}
                                className={`w-full text-left px-2 py-1 rounded-lg text-[11px] font-medium flex items-center justify-between hover:bg-surface-subtle ${
                                  lead.status === st ? 'text-primary font-bold' : 'text-ink-primary'
                                }`}
                              >
                                <span>{STATUS_CONFIG[st].label}</span>
                                {lead.status === st && <Check className="w-3 h-3 text-primary" />}
                              </button>
                            ))}
                          </div>
                        </div>
                      </td>

                      {/* Priority / Score */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              lead.priority === 'URGENT'
                                ? 'bg-rose-50 text-rose-700'
                                : lead.priority === 'HIGH'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {lead.priority}
                          </span>
                          <span className="text-[11px] font-semibold text-ink-secondary">
                            {lead.score}/100
                          </span>
                        </div>
                      </td>

                      {/* Deal Value */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-ink-primary">
                          ${lead.dealValue.toLocaleString()}
                        </span>
                      </td>

                      {/* Assigned Rep */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                            {lead.assignedTo.avatar}
                          </div>
                          <span className="text-ink-secondary font-medium text-[11px]">
                            {lead.assignedTo.name}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setActiveLead(lead)}
                            className="px-2.5 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-[11px] font-semibold transition"
                          >
                            Open Drawer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="p-4 border-t border-line flex items-center justify-between text-xs text-ink-secondary bg-surface-card">
            <span>Showing {filteredLeads.length} of {leads.length} total leads</span>
            <div className="flex items-center gap-1">
              <button disabled className="px-2.5 py-1 rounded-lg border border-line text-ink-muted disabled:opacity-40">Previous</button>
              <button className="px-2.5 py-1 rounded-lg bg-primary text-white font-semibold">1</button>
              <button className="px-2.5 py-1 rounded-lg border border-line text-ink-secondary hover:bg-surface-subtle">2</button>
              <button className="px-2.5 py-1 rounded-lg border border-line text-ink-secondary hover:bg-surface-subtle">Next</button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 2: LEADS KANBAN BOARD
         ========================================================================= */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 overflow-x-auto pb-4">
          {(['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON'] as LeadStatus[]).map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.status === stage);
            const totalStageValue = stageLeads.reduce((acc, curr) => acc + curr.dealValue, 0);
            const config = STATUS_CONFIG[stage];

            return (
              <div key={stage} className="bg-surface-subtle/80 rounded-2xl p-3 border border-line min-w-[240px] flex flex-col justify-between">
                <div>
                  {/* Column Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${config.dot}`} />
                      <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wide">
                        {config.label}
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold bg-white border border-line text-ink-secondary px-1.5 py-0.2 rounded-md">
                      {stageLeads.length}
                    </span>
                  </div>

                  <div className="text-[11px] text-ink-secondary mb-3">
                    ${totalStageValue.toLocaleString()} pipeline
                  </div>

                  {/* Cards List */}
                  <div className="space-y-2.5">
                    {stageLeads.map((card) => (
                      <div
                        key={card.id}
                        onClick={() => setActiveLead(card)}
                        className="bg-surface-card p-3 rounded-xl border border-line shadow-xs hover:border-primary/50 hover:shadow-card transition-all cursor-pointer space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                              card.priority === 'URGENT' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {card.priority}
                          </span>
                          <span className="text-[11px] font-bold text-primary">
                            ${card.dealValue.toLocaleString()}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-ink-primary leading-tight hover:text-primary">
                            {card.name}
                          </h4>
                          <p className="text-[11px] text-ink-secondary truncate mt-0.5">
                            {card.company}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-line-soft flex items-center justify-between text-[11px] text-ink-muted">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{card.lastContacted}</span>
                          </div>
                          <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[9px] font-bold">
                            {card.assignedTo.avatar}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setShowAddModal(true)}
                  className="mt-3 w-full py-2 text-center border border-dashed border-line rounded-xl text-[11px] font-semibold text-ink-secondary hover:text-ink-primary hover:bg-surface-card transition"
                >
                  + Add to {config.label}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* =========================================================================
          SLIDE-OVER LEAD DETAIL DRAWER (Attio / Linear Style)
         ========================================================================= */}
      {activeLead && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs transition-opacity"
            onClick={() => setActiveLead(null)}
          />

          {/* Drawer Content */}
          <div className="relative w-full max-w-xl bg-surface-card shadow-2xl border-l border-line h-full flex flex-col justify-between z-10 animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="p-6 border-b border-line bg-surface-subtle/40">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_CONFIG[activeLead.status].bg} ${STATUS_CONFIG[activeLead.status].text}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[activeLead.status].dot}`} />
                    {STATUS_CONFIG[activeLead.status].label}
                  </span>
                  <span className="text-xs text-ink-muted">Score: {activeLead.score}/100</span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/deals"
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary text-white rounded-xl text-xs font-semibold shadow-xs hover:bg-primary-hover transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Convert to Deal</span>
                  </Link>
                  <button
                    onClick={() => setActiveLead(null)}
                    className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h2 className="text-xl font-bold text-ink-primary">{activeLead.name}</h2>
              <div className="flex items-center gap-2 text-xs text-ink-secondary mt-1">
                <Building2 className="w-3.5 h-3.5 text-ink-muted" />
                <span className="font-medium text-ink-primary">{activeLead.company}</span>
                <span>•</span>
                <span>Deal Potential: <strong className="text-ink-primary">${activeLead.dealValue.toLocaleString()}</strong></span>
              </div>

              {/* Quick Communication Action Bar */}
              <div className="mt-4 flex items-center gap-2 pt-3 border-t border-line">
                <a
                  href={`tel:${activeLead.phone}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-xs font-semibold transition"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Call Phone</span>
                </a>
                <a
                  href={`mailto:${activeLead.email}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-xs font-semibold transition"
                >
                  <Mail className="w-3.5 h-3.5 text-primary" />
                  <span>Send Email</span>
                </a>
                <button
                  onClick={() => {
                    const nextSt: Record<LeadStatus, LeadStatus> = {
                      NEW: 'CONTACTED',
                      CONTACTED: 'QUALIFIED',
                      QUALIFIED: 'PROPOSAL',
                      PROPOSAL: 'NEGOTIATION',
                      NEGOTIATION: 'WON',
                      WON: 'WON',
                      LOST: 'NEW',
                    };
                    updateLeadStatus(activeLead.id, nextSt[activeLead.status]);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-xs font-semibold transition"
                >
                  <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
                  <span>Advance Stage</span>
                </button>
              </div>

              {/* Drawer Tabs */}
              <div className="flex items-center gap-4 mt-4 text-xs font-semibold border-b border-line -mb-6">
                {(['OVERVIEW', 'TIMELINE', 'NOTES', 'TASKS'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setDrawerTab(t)}
                    className={`pb-2.5 transition border-b-2 ${
                      drawerTab === t
                        ? 'border-primary text-primary font-bold'
                        : 'border-transparent text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {drawerTab === 'OVERVIEW' && (
                <div className="space-y-6">
                  {/* Lead Metadata Grid */}
                  <div className="bg-surface-subtle/50 p-4 rounded-xl border border-line space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">Record Metadata</h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-ink-muted block text-[11px]">Assigned Representative</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                            {activeLead.assignedTo.avatar}
                          </span>
                          <span className="font-semibold text-ink-primary">{activeLead.assignedTo.name}</span>
                        </div>
                      </div>
                      <div>
                        <span className="text-ink-muted block text-[11px]">Acquisition Source</span>
                        <span className="font-semibold text-ink-primary mt-0.5 block">{activeLead.source}</span>
                      </div>
                      <div>
                        <span className="text-ink-muted block text-[11px]">Primary Email</span>
                        <span className="font-semibold text-ink-primary mt-0.5 block">{activeLead.email}</span>
                      </div>
                      <div>
                        <span className="text-ink-muted block text-[11px]">Direct Phone</span>
                        <span className="font-semibold text-ink-primary mt-0.5 block">{activeLead.phone}</span>
                      </div>
                      <div>
                        <span className="text-ink-muted block text-[11px]">Created Date</span>
                        <span className="font-semibold text-ink-primary mt-0.5 block">{activeLead.createdAt}</span>
                      </div>
                      <div>
                        <span className="text-ink-muted block text-[11px]">Last Activity</span>
                        <span className="font-semibold text-ink-primary mt-0.5 block">{activeLead.lastContacted}</span>
                      </div>
                    </div>
                  </div>

                  {/* Industry Custom Fields */}
                  <div className="bg-surface-card p-4 rounded-xl border border-line space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                        {activeTenant?.industry || 'Real Estate'} Custom Attributes
                      </h3>
                      <Link href="/customization" className="text-[11px] text-primary hover:underline font-semibold">
                        Edit Schema
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      {Object.entries(activeLead.customFields).map(([key, val]) => (
                        <div key={key}>
                          <span className="text-ink-muted block text-[11px]">{key}</span>
                          <span className="font-semibold text-ink-primary mt-0.5 block">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recent Activity Snippet */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">Recent Engagements</h3>
                    <div className="space-y-2">
                      {activeLead.notes.map((n) => (
                        <div key={n.id} className="p-3 rounded-xl bg-surface-subtle border border-line text-xs">
                          <div className="flex items-center justify-between text-[11px] text-ink-secondary mb-1">
                            <span className="font-bold text-ink-primary">{n.author}</span>
                            <span>{n.date}</span>
                          </div>
                          <p className="text-ink-primary leading-relaxed">{n.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === 'NOTES' && (
                <div className="space-y-4">
                  {/* Note Creator */}
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Write an internal follow-up note or meeting summary..."
                      className="w-full p-3 text-xs bg-surface-subtle border border-line rounded-xl text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-surface-card"
                    />
                    <div className="flex justify-end">
                      <button
                        onClick={handleAddNote}
                        disabled={!newNoteText.trim()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg shadow-xs hover:bg-primary-hover disabled:opacity-50 transition"
                      >
                        <Send className="w-3 h-3" />
                        <span>Log Note</span>
                      </button>
                    </div>
                  </div>

                  {/* Notes List */}
                  <div className="space-y-2.5 pt-2">
                    {activeLead.notes.length === 0 ? (
                      <div className="text-center py-8 text-xs text-ink-muted">No notes recorded yet.</div>
                    ) : (
                      activeLead.notes.map((n) => (
                        <div key={n.id} className="p-3.5 rounded-xl border border-line bg-surface-card space-y-1 text-xs">
                          <div className="flex items-center justify-between text-[11px] text-ink-secondary">
                            <span className="font-bold text-ink-primary">{n.author}</span>
                            <span>{n.date}</span>
                          </div>
                          <p className="text-ink-primary leading-relaxed">{n.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {drawerTab === 'TIMELINE' && (
                <div className="space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-line">
                  {[
                    { action: 'Lead status updated to', target: STATUS_CONFIG[activeLead.status].label, time: '2 hours ago', icon: Flame },
                    { action: 'Automated welcome cadence sent to', target: activeLead.email, time: 'Yesterday', icon: Mail },
                    { action: 'Discovery call logged by', target: activeLead.assignedTo.name, time: '3 days ago', icon: Phone },
                    { action: 'Lead captured via inbound form on', target: activeLead.source, time: activeLead.createdAt, icon: Sparkles },
                  ].map((evt, idx) => (
                    <div key={idx} className="relative flex items-start gap-3 pl-1 text-xs">
                      <div className="w-6 h-6 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0 ring-4 ring-white">
                        <evt.icon className="w-3 h-3" />
                      </div>
                      <div className="flex-1">
                        <p className="text-ink-primary leading-tight">
                          {evt.action} <strong className="text-primary">{evt.target}</strong>
                        </p>
                        <span className="text-[11px] text-ink-muted">{evt.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {drawerTab === 'TASKS' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink-secondary">Linked Action Items</span>
                    <button className="text-primary font-semibold hover:underline">+ New Task</button>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl border border-line bg-surface-card flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <CheckSquare className="w-4 h-4 text-primary" />
                        <span className="font-medium text-ink-primary">Schedule Q3 site visit with {activeLead.name}</span>
                      </div>
                      <span className="text-[11px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded font-bold">Tomorrow</span>
                    </div>
                    <div className="p-3 rounded-xl border border-line bg-surface-card flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                        <span className="font-medium text-ink-primary line-through text-ink-muted">Send commercial zoning blueprint</span>
                      </div>
                      <span className="text-[11px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded font-bold">Done</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-line bg-surface-subtle/40 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Lead ID: {activeLead.id}</span>
              <button
                onClick={() => {
                  setLeads((prev) => prev.filter((l) => l.id !== activeLead.id));
                  setActiveLead(null);
                }}
                className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Archive Lead</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          CREATE LEAD MODAL
         ========================================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-lg w-full p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-ink-primary">Register New Lead</h2>
              <button onClick={() => setShowAddModal(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newLeadName}
                    onChange={(e) => setNewLeadName(e.target.value)}
                    placeholder="e.g. Marcus Vance"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Company / Organization *</label>
                  <input
                    type="text"
                    required
                    value={newLeadCompany}
                    onChange={(e) => setNewLeadCompany(e.target.value)}
                    placeholder="e.g. Vance Refrigeration"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Email Address</label>
                  <input
                    type="email"
                    value={newLeadEmail}
                    onChange={(e) => setNewLeadEmail(e.target.value)}
                    placeholder="marcus@vance.com"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={newLeadPhone}
                    onChange={(e) => setNewLeadPhone(e.target.value)}
                    placeholder="+1 (555) 019-2834"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Estimated Deal Value ($)</label>
                  <input
                    type="number"
                    value={newLeadValue}
                    onChange={(e) => setNewLeadValue(e.target.value)}
                    placeholder="75000"
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-ink-secondary font-medium mb-1">Lead Source</label>
                  <select
                    value={newLeadSource}
                    onChange={(e) => setNewLeadSource(e.target.value as any)}
                    className="w-full px-3 py-2 bg-surface-subtle border border-line rounded-xl text-ink-primary focus:outline-none focus:border-primary"
                  >
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Organic Search">Organic Search</option>
                    <option value="Referral">Direct Referral</option>
                    <option value="Outbound">Outbound Sales</option>
                    <option value="Event">Event / Summit</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-line rounded-xl text-ink-secondary hover:bg-surface-subtle transition font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl shadow-xs transition font-semibold"
                >
                  Create Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
