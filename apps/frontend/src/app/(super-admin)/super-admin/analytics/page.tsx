'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Users,
  Building2,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Download,
  Filter,
  GraduationCap,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  Layers,
  Dumbbell,
  Home,
} from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';

export default function PlatformAnalyticsPage() {
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | '1y'>('30d');

  const INDUSTRY_METRICS = [
    { industry: IndustryType.EDUCATION, name: 'School Management (K-12)', tenants: 114, mrr: 48500, growth: '+18.4%', icon: GraduationCap, color: 'text-emerald-400', barColor: 'bg-emerald-500' },
    { industry: IndustryType.RESIDENTIAL_COLLEGE, name: 'Residential College ERP', tenants: 36, mrr: 38200, growth: '+34.2%', icon: Building2, color: 'text-teal-400', barColor: 'bg-teal-500' },
    { industry: IndustryType.REAL_ESTATE, name: 'Real Estate', tenants: 84, mrr: 36200, growth: '+14.2%', icon: Building2, color: 'text-amber-400', barColor: 'bg-amber-500' },
    { industry: IndustryType.HEALTHCARE, name: 'Healthcare & Clinics', tenants: 58, mrr: 29800, growth: '+22.1%', icon: Stethoscope, color: 'text-rose-400', barColor: 'bg-rose-500' },
    { industry: IndustryType.RETAIL_WHOLESALE, name: 'Retail & Wholesale', tenants: 42, mrr: 18400, growth: '+9.8%', icon: ShoppingBag, color: 'text-blue-400', barColor: 'bg-blue-500' },
    { industry: IndustryType.RESTAURANT_HOTEL, name: 'Restaurant & Hotel', tenants: 28, mrr: 12600, growth: '+16.5%', icon: UtensilsCrossed, color: 'text-orange-400', barColor: 'bg-orange-500' },
    { industry: IndustryType.SERVICE_AGENCY, name: 'Digital Agency', tenants: 16, mrr: 7200, growth: '+11.0%', icon: Briefcase, color: 'text-purple-400', barColor: 'bg-purple-500' },
    { industry: IndustryType.GYM_FITNESS, name: 'Gym & Fitness Club', tenants: 24, mrr: 11400, growth: '+28.6%', icon: Dumbbell, color: 'text-rose-400', barColor: 'bg-rose-500' },
    { industry: IndustryType.APARTMENT_SOCIETY, name: 'Apartment & Society ERP', tenants: 32, mrr: 19600, growth: '+31.5%', icon: Home, color: 'text-sky-400', barColor: 'bg-sky-500' },
  ];

  const totalMRR = INDUSTRY_METRICS.reduce((acc, i) => acc + i.mrr, 0);
  const totalTenants = INDUSTRY_METRICS.reduce((acc, i) => acc + i.tenants, 0);

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <BarChart3 className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Universal Platform Analytics</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md border border-emerald-500/30">
                  Global Metrics Engine
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Consolidated cross-industry ARR, tenant churn, module adoption velocity, and growth distribution.
              </p>
            </div>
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
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 rounded-xl transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* TOP KPI OVERVIEW TILES */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Global Platform ARR</span>
            <span className="text-emerald-400 flex items-center text-[11px] font-mono">
              <ArrowUpRight className="w-3.5 h-3.5" /> +19.4%
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">
            ${((totalMRR * 12) / 1000000).toFixed(2)}M
          </div>
          <div className="text-xs text-slate-500 mt-1">Monthly Run-rate: ${(totalMRR).toLocaleString()}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Tenant Organizations</span>
            <span className="text-emerald-400 flex items-center text-[11px] font-mono">
              <ArrowUpRight className="w-3.5 h-3.5" /> +28 this mo
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">{totalTenants}</div>
          <div className="text-xs text-slate-500 mt-1">Across 6 supported industries</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Net Revenue Retention (NRR)</span>
            <span className="text-emerald-400 flex items-center text-[11px] font-mono">
              114.8%
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">114.8%</div>
          <div className="text-xs text-emerald-400 mt-1">Negative net churn achieved</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Avg Revenue Per User (ARPU)</span>
            <span className="text-indigo-400 font-mono text-xs">Tier: Mixed</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white mt-2">
            ${Math.round(totalMRR / totalTenants)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Per organization per month</div>
        </div>
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* REVENUE GROWTH TIMELINE (2 COLUMNS) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Monthly Recurring Revenue (MRR) Velocity
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Continuous growth trajectory over the past 12 months</p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
              Target: $2.0M ARR
            </span>
          </div>

          <div className="h-64 flex items-end justify-between gap-3 px-2 pt-6 border-b border-slate-800 pb-2">
            {[48, 55, 62, 70, 78, 86, 95, 108, 120, 134, 142, 152].map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                <div className="opacity-0 group-hover:opacity-100 text-[10px] font-mono text-indigo-300 transition-opacity">
                  ${val}k
                </div>
                <div
                  style={{ height: `${(val / 160) * 100}%` }}
                  className="w-full bg-gradient-to-t from-indigo-900/60 to-indigo-500 hover:to-indigo-400 rounded-t transition-all duration-300"
                ></div>
                <span className="text-[10px] font-mono text-slate-500 group-hover:text-slate-300">
                  {['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'][i]}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-4 text-xs text-slate-400 font-mono">
            <span>Dec 2025: $48,000 / mo</span>
            <span>Nov 2026: $152,700 / mo (+218% YoY)</span>
          </div>
        </div>

        {/* INDUSTRY SHARE BREAKDOWN (1 COLUMN) */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">
              Industry Revenue Share
            </h2>
            <p className="text-xs text-slate-400 mb-6">Distribution across supported business sectors</p>

            <div className="space-y-4">
              {INDUSTRY_METRICS.map((ind) => {
                const percentage = Math.round((ind.mrr / totalMRR) * 100);
                const Icon = ind.icon;

                return (
                  <div key={ind.industry} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <Icon className={`w-3.5 h-3.5 ${ind.color}`} />
                        <span className="text-slate-200 font-medium">{ind.name}</span>
                      </div>
                      <span className="font-mono text-white font-semibold">{percentage}%</span>
                    </div>

                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${percentage}%` }}
                        className={`h-full ${ind.barColor} rounded-full transition-all duration-500`}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 text-[11px] text-slate-500">
            Education and Real Estate represent 56% of total platform volume.
          </div>
        </div>
      </div>

      {/* DETAILED INDUSTRY BREAKDOWN TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 bg-slate-950/60">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Sector Cohort Performance Breakdown
          </h2>
        </div>
        <table className="w-full text-left border-collapse text-xs text-slate-300">
          <thead>
            <tr className="bg-slate-950/80 border-b border-slate-800 uppercase font-mono text-slate-400 text-[11px]">
              <th className="py-3 px-6">Industry Sector</th>
              <th className="py-3 px-4">Active Organizations</th>
              <th className="py-3 px-4">Monthly Recurring Revenue</th>
              <th className="py-3 px-4">Avg ARPU</th>
              <th className="py-3 px-4">MoM Growth</th>
              <th className="py-3 px-6 text-right">Health Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            {INDUSTRY_METRICS.map((ind) => {
              const Icon = ind.icon;
              return (
                <tr key={ind.industry} className="hover:bg-slate-800/40 transition">
                  <td className="py-4 px-6 font-sans">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                        <Icon className={`w-4 h-4 ${ind.color}`} />
                      </div>
                      <div>
                        <div className="font-semibold text-white text-xs">{ind.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">Template: {ind.industry}</div>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-4">{ind.tenants} tenants</td>

                  <td className="py-4 px-4 text-emerald-400 font-bold">
                    ${ind.mrr.toLocaleString()} / mo
                  </td>

                  <td className="py-4 px-4 text-slate-300">
                    ${Math.round(ind.mrr / ind.tenants)}
                  </td>

                  <td className="py-4 px-4 text-emerald-400">
                    {ind.growth}
                  </td>

                  <td className="py-4 px-6 text-right">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
                      OPTIMAL GROWTH
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
