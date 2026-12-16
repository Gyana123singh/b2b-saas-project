'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  FolderTree,
  Users,
  CreditCard,
  Layers,
  DollarSign,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Server,
  Database,
  Cpu,
  Sparkles,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { IndustryType, ITenant } from '@businessos/shared';
import { apiClient } from '@/lib/api-client';
import { connectSuperAdminSocket, isLiveSuperAdminToken } from '@/lib/super-admin-socket';
import { useAuthStore } from '@/store/auth-store';
import { CreateCompanyModal } from '@/components/super-admin/CreateCompanyModal';

interface DashboardApiPayload {
  metrics: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    totalUsers: number;
    totalBranches?: number;
    newTenantsThisMonth?: number;
    monthlyRecurringRevenue: number;
    arrRunRate?: number;
    activeSubscriptionsCount?: number;
    activePlansCount: number;
    activeIndustriesCount?: number;
    builtInIndustriesCount?: number;
    customBlueprintsCount?: number;
    publishedModulesCount?: number;
    totalLeads?: number;
    newLeads?: number;
    hotLeads?: number;
    operationalHealthPct?: number;
  };
  industryBreakdown: { industry: string; count: number; mrr?: number }[];
  monthlyGrowth?: { label: string; newCount: number; total: number }[];
  recentTenants?: {
    id: string;
    name: string;
    slug: string;
    industry: string;
    status: string;
    planName: string;
    createdAt: string;
  }[];
  systemHealth: {
    database: string;
    redis: string;
    rabbitmq: string;
    mongoLatencyMs?: number;
    pendingOutboxCount?: number;
    socketConnections?: number;
    memoryMb?: number;
    uptime: number;
    timestamp?: string;
  };
}

