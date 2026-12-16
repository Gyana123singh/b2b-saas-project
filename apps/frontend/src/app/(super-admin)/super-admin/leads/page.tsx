'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Activity,
  BarChart3,
  Building2,
  Check,
  Code2,
  Copy,
  Download,
  Flame,
  Globe,
  Kanban,
  Layers,
  List,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  UserPlus,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';

interface LeadNote {
  id: string;
  author: string;
  text: string;
  createdAtIst: string;
}

interface PlatformLead {
  _id: string;
  leadCode: string;
  fullName: string;
  organizationName?: string;
  phone: string;
  email?: string;
  buildTarget: string;
  industryVertical: string;
  projectScope?: string;
  sourceDomain: string;
  sourcePageUrl?: string;
  integrationMode: string;
  status: string;
  priority: 'HOT' | 'WARM' | 'COLD';
  assignedTo?: string;
  estimatedValueInr?: number;
  followUpDate?: string;
  nextAction?: string;
  notes: LeadNote[];
  createdAtIst: string;
}

const LEAD_STATUSES = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'DEMO_SCHEDULED',
  'PROPOSAL_SENT',
  'WON',
  'LOST',
  'ARCHIVED',
] as const;

const STATUS_STYLES: Record<string, string> = {
  NEW: 'bg-sky-50 text-sky-700 border-sky-200',
  CONTACTED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  QUALIFIED: 'bg-violet-50 text-violet-700 border-violet-200',
  DEMO_SCHEDULED: 'bg-amber-50 text-amber-800 border-amber-200',
  PROPOSAL_SENT: 'bg-blue-50 text-blue-700 border-blue-200',
  WON: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LOST: 'bg-rose-50 text-rose-700 border-rose-200',
  ARCHIVED: 'bg-slate-100 text-slate-500 border-slate-200',
};

