'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  ArrowUpRight,
  Download,
  RefreshCw,
} from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { apiClient } from '@/lib/api-client';
import { connectSuperAdminSocket, isLiveSuperAdminToken } from '@/lib/super-admin-socket';
import { useAuthStore } from '@/store/auth-store';

export default function PlatformAnalyticsPage() {
  const { tokens } = useAuthStore();
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | '1y'>('30d');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    if (!isLiveSuperAdminToken(tokens?.accessToken)) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/super-admin/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } finally {
      setLoading(false);
    }
  }, [tokens?.accessToken]);

  useEffect(() => {
    loadAnalytics();
    const socket = connectSuperAdminSocket(tokens?.accessToken);
    if (!socket) return;
    socket.on('platform:tenant.created', loadAnalytics);
    socket.on('platform:tenant.updated', loadAnalytics);
    socket.on('platform:stats.changed', loadAnalytics);
    return () => {
      socket.disconnect();
    };
  }, [loadAnalytics, tokens?.accessToken]);

  const breakdownMap = useMemo(() => {
    const m = new Map<string, { count: number; mrr: number }>();
    for (const row of data?.industryBreakdown || []) {
      m.set(row.industry, { count: row.count || 0, mrr: row.mrr || 0 });
    }
    return m;
  }, [data?.industryBreakdown]);

  const industryRows = useMemo(() => {
    return Object.values(INDUSTRY_REGISTRY)
      .filter((i) => i.id !== IndustryType.CUSTOM)
      .map((ind) => {
        const stats = breakdownMap.get(ind.id) || { count: 0, mrr: 0 };
        return {
          industry: ind.id,
          name: ind.name,
          tenants: stats.count,
          mrr: stats.mrr,
          icon: ind.icon,
          accentColor: ind.accentColor,
        };
      })
      .sort((a, b) => b.mrr - a.mrr || b.tenants - a.tenants);
  }, [breakdownMap]);

  const totalMRR = data?.metrics?.monthlyRecurringRevenue ?? 0;
  const totalTenants = data?.metrics?.totalTenants ?? 0;
  const activeTenants = data?.metrics?.activeTenants ?? 0;
  const healthPct = data?.metrics?.operationalHealthPct ?? 100;
  const growthSeries = data?.monthlyGrowth || [];
  const maxGrowthTotal = Math.max(1, ...growthSeries.map((g: any) => g.total || 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
            <BarChart3 className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
              <span>Universal Platform Analytics</span>
              <span className="text-xs font-mono font-normal px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md border border-emerald-500/30">
                Live MongoDB Engine
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time cross-industry ARR, active tenant counts, and subscription cohort distribution.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {(['30d', '90d', '1y'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1 rounded-lg transition uppercase font-mono ${
                  timeRange === r ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadAnalytics}
            className="p-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-xl transition"
            title="Refresh Analytics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 rounded-xl transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Global Platform ARR</span>
            <span className="text-emerald-400 flex items-center text-[11px] font-mono">
              <ArrowUpRight className="w-3.5 h-3.5" /> Live
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">
            ${(totalMRR * 12).toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">Monthly MRR: ${totalMRR.toLocaleString()}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tenant Organizations</span>
            <span className="text-emerald-400 flex items-center text-[11px] font-mono">
              +{data?.metrics?.newTenantsThisMonth ?? 0} this mo
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">{totalTenants}</div>
          <div className="text-xs text-slate-500 mt-1">
            {activeTenants} active across {industryRows.length} verticals
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Operational Health</span>
            <span className="text-emerald-400 font-mono text-[11px]">{healthPct}%</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">{healthPct}%</div>
          <div className="text-xs text-emerald-400 mt-1">
            {data?.metrics?.activeSubscriptionsCount ?? 0} active paid/trial subscriptions
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Avg Revenue Per Tenant (ARPU)</span>
            <span className="text-indigo-400 font-mono text-xs">Live</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">
            ${activeTenants > 0 ? Math.round(totalMRR / activeTenants) : 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">Per active organization / month</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                6-Month Tenant Onboarding Velocity
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Cumulative provisioned companies by month</p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
              {totalTenants} Total Companies
            </span>
          </div>

          <div className="h-64 flex items-end justify-between gap-3 px-2 pt-6 border-b border-slate-800 pb-2">
            {growthSeries.map((pt: any) => (
              <div key={pt.label} className="flex-1 flex flex-col items-center gap-1 group">
                <div className="text-[10px] font-mono text-indigo-300">
                  {pt.total}
                </div>
                <div
                  style={{ height: `${Math.max(8, Math.round(((pt.total || 0) / maxGrowthTotal) * 100))}%` }}
                  className="w-full bg-gradient-to-t from-indigo-900/60 to-indigo-500 hover:to-indigo-400 rounded-t transition-all duration-300"
                />
                <span className="text-[10px] font-mono text-slate-500 group-hover:text-slate-300">
                  {pt.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
              Industry Revenue Share
            </h2>
            <p className="text-xs text-slate-400 mb-6">Live distribution across all {industryRows.length} sectors</p>

            <div className="space-y-3.5">
              {industryRows.map((ind) => {
                const percentage = totalMRR > 0 ? Math.round((ind.mrr / totalMRR) * 100) : 0;
                const Icon = ind.icon;
                return (
                  <div key={ind.industry} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <Icon className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="text-slate-200 font-medium">{ind.name}</span>
                      </div>
                      <span className="font-mono text-white font-semibold">
                        {ind.tenants} • {percentage}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${percentage}%`, backgroundColor: ind.accentColor }}
                        className="h-full rounded-full transition-all duration-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 bg-slate-950/60">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Sector Cohort Performance Breakdown (Live)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs text-slate-300">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 uppercase font-mono text-slate-400 text-[11px]">
                <th className="py-3 px-6">Industry Sector</th>
                <th className="py-3 px-4">Organizations</th>
                <th className="py-3 px-4">Monthly MRR</th>
                <th className="py-3 px-4">Avg ARPU</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {industryRows.map((ind) => {
                const Icon = ind.icon;
                return (
                  <tr key={ind.industry} className="hover:bg-slate-800/40 transition">
                    <td className="py-4 px-6 font-sans">
                      <div className="flex items-center space-x-3">
                        <div
                          style={{ backgroundColor: ind.accentColor }}
                          className="w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0"
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-white text-xs">{ind.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{ind.industry}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">{ind.tenants} tenants</td>
                    <td className="py-4 px-4 text-emerald-400 font-bold">
                      ${ind.mrr.toLocaleString()} / mo
                    </td>
                    <td className="py-4 px-4 text-slate-300">
                      ${ind.tenants > 0 ? Math.round(ind.mrr / ind.tenants) : 0}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
                        LIVE SYNCED
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