export default function SuperAdminDashboardPage() {
  const { tokens } = useAuthStore();
  const [dashboard, setDashboard] = useState<DashboardApiPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createdBanner, setCreatedBanner] = useState<ITenant | null>(null);

  const industriesList = useMemo(
    () => Object.values(INDUSTRY_REGISTRY).filter((i) => i.id !== IndustryType.CUSTOM),
    []
  );

  const fetchDashboard = useCallback(async () => {
    if (!isLiveSuperAdminToken(tokens?.accessToken)) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/super-admin/dashboard');
      if (res.data?.success && res.data.data) {
        setDashboard(res.data.data);
        setErrorMsg(null);
        setLastSyncedAt(
          new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      }
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to load live platform telemetry from API.'
      );
    } finally {
      setLoading(false);
    }
  }, [tokens?.accessToken]);

  useEffect(() => {
    fetchDashboard();
    const timer = setInterval(fetchDashboard, 20000);
    const onLocalCreated = () => fetchDashboard();
    if (typeof window !== 'undefined') {
      window.addEventListener('barina:tenant-created', onLocalCreated);
    }
    return () => {
      clearInterval(timer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('barina:tenant-created', onLocalCreated);
      }
    };
  }, [fetchDashboard]);

  useEffect(() => {
    const socket = connectSuperAdminSocket(tokens?.accessToken);
    if (!socket) return;

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    const handleLiveChange = () => {
      fetchDashboard();
    };

    socket.on('platform:tenant.created', handleLiveChange);
    socket.on('platform:tenant.updated', handleLiveChange);
    socket.on('platform:stats.changed', handleLiveChange);
    socket.on('platform:lead.created', handleLiveChange);
    socket.on('platform:lead.updated', handleLiveChange);

    return () => {
      socket.disconnect();
    };
  }, [tokens?.accessToken, fetchDashboard]);

  const metrics = dashboard?.metrics;
  const health = dashboard?.systemHealth;
  const isLive = isLiveSuperAdminToken(tokens?.accessToken);

  const industryCountMap = useMemo(() => {
    const m = new Map<string, { count: number; mrr: number }>();
    for (const row of dashboard?.industryBreakdown || []) {
      m.set(row.industry, { count: row.count || 0, mrr: row.mrr || 0 });
    }
    return m;
  }, [dashboard?.industryBreakdown]);

  const growthSeries = useMemo(() => {
    if (dashboard?.monthlyGrowth && dashboard.monthlyGrowth.length > 0) {
      return dashboard.monthlyGrowth;
    }
    return ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((label) => ({
      label,
      newCount: 0,
      total: metrics?.totalTenants || 0,
    }));
  }, [dashboard?.monthlyGrowth, metrics?.totalTenants]);

  const chartPoints = useMemo(() => {
    const maxVal = Math.max(1, ...growthSeries.map((g) => g.total));
    return growthSeries.map((g, idx) => {
      const x = 30 + idx * 108;
      const y = Math.round(150 - (g.total / maxVal) * 120);
      return { ...g, x, y };
    });
  }, [growthSeries]);

  const linePath = chartPoints
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');
  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x} 165 L ${chartPoints[0].x} 165 Z`
      : '';

  const totalIndustries = metrics?.activeIndustriesCount ?? industriesList.length;
  const totalTenants = metrics?.totalTenants ?? 0;
  const activeTenants = metrics?.activeTenants ?? 0;
  const mrr = metrics?.monthlyRecurringRevenue ?? 0;
  const arr = metrics?.arrRunRate ?? mrr * 12;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* =========================================================================
          TOP BANNER: Welcome Cockpit, Live Cluster Health & Quick Actions
         ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <h1 className="text-2xl font-black text-white tracking-tight">
              Universal Platform Control Center
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              Root Governance
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-mono border flex items-center gap-1.5 ${
                health?.database === 'DOWN'
                  ? 'text-rose-400 bg-rose-500/10 border-rose-500/30'
                  : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-emerald-500'
                }`}
              />
              {socketConnected
                ? 'LIVE SOCKET STREAM'
                : isLive
                ? `API SYNCED${lastSyncedAt ? ` • ${lastSyncedAt}` : ''}`
                : 'DEMO PREVIEW MODE'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time multi-tenant governance, company provisioning, subscription MRR, leads telemetry, and cluster health.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/25 transition"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>+ Create Company</span>
          </button>
          <Link
            href="/super-admin/tenants"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
          >
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>All Companies ({totalTenants})</span>
          </Link>
          <Link
            href="/super-admin/industries"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
          >
            <FolderTree className="w-3.5 h-3.5 text-slate-400" />
            <span>Industry Hub</span>
          </Link>
          <button
            type="button"
            onClick={fetchDashboard}
            title="Refresh live dashboard stats"
            className="p-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {createdBanner && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Company <strong className="text-white">{createdBanner.name}</strong> ({createdBanner.slug}) provisioned live in MongoDB.
            </span>
          </div>
          <Link
            href={`/super-admin/tenants?created=${encodeURIComponent(createdBanner.name)}`}
            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
          >
            Manage in Tenants →
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* =========================================================================
          8 LIVE PLATFORM KPI CARDS
         ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Active Industries</span>
            <FolderTree className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">{totalIndustries} Active</div>
          <div className="mt-2 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> {industriesList.length} built-in • {metrics?.customBlueprintsCount ?? 0} blueprints
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Total Tenants</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">{totalTenants}</div>
          <div className="mt-2 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" /> +{metrics?.newTenantsThisMonth ?? 0} created this month
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Active Tenants</span>
            <Building2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">{activeTenants}</div>
          <div className="mt-2 text-[11px] text-slate-400 font-mono">
            {metrics?.operationalHealthPct ?? 100}% operational health ({metrics?.suspendedTenants ?? 0} suspended)
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Users &amp; Branches</span>
            <Layers className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">{metrics?.totalUsers ?? 0}</div>
          <div className="mt-2 text-[11px] text-purple-400 font-mono">
            Across {metrics?.totalBranches ?? 0} active HQ/branches
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Platform MRR</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">${mrr.toLocaleString('en-US')}</div>
          <div className="mt-2 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> ARR Run-rate: ${arr.toLocaleString('en-US')}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Active Subscriptions</span>
            <CreditCard className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">{metrics?.activeSubscriptionsCount ?? 0}</div>
          <div className="mt-2 text-[11px] text-slate-400 font-mono">
            {metrics?.activePlansCount ?? 0} billing plans configured
          </div>
        </div>

        <Link
          href="/super-admin/leads"
          className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-indigo-500/60 transition"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Website Leads CRM</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">{metrics?.totalLeads ?? 0}</div>
          <div className="mt-2 text-[11px] text-amber-400 font-mono">
            {metrics?.newLeads ?? 0} new • {metrics?.hotLeads ?? 0} hot priority →
          </div>
        </Link>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Industry Modules</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">{metrics?.publishedModulesCount ?? 0}</div>
          <div className="mt-2 text-[11px] text-emerald-400 font-mono">
            Entitlement isolated per tenant
          </div>
        </div>
      </div>

      {/* =========================================================================
          LIVE GROWTH CHART & REAL SYSTEM INFRASTRUCTURE TELEMETRY
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Platform Tenant Influx &amp; Growth</h2>
              <p className="text-xs text-slate-400">
                Real 6-month cumulative organization onboarding from MongoDB ({totalTenants} total)
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20">
              +{metrics?.newTenantsThisMonth ?? 0} this month
            </span>
          </div>

          <div className="w-full h-56 pt-2">
            <svg viewBox="0 0 600 185" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="adminGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="30" x2="600" y2="30" stroke="#1E293B" strokeWidth="1" />
              <line x1="0" y1="80" x2="600" y2="80" stroke="#1E293B" strokeWidth="1" />
              <line x1="0" y1="130" x2="600" y2="130" stroke="#1E293B" strokeWidth="1" />

              {areaPath && <path d={areaPath} fill="url(#adminGrad)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#6366F1"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {chartPoints.map((pt) => (
                <g key={pt.label}>
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill="#6366F1" stroke="#0F172A" strokeWidth="2" />
                  <text x={pt.x} y={pt.y - 10} fontSize="10" fill="#A5B4FC" textAnchor="middle">
                    {pt.total}
                  </text>
                  <text x={pt.x} y="180" fontSize="10" fill="#64748B" textAnchor="middle">
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-white">System Infrastructure</h2>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                  health?.database === 'UP'
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-rose-400 bg-rose-500/10'
                }`}
              >
                {health?.database === 'UP' ? 'Operational' : isLive ? 'Checking' : 'Preview'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Live backend cluster &amp; socket telemetry</p>

            <div className="space-y-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <Database className="w-4 h-4 text-emerald-400" />
                  <span>MongoDB Cluster</span>
                </div>
                <span className={health?.database === 'UP' ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                  {health ? `${health.mongoLatencyMs ?? 1}ms • ${health.database}` : 'Pending'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <Cpu className="w-4 h-4 text-blue-400" />
                  <span>Redis Cache Layer</span>
                </div>
                <span className={health?.redis === 'UP' ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                  {health ? (health.redis === 'UP' ? 'UP • Connected' : 'Bypassed (Fallback)') : 'Pending'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <Server className="w-4 h-4 text-purple-400" />
                  <span>Outbox &amp; RabbitMQ</span>
                </div>
                <span className="text-purple-400 font-bold">
                  {health ? `${health.pendingOutboxCount ?? 0} Pending • ${health.rabbitmq}` : 'Pending'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>Socket.IO Engine</span>
                </div>
                <span className="text-cyan-400 font-bold">
                  {health ? `${health.socketConnections ?? 0} Active • ${health.memoryMb ?? 0}MB RSS` : 'Pending'}
                </span>
              </div>
            </div>
          </div>

          <Link
            href="/super-admin/monitoring"
            className="mt-4 pt-3 border-t border-slate-800 text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center justify-center gap-1"
          >
            Open Live Infrastructure Telemetry <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* =========================================================================
          UNIVERSAL INDUSTRY VERTICALS CATALOG (LIVE MONGODB COUNTS)
         ========================================================================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Universal Industry Verticals Catalog</h2>
            <p className="text-xs text-slate-400">
              Live per-industry tenant distribution across all {industriesList.length} verticals.
            </p>
          </div>
          <Link
            href="/super-admin/industries"
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            Manage Industry Hub →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {industriesList.map((ind) => {
            const Icon = ind.icon;
            const stats = industryCountMap.get(ind.id) || { count: 0, mrr: 0 };

            return (
              <div
                key={ind.id}
                className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4 hover:border-indigo-500/50 hover:bg-slate-900/90 transition group shadow-lg"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        style={{ backgroundColor: ind.accentColor }}
                        className="w-10 h-10 rounded-xl text-white flex items-center justify-center font-bold text-base shadow-md shrink-0"
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition">
                          {ind.name}
                        </h3>
                        <span className="text-[11px] text-slate-400">{ind.badge}</span>
                      </div>
                    </div>

                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Published
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 mt-3 line-clamp-2 leading-relaxed">
                    {ind.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block">Live Tenants</span>
                      <strong className="text-white font-mono">{stats.count}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block">Modules</span>
                      <strong className="text-white font-mono">
                        {ind.navigation.flatMap((g) => g.items).length}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block">Monthly MRR</span>
                      <strong className="text-emerald-400 font-mono">${stats.mrr.toLocaleString()}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <Link
                    href={`/super-admin/industries?industry=${ind.id}`}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <span>Configure Schema &amp; Modules</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>

                  <Link
                    href={`/super-admin/workspace-preview?industry=${ind.id}`}
                    className="p-1 text-slate-400 hover:text-white"
                    title="Preview Workspace"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showCreateModal && (
        <CreateCompanyModal
          onClose={() => setShowCreateModal(false)}
          onCreated={(tenant) => {
            setShowCreateModal(false);
            setCreatedBanner(tenant);
            fetchDashboard();
          }}
        />
      )}
    </div>
  );
}