const PRIORITY_STYLES: Record<string, string> = {
  HOT: 'bg-rose-50 text-rose-700 border-rose-200',
  WARM: 'bg-amber-50 text-amber-700 border-amber-200',
  COLD: 'bg-slate-100 text-slate-600 border-slate-200',
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

function getApiOrigin(): string {
  try {
    const parsed = new URL(API_BASE_URL);
    if (
      typeof window !== 'undefined' &&
      parsed.hostname === 'localhost' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      return 'https://api.barinatech.online';
    }
    return parsed.origin;
  } catch {
    return 'https://api.barinatech.online';
  }
}

export default function SuperAdminLeadsPage() {
  const { tokens } = useAuthStore();

  const [leads, setLeads] = useState<PlatformLead[]>([]);
  const [kpis, setKpis] = useState<any>({});
  const [analytics, setAnalytics] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [liveToast, setLiveToast] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');

  const [selectedLead, setSelectedLead] = useState<PlatformLead | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [savingPatch, setSavingPatch] = useState(false);

  const [snippetModalOpen, setSnippetModalOpen] = useState(false);
  const [snippetTab, setSnippetTab] = useState<'widget' | 'existing' | 'api'>('widget');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [creatingLead, setCreatingLead] = useState(false);
  const [manualError, setManualError] = useState('');
  const [sendingTestLead, setSendingTestLead] = useState(false);
  const [manualForm, setManualForm] = useState({
    fullName: '',
    organizationName: '',
    phone: '',
    email: '',
    buildTarget: 'One Unified SaaS Platform (BusinessOS)',
    industryVertical: 'School Management',
    priority: 'WARM' as 'HOT' | 'WARM' | 'COLD',
    assignedTo: '',
    projectScope: '',
  });

  const apiOrigin = useMemo(() => getApiOrigin(), []);
  const widgetUrl = `${apiOrigin}/api/v1/leads/public/widget.js`;
  const captureUrl = `${apiOrigin}/api/v1/leads/public/capture`;

  const loadLeads = useCallback(async () => {
    setErrorMsg('');
    try {
      const res = await apiClient.get('/super-admin/leads', {
        params: {
          q: search || undefined,
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
          sourceDomain: sourceFilter || undefined,
        },
      });
      if (res.data?.success && res.data.data) {
        setLeads(res.data.data.items || []);
        setKpis(res.data.data.kpis || {});
        setAnalytics(res.data.data.analytics || {});
      }
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Unable to load leads. Ensure you are signed in with live Super Admin credentials.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, sourceFilter]);

  useEffect(() => {
    loadLeads();
    const timer = setInterval(loadLeads, 15000);
    return () => clearInterval(timer);
  }, [loadLeads]);

  // Real-time Socket.IO stream for instant lead notifications
  useEffect(() => {
    const accessToken = tokens?.accessToken;
    if (!accessToken || accessToken.split('.').length !== 3) return;

    const socket = io(apiOrigin, {
      path: '/socket.io',
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('platform:lead.created', (newLead: PlatformLead) => {
      setLeads((prev) => {
        if (prev.some((l) => l._id === newLead._id)) return prev;
        return [newLead, ...prev];
      });
      setKpis((prev: any) => ({
        ...prev,
        totalLeads: (prev.totalLeads || 0) + 1,
        newLeads: (prev.newLeads || 0) + 1,
        hotLeads: newLead.priority === 'HOT' ? (prev.hotLeads || 0) + 1 : prev.hotLeads || 0,
      }));
      setLiveToast(`New real-time lead ${newLead.leadCode} from ${newLead.fullName} (${newLead.sourceDomain})`);
      setTimeout(() => setLiveToast(null), 7000);
    });

    socket.on('platform:lead.updated', (updated: PlatformLead) => {
      setLeads((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
      setSelectedLead((curr) => (curr && curr._id === updated._id ? updated : curr));
    });

    socket.on('platform:lead.deleted', ({ id }: { id: string }) => {
      setLeads((prev) => prev.filter((l) => l._id !== id));
      setSelectedLead((curr) => (curr && curr._id === id ? null : curr));
    });

    return () => {
      socket.disconnect();
    };
  }, [apiOrigin, tokens?.accessToken]);

  const handleUpdateLead = async (leadId: string, patch: Partial<PlatformLead>) => {
    setSavingPatch(true);
    setErrorMsg('');
    try {
      const res = await apiClient.patch(`/super-admin/leads/${leadId}`, patch);
      const updated = res.data?.data;
      if (updated) {
        setLeads((prev) => prev.map((l) => (l._id === leadId ? updated : l)));
        if (selectedLead?._id === leadId) setSelectedLead(updated);
      }
      loadLeads();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error?.message || 'Unable to update lead.');
    } finally {
      setSavingPatch(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteInput.trim()) return;
    setErrorMsg('');
    try {
      const res = await apiClient.post(`/super-admin/leads/${selectedLead._id}/notes`, {
        text: noteInput.trim(),
      });
      if (res.data?.data) {
        setSelectedLead(res.data.data);
        setLeads((prev) => prev.map((l) => (l._id === selectedLead._id ? res.data.data : l)));
      }
      setNoteInput('');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error?.message || 'Unable to save note.');
    }
  };

  const handleArchiveLead = async (leadId: string) => {
    setErrorMsg('');
    try {
      await apiClient.delete(`/super-admin/leads/${leadId}`);
      setLeads((prev) => prev.filter((l) => l._id !== leadId));
      if (selectedLead?._id === leadId) setSelectedLead(null);
      loadLeads();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error?.message || 'Unable to archive lead.');
    }
  };

  const handleExportCsv = async () => {
    setErrorMsg('');
    try {
      const res = await apiClient.get('/super-admin/leads/export.csv', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'barinatech-leads.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error?.message || 'Unable to export CSV right now.');
    }
  };

  const handleManualLeadCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError('');
    setCreatingLead(true);
    try {
      await apiClient.post('/super-admin/leads', {
        ...manualForm,
        email: manualForm.email.trim() || undefined,
        assignedTo: manualForm.assignedTo.trim() || undefined,
        projectScope: manualForm.projectScope.trim() || undefined,
        sourceDomain: 'super-admin-manual',
        integrationMode: 'MANUAL',
      });
      setAddModalOpen(false);
      setManualForm({
        fullName: '',
        organizationName: '',
        phone: '',
        email: '',
        buildTarget: 'One Unified SaaS Platform (BusinessOS)',
        industryVertical: 'School Management',
        priority: 'WARM',
        assignedTo: '',
        projectScope: '',
      });
      loadLeads();
    } catch (err: any) {
      setManualError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Please verify Name (min 2 chars) and Phone (min 6 chars).'
      );
    } finally {
      setCreatingLead(false);
    }
  };

  const handleSendTestLead = async () => {
    setSendingTestLead(true);
    try {
      const res = await fetch(captureUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'BarinaTest Prospect',
          organizationName: 'Sample Client Website',
          phone: '+91 6370362109',
          buildTarget: 'Complete Web + Mobile + SaaS Bundle',
          industryVertical: 'School Management',
          projectScope: 'Live real-time integration test from External Snippet Generator.',
          sourceDomain: 'snippet-live-test.local',
          integrationMode: 'EXTERNAL_WIDGET',
        }),
      });
      if (!res.ok) throw new Error('Test endpoint returned non-2xx');
      setLiveToast('Live test lead triggered via public endpoint.');
      loadLeads();
    } catch {
      setErrorMsg('Unable to trigger public test capture endpoint.');
    } finally {
      setSendingTestLead(false);
    }
  };

  const copySnippet = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const widgetSnippetCode = `<!-- BarinaTech Auto-Rendered Lead Form Widget -->
<div id="barina-lead-form" data-source="your-external-site.com"></div>
<script src="${widgetUrl}" defer></script>`;

  const existingFormSnippetCode = `<!-- Attach Any Existing HTML Contact Form to BarinaTech Real-Time Leads -->
<form data-barina-leads="true">
  <input name="fullName" required placeholder="Full Name *" />
  <input name="organizationName" placeholder="Company Name" />
  <input name="phone" required placeholder="Phone / WhatsApp *" />
  <input name="email" type="email" placeholder="Email" />
  <select name="buildTarget">
    <option>One Unified SaaS Platform (BusinessOS)</option>
    <option>Custom Website & Web Application</option>
    <option>Native Mobile Application (iOS & Android)</option>
    <option>Complete Web + Mobile + SaaS Bundle</option>
  </select>
  <input name="industryVertical" placeholder="Industry" />
  <textarea name="projectScope" placeholder="Requirements..."></textarea>
  <button type="submit">Send Inquiry</button>
  <div data-barina-status></div>
</form>
<script src="${widgetUrl}" defer></script>`;

  const restApiSnippetCode = `fetch("${captureUrl}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    fullName: "Rajesh Mohanty",
    organizationName: "Kalinga Academy",
    phone: "+91 98XXXXXXXX",
    email: "founder@example.com",
    buildTarget: "One Unified SaaS Platform (BusinessOS)",
    industryVertical: "School Management",
    projectScope: "Custom website + mobile app + BusinessOS",
    sourceDomain: window.location.hostname
  })
});`;

  const uniqueSources = Array.from(
    new Set((analytics.bySource || []).map((s: any) => s._id).filter(Boolean))
  ) as string[];

  const maxBuildCount = Math.max(
    1,
    ...(analytics.byBuildTarget || []).map((b: any) => b.count || 0)
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* HERO HEADER WITH REAL-TIME STREAM STATUS */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-6 sm:p-7 shadow-xl border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> BarinaTech Real-Time Lead CRM
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  socketConnected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                    : 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {socketConnected ? 'LIVE SOCKET STREAM' : 'AUTO-SYNC ACTIVE'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Leads &amp; External Website Inquiries
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Live inquiry pipeline capturing demo requests from <strong>barinatech.online</strong> and any external website running your embed snippet script.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSnippetModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg transition"
            >
              <Code2 className="w-4 h-4" />
              <span>External Snippet Script</span>
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 border border-white/15 transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Lead</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 border border-white/15 transition"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={loadLeads}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 transition"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* LIVE SOCKET TOAST NOTIFICATION */}
      {liveToast && (
        <div className="rounded-2xl bg-emerald-600 text-white px-4 py-3 text-xs font-bold flex items-center justify-between shadow-lg animate-in fade-in">
          <span className="inline-flex items-center gap-2">
            <Activity className="w-4 h-4 animate-pulse" />
            {liveToast}
          </span>
          <button type="button" onClick={() => setLiveToast(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* EXECUTIVE KPI STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Inquiries', value: kpis.totalLeads ?? 0, icon: Layers, tone: 'text-indigo-600 bg-indigo-50' },
          { label: 'New / Uncontacted', value: kpis.newLeads ?? 0, icon: Sparkles, tone: 'text-sky-600 bg-sky-50' },
          { label: 'Hot Priority', value: kpis.hotLeads ?? 0, icon: Flame, tone: 'text-rose-600 bg-rose-50' },
          { label: 'Demos Scheduled', value: kpis.demoScheduled ?? 0, icon: Activity, tone: 'text-amber-600 bg-amber-50' },
          { label: 'Won / Conversion', value: `${kpis.wonLeads ?? 0} (${kpis.conversionRatePct ?? 0}%)`, icon: TrendingUp, tone: 'text-emerald-600 bg-emerald-50' },
          { label: 'Pipeline Value', value: `₹${(kpis.pipelineValueInr ?? 0).toLocaleString('en-IN')}`, icon: BarChart3, tone: 'text-violet-600 bg-violet-50' },
        ].map((card) => (
          <div key={card.label} className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-ink-muted">{card.label}</span>
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.tone}`}>
                <card.icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-xl font-extrabold text-ink-primary">{card.value}</div>
          </div>
        ))}
      </div>

      {/* VISUAL ANALYTICS STRIP */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
            Demand by Build Requirement
          </h2>
          {(analytics.byBuildTarget || []).length === 0 ? (
            <div className="text-xs text-ink-muted py-4">No lead submissions yet.</div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {(analytics.byBuildTarget || []).map((b: any) => (
                <div key={b._id} className="space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span className="text-ink-primary truncate pr-2">{b._id}</span>
                    <span className="text-indigo-600 font-bold">{b.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600"
                      style={{ width: `${Math.round((b.count / maxBuildCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
            Leads by Source Website
          </h2>
          {(analytics.bySource || []).length === 0 ? (
            <div className="text-xs text-ink-muted py-4">Waiting for website submissions...</div>
          ) : (
            <div className="space-y-2 text-xs">
              {(analytics.bySource || []).map((s: any) => (
                <div key={s._id} className="flex items-center justify-between p-2.5 rounded-xl bg-surface-subtle border border-line">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink-primary">
                    <Globe className="w-3.5 h-3.5 text-blue-600" />
                    {s._id}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[11px]">
                    {s.count} lead{s.count > 1 ? 's' : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
            Top Requested Industry Verticals
          </h2>
          {(analytics.byIndustry || []).length === 0 ? (
            <div className="text-xs text-ink-muted py-4">No industry data yet.</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(analytics.byIndustry || []).map((ind: any) => (
                <span key={ind._id} className="px-3 py-1.5 rounded-xl bg-surface-subtle border border-line text-xs font-semibold text-ink-primary">
                  {ind._id} <strong className="text-indigo-600 ml-1">({ind.count})</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* FILTER BAR & VIEW TOGGLE */}
      <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, company, phone, lead code..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-line bg-surface-subtle text-xs text-ink-primary"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-line bg-surface-subtle text-xs font-semibold text-ink-primary"
          >
            <option value="">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-line bg-surface-subtle text-xs font-semibold text-ink-primary"
          >
            <option value="">All Priorities</option>
            <option value="HOT">HOT</option>
            <option value="WARM">WARM</option>
            <option value="COLD">COLD</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-line bg-surface-subtle text-xs font-semibold text-ink-primary"
          >
            <option value="">All Website Sources</option>
            {uniqueSources.map((src) => (
              <option key={src} value={src}>{src}</option>
            ))}
          </select>
        </div>

        <div className="inline-flex rounded-xl border border-line bg-surface-subtle p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition ${
              viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-ink-secondary'
            }`}
          >
            <List className="w-3.5 h-3.5" /> Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition ${
              viewMode === 'kanban' ? 'bg-slate-900 text-white' : 'text-ink-secondary'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" /> Pipeline
          </button>
        </div>
      </div>

      {/* LEADS TABLE OR KANBAN PIPELINE */}
      {viewMode === 'table' ? (
        <div className="bg-surface-card border border-line rounded-3xl shadow-card overflow-hidden">
          {leads.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Globe className="w-8 h-8 text-indigo-500 mx-auto" />
              <div className="text-base font-extrabold text-ink-primary">No Leads Captured Yet</div>
              <p className="text-xs text-ink-muted max-w-md mx-auto">
                Submissions from <strong>barinatech.online</strong> contact form or any external website embedding your snippet script appear here immediately in real time.
              </p>
              <button
                type="button"
                onClick={() => setSnippetModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Get External Website Snippet
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-subtle/70 text-[11px] uppercase tracking-wider text-ink-muted">
                    <th className="py-3.5 px-4">Lead / Contact</th>
                    <th className="py-3.5 px-4">Build Target &amp; Industry</th>
                    <th className="py-3.5 px-4">Source Site</th>
                    <th className="py-3.5 px-4">Priority</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Captured (IST)</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {leads.map((lead) => {
                    const cleanDigits = lead.phone.replace(/\D/g, '');
                    const waDigits = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
                    return (
                      <tr
                        key={lead._id}
                        onClick={() => setSelectedLead(lead)}
                        className="hover:bg-surface-subtle/60 cursor-pointer transition"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              {lead.leadCode}
                            </span>
                            <span className="font-extrabold text-ink-primary">{lead.fullName}</span>
                          </div>
                          <div className="text-ink-muted mt-0.5">
                            {lead.organizationName ? `${lead.organizationName} • ` : ''}
                            {lead.phone}
                            {lead.email ? ` • ${lead.email}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-[240px]">
                          <div className="font-bold text-ink-primary truncate">{lead.buildTarget}</div>
                          <div className="text-ink-muted truncate">{lead.industryVertical}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                            <Globe className="w-3 h-3" /> {lead.sourceDomain}
                          </span>
                        </td>
                        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={lead.priority}
                            onChange={(e) =>
                              handleUpdateLead(lead._id, { priority: e.target.value as any })
                            }
                            className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${PRIORITY_STYLES[lead.priority] || ''}`}
                          >
                            <option value="HOT">HOT</option>
                            <option value="WARM">WARM</option>
                            <option value="COLD">COLD</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={lead.status}
                            onChange={(e) => handleUpdateLead(lead._id, { status: e.target.value })}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${STATUS_STYLES[lead.status] || ''}`}
                          >
                            {LEAD_STATUSES.map((s) => (
                              <option key={s} value={s}>{s.replace('_', ' ')}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-ink-muted whitespace-nowrap">
                          {lead.createdAtIst}
                        </td>
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Message on WhatsApp"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleArchiveLead(lead._id)}
                              title="Archive Lead"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* KANBAN PIPELINE VIEW */
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {LEAD_STATUSES.slice(0, 6).map((stage) => {
            const stageLeads = leads.filter((l) => l.status === stage);
            return (
              <div key={stage} className="bg-surface-card border border-line rounded-2xl p-3 space-y-2.5 min-h-[320px]">
                <div className="flex items-center justify-between pb-2 border-b border-line">
                  <span className="text-[11px] font-extrabold text-ink-primary">{stage.replace('_', ' ')}</span>
                  <span className="px-2 py-0.5 rounded-full bg-surface-subtle text-[10px] font-bold text-ink-muted">
                    {stageLeads.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {stageLeads.map((l) => (
                    <button
                      type="button"
                      key={l._id}
                      onClick={() => setSelectedLead(l)}
                      className="w-full text-left p-3 rounded-xl bg-surface-subtle border border-line hover:border-indigo-400 transition space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-ink-primary truncate">{l.fullName}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${PRIORITY_STYLES[l.priority]}`}>
                          {l.priority}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-muted truncate">{l.organizationName || l.phone}</div>
                      <div className="text-[10px] text-indigo-600 font-semibold truncate">{l.buildTarget}</div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SLIDE-OVER LEAD INSPECTOR DRAWER */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-black/45 flex justify-end">
          <div className="bg-surface-card w-full max-w-lg h-full overflow-y-auto p-6 shadow-2xl border-l border-line space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                  {selectedLead.leadCode} • {selectedLead.sourceDomain}
                </span>
                <h2 className="text-xl font-extrabold text-ink-primary mt-1.5">
                  {selectedLead.fullName}
                </h2>
                {selectedLead.organizationName && (
                  <p className="text-xs text-ink-secondary flex items-center gap-1 mt-0.5">
                    <Building2 className="w-3.5 h-3.5" /> {selectedLead.organizationName}
                  </p>
                )}
              </div>
              <button type="button" onClick={() => setSelectedLead(null)} className="p-1.5 rounded-lg hover:bg-surface-subtle">
                <X className="w-5 h-5 text-ink-muted" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <a
                href={`tel:${selectedLead.phone}`}
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" /> Call {selectedLead.phone}
              </a>
              <a
                href={`https://wa.me/${selectedLead.phone.replace(/\D/g, '').length === 10 ? `91${selectedLead.phone.replace(/\D/g, '')}` : selectedLead.phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
              </a>
              {selectedLead.email && (
                <a
                  href={`mailto:${selectedLead.email}`}
                  className="px-3.5 py-2 rounded-xl border border-line bg-surface-subtle font-bold inline-flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" /> Email
                </a>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-surface-subtle border border-line space-y-2 text-xs">
              <div><strong>Build Target:</strong> {selectedLead.buildTarget}</div>
              <div><strong>Industry Vertical:</strong> {selectedLead.industryVertical}</div>
              <div><strong>Captured At:</strong> {selectedLead.createdAtIst}</div>
              {selectedLead.projectScope && (
                <div className="pt-1 border-t border-line">
                  <strong>Project Scope &amp; Modules:</strong>
                  <p className="text-ink-secondary mt-1 whitespace-pre-line">{selectedLead.projectScope}</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-ink-secondary mb-1">Pipeline Stage</label>
                <select
                  value={selectedLead.status}
                  onChange={(e) => handleUpdateLead(selectedLead._id, { status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-ink-secondary mb-1">Priority</label>
                <select
                  value={selectedLead.priority}
                  onChange={(e) => handleUpdateLead(selectedLead._id, { priority: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold"
                >
                  <option value="HOT">HOT</option>
                  <option value="WARM">WARM</option>
                  <option value="COLD">COLD</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-ink-secondary mb-1">Deal Value (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={selectedLead.estimatedValueInr ?? ''}
                  onChange={(e) =>
                    setSelectedLead({ ...selectedLead, estimatedValueInr: Number(e.target.value) || 0 })
                  }
                  onBlur={() =>
                    handleUpdateLead(selectedLead._id, {
                      estimatedValueInr: selectedLead.estimatedValueInr || 0,
                    })
                  }
                  placeholder="e.g. 75000"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
              </div>
              <div>
                <label className="block font-bold text-ink-secondary mb-1">Follow-Up Date</label>
                <input
                  type="date"
                  value={selectedLead.followUpDate || ''}
                  onChange={(e) => handleUpdateLead(selectedLead._id, { followUpDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
              </div>
              <div>
                <label className="block font-bold text-ink-secondary mb-1">Assigned Owner</label>
                <input
                  value={selectedLead.assignedTo || ''}
                  onChange={(e) =>
                    setSelectedLead({ ...selectedLead, assignedTo: e.target.value })
                  }
                  onBlur={() =>
                    handleUpdateLead(selectedLead._id, {
                      assignedTo: selectedLead.assignedTo || '',
                    })
                  }
                  placeholder="e.g. Sales Lead / Gyana"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
              </div>
              <div>
                <label className="block font-bold text-ink-secondary mb-1">Next Action</label>
                <input
                  value={selectedLead.nextAction || ''}
                  onChange={(e) =>
                    setSelectedLead({ ...selectedLead, nextAction: e.target.value })
                  }
                  onBlur={() =>
                    handleUpdateLead(selectedLead._id, {
                      nextAction: selectedLead.nextAction || '',
                    })
                  }
                  placeholder="e.g. Share proposal & pricing"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
              </div>
            </div>

            {savingPatch && <div className="text-[11px] text-indigo-600 font-semibold">Saving changes...</div>}

            {/* NOTES TIMELINE */}
            <div className="space-y-3 border-t border-line pt-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                Follow-Up Notes ({selectedLead.notes?.length || 0})
              </div>
              <form onSubmit={handleAddNote} className="flex gap-2 text-xs">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add call summary or next step..."
                  className="flex-1 px-3 py-2 rounded-xl border border-line bg-surface-subtle"
                />
                <button type="submit" className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-bold inline-flex items-center gap-1">
                  <Send className="w-3.5 h-3.5" /> Add
                </button>
              </form>
              <div className="space-y-2 text-xs">
                {(selectedLead.notes || []).map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-surface-subtle border border-line space-y-1">
                    <div className="flex justify-between text-[10px] text-ink-muted font-semibold">
                      <span>{n.author}</span>
                      <span>{n.createdAtIst}</span>
                    </div>
                    <p className="text-ink-primary">{n.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EXTERNAL WEBSITE EMBED SNIPPET GENERATOR MODAL */}
      {snippetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-surface-card border border-line rounded-3xl p-6 max-w-2xl w-full space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-ink-primary">
                  External Website Real-Time Integration Snippet
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Paste on <strong>barinatech.online</strong> or any external HTML, WordPress, React, or Webflow website. Submissions appear live here instantly.
                </p>
              </div>
              <button type="button" onClick={() => setSnippetModalOpen(false)}>
                <X className="w-5 h-5 text-ink-muted" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 bg-surface-subtle p-1 rounded-xl text-xs font-bold">
              <button type="button" onClick={() => setSnippetTab('widget')} className={`py-2 rounded-lg ${snippetTab === 'widget' ? 'bg-slate-900 text-white' : 'text-ink-secondary'}`}>
                1. Auto Form Widget
              </button>
              <button type="button" onClick={() => setSnippetTab('existing')} className={`py-2 rounded-lg ${snippetTab === 'existing' ? 'bg-slate-900 text-white' : 'text-ink-secondary'}`}>
                2. Hook Existing Form
              </button>
              <button type="button" onClick={() => setSnippetTab('api')} className={`py-2 rounded-lg ${snippetTab === 'api' ? 'bg-slate-900 text-white' : 'text-ink-secondary'}`}>
                3. REST API fetch()
              </button>
            </div>

            {(() => {
              const code =
                snippetTab === 'widget'
                  ? widgetSnippetCode
                  : snippetTab === 'existing'
                  ? existingFormSnippetCode
                  : restApiSnippetCode;
              return (
                <div className="space-y-2">
                  <div className="relative">
                    <pre className="p-4 rounded-2xl bg-slate-950 text-emerald-300 text-xs font-mono overflow-x-auto leading-relaxed">
                      {code}
                    </pre>
                    <button
                      type="button"
                      onClick={() => copySnippet(snippetTab, code)}
                      className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      {copiedKey === snippetTab ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === snippetTab ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                    <div>
                      Script URL: <code className="font-mono text-indigo-600">{widgetUrl}</code>
                    </div>
                    <button
                      type="button"
                      disabled={sendingTestLead}
                      onClick={handleSendTestLead}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold"
                    >
                      {sendingTestLead ? 'Sending Test...' : 'Send Live Test Lead'}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* MANUAL LEAD ENTRY MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleManualLeadCreate} className="bg-surface-card border border-line rounded-3xl p-6 max-w-md w-full space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-ink-primary">Add New Inquiry Lead</h3>
              <button type="button" onClick={() => setAddModalOpen(false)}><X className="w-5 h-5 text-ink-muted" /></button>
            </div>
            {manualError && (
              <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                {manualError}
              </div>
            )}
            <input required value={manualForm.fullName} onChange={(e) => setManualForm((f) => ({ ...f, fullName: e.target.value }))} placeholder="Full Name *" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={manualForm.organizationName} onChange={(e) => setManualForm((f) => ({ ...f, organizationName: e.target.value }))} placeholder="Organization / Company" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input required value={manualForm.phone} onChange={(e) => setManualForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Phone / WhatsApp *" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="email" value={manualForm.email} onChange={(e) => setManualForm((f) => ({ ...f, email: e.target.value }))} placeholder="Email" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <div className="grid grid-cols-2 gap-2">
              <select value={manualForm.priority} onChange={(e) => setManualForm((f) => ({ ...f, priority: e.target.value as any }))} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold">
                <option value="HOT">Priority: HOT</option>
                <option value="WARM">Priority: WARM</option>
                <option value="COLD">Priority: COLD</option>
              </select>
              <input value={manualForm.assignedTo} onChange={(e) => setManualForm((f) => ({ ...f, assignedTo: e.target.value }))} placeholder="Assign Owner" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <input value={manualForm.buildTarget} onChange={(e) => setManualForm((f) => ({ ...f, buildTarget: e.target.value }))} placeholder="Build Target" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={manualForm.industryVertical} onChange={(e) => setManualForm((f) => ({ ...f, industryVertical: e.target.value }))} placeholder="Industry Vertical" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <textarea rows={2} value={manualForm.projectScope} onChange={(e) => setManualForm((f) => ({ ...f, projectScope: e.target.value }))} placeholder="Requirements..." className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button type="submit" disabled={creatingLead} className="w-full py-2.5 rounded-xl bg-indigo-600 disabled:opacity-60 text-white font-bold inline-flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> {creatingLead ? 'Saving...' : 'Save Lead'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
