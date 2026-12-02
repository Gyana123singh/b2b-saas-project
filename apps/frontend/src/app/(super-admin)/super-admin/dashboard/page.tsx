'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  FolderTree,
  Building2,
  Users,
  CreditCard,
  Layers,
  Sliders,
  DollarSign,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Server,
  Database,
  Cpu,
  Sparkles,
  ExternalLink,
  GraduationCap,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { IndustryType } from '@businessos/shared';

export default function SuperAdminDashboardPage() {
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | '12m'>('30d');

  const industriesList = Object.values(INDUSTRY_REGISTRY).filter((i) => i.id !== IndustryType.CUSTOM);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* =========================================================================
          TOP BANNER: Welcome Cockpit, Cluster Health & Global Metrics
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Cluster Status: Operational
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Multi-tenant governance, industry vertical registries, subscription billing, and infrastructure telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/super-admin/industries?create=1"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/25 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>+ Create New Industry</span>
          </Link>
          <Link
            href="/super-admin/industries"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
          >
            <FolderTree className="w-3.5 h-3.5 text-slate-400" />
            <span>Universal Industry Hub</span>
          </Link>
          <Link
            href="/super-admin/modules"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
          >
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span>Module Registry</span>
          </Link>
        </div>
      </div>

      {/* =========================================================================
          8 PLATFORM KPI CARDS (Section 4)
         ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Industries */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Total Industries</span>
            <FolderTree className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">6 Active</div>
          <div className="mt-2 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> All templates published
          </div>
        </div>

        {/* KPI 2: Total Registered Tenants */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Total Tenants</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">342</div>
          <div className="mt-2 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" /> +28 this month
          </div>
        </div>

        {/* KPI 3: Active Tenants */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Active Tenants</span>
            <Building2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">328</div>
          <div className="mt-2 text-[11px] text-slate-400 font-mono">
            95.9% operational health
          </div>
        </div>

        {/* KPI 4: Total Modules */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Total Modules</span>
            <Layers className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">48</div>
          <div className="mt-2 text-[11px] text-purple-400 font-mono">
            Across 6 industry schemas
          </div>
        </div>

        {/* KPI 5: Active Features */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Published Features</span>
            <Sliders className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">184</div>
          <div className="mt-2 text-[11px] text-emerald-400 font-mono">
            100% entitlement verified
          </div>
        </div>

        {/* KPI 6: Monthly Recurring Revenue (MRR) */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Platform MRR</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">$248,500</div>
          <div className="mt-2 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +24.8% ARR Run-rate: $2.98M
          </div>
        </div>

        {/* KPI 7: Active Subscriptions */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Active Subscriptions</span>
            <CreditCard className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">318</div>
          <div className="mt-2 text-[11px] text-slate-400 font-mono">
            Growth & Enterprise tiers
          </div>
        </div>

        {/* KPI 8: Custom Feature Requests */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] uppercase font-bold tracking-wider">Custom Requests</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white mt-2">14</div>
          <div className="mt-2 text-[11px] text-amber-400 font-mono">
            Pending engineering review
          </div>
        </div>
      </div>

      {/* =========================================================================
          ANALYTICS & INFRASTRUCTURE TELEMETRY ROW
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Tenant Growth Chart (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Platform Tenant Influx & Industry Growth</h2>
              <p className="text-xs text-slate-400">Cross-industry tenant onboarding trajectory (Q1-Q3 2026)</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                +148% Annual Velocity
              </span>
            </div>
          </div>

          {/* SVG Area Chart */}
          <div className="w-full h-56 pt-2">
            <svg viewBox="0 0 600 180" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="adminGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="30" x2="600" y2="30" stroke="#1E293B" strokeWidth="1" />
              <line x1="0" y1="80" x2="600" y2="80" stroke="#1E293B" strokeWidth="1" />
              <line x1="0" y1="130" x2="600" y2="130" stroke="#1E293B" strokeWidth="1" />

              <path
                d="M 20 150 Q 120 130 220 90 T 420 50 T 580 20 L 580 170 L 20 170 Z"
                fill="url(#adminGrad)"
              />
              <path
                d="M 20 150 Q 120 130 220 90 T 420 50 T 580 20"
                fill="none"
                stroke="#6366F1"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {[
                { x: 20, y: 150, val: '80' },
                { x: 140, y: 125, val: '140' },
                { x: 260, y: 85, val: '210' },
                { x: 380, y: 55, val: '280' },
                { x: 500, y: 35, val: '315' },
                { x: 580, y: 20, val: '342' },
              ].map((pt, i) => (
                <circle key={i} cx={pt.x} cy={pt.y} r="4" fill="#6366F1" stroke="#0F172A" strokeWidth="2" />
              ))}

              <text x="20" y="180" fontSize="10" fill="#64748B" textAnchor="middle">Jan</text>
              <text x="140" y="180" fontSize="10" fill="#64748B" textAnchor="middle">Mar</text>
              <text x="260" y="180" fontSize="10" fill="#64748B" textAnchor="middle">May</text>
              <text x="380" y="180" fontSize="10" fill="#64748B" textAnchor="middle">Jul</text>
              <text x="500" y="180" fontSize="10" fill="#64748B" textAnchor="middle">Sep</text>
              <text x="580" y="180" fontSize="10" fill="#64748B" textAnchor="middle">Nov</text>
            </svg>
          </div>
        </div>

        {/* Right: Infrastructure Telemetry Health */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-white">System Infrastructure</h2>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                Operational
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Real-time distributed cluster telemetry</p>

            <div className="space-y-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <Database className="w-4 h-4 text-emerald-400" />
                  <span>MongoDB Replica Cluster</span>
                </div>
                <span className="text-emerald-400 font-bold">12ms • Healthy</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <Cpu className="w-4 h-4 text-blue-400" />
                  <span>Redis Distributed Cache</span>
                </div>
                <span className="text-blue-400 font-bold">2ms • 99.4% Hit</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <Server className="w-4 h-4 text-purple-400" />
                  <span>RabbitMQ Event Queue</span>
                </div>
                <span className="text-purple-400 font-bold">0 Pending • Drained</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>Socket.IO Engine</span>
                </div>
                <span className="text-cyan-400 font-bold">1,840 Connections</span>
              </div>
            </div>
          </div>

          <Link
            href="/super-admin/monitoring"
            className="mt-4 pt-3 border-t border-slate-800 text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center justify-center gap-1"
          >
            Open Advanced Infrastructure Metrics <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* =========================================================================
          UNIVERSAL INDUSTRY CONTROL OVERVIEW GRID (Section 4 & 5)
         ========================================================================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Universal Industry Verticals Catalog</h2>
            <p className="text-xs text-slate-400">
              Select any industry vertical to manage its isolated schema, modules, features, workflows, and permissions.
            </p>
          </div>
          <Link
            href="/super-admin/industries"
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            Manage Universal Control Center →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {industriesList.map((ind) => {
            const Icon = ind.icon;
            // Simulated active tenant numbers per industry
            const tenantCounts: Record<string, number> = {
              REAL_ESTATE: 112,
              RETAIL_WHOLESALE: 88,
              HEALTHCARE: 46,
              EDUCATION: 42,
              RESTAURANT_HOTEL: 34,
              SERVICE_AGENCY: 20,
            };
            const count = tenantCounts[ind.id] || 15;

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
                      <span className="text-[10px] text-slate-500 uppercase block">Tenants</span>
                      <strong className="text-white font-mono">{count}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block">Modules</span>
                      <strong className="text-white font-mono">
                        {ind.navigation.flatMap((g) => g.items).length}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block">Version</span>
                      <strong className="text-indigo-400 font-mono">v2.4</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <Link
                    href={`/super-admin/industries?industry=${ind.id}`}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <span>Configure Schema & Modules</span>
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
    </div>
  );
}
