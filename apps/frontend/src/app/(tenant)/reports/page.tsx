'use client';

import React from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Calendar,
  Users,
  DollarSign,
  Package,
} from 'lucide-react';

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Executive Reports & Business Analytics</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Cross-module business intelligence, revenue forecasting, employee performance, and export.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => alert('Generating CSV report export...')}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs transition"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => alert('Generating comprehensive PDF report...')}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Export Executive PDF</span>
          </button>
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
          <h4 className="font-bold text-sm text-slate-900 mb-3">Revenue by Business Module</h4>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <span>Real Estate Sales Commissions</span>
              <span className="font-bold text-slate-900">$85,150 (58%)</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="bg-blue-600 h-full w-[58%]" />
            </div>

            <div className="flex justify-between items-center pt-2">
              <span>Retail & POS Product Sales</span>
              <span className="font-bold text-slate-900">$34,200 (24%)</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full w-[24%]" />
            </div>

            <div className="flex justify-between items-center pt-2">
              <span>Client Services & Retainers</span>
              <span className="font-bold text-slate-900">$26,500 (18%)</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="bg-purple-500 h-full w-[18%]" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
          <h4 className="font-bold text-sm text-slate-900 mb-3">Conversion & Lead Velocity</h4>
          <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 mb-4">
            <span className="text-xs text-blue-900 font-semibold">Average Pipeline Cycle:</span>
            <p className="text-2xl font-extrabold text-blue-950 mt-1">14.2 Days</p>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Inquiries originating from verified webhooks convert 28% faster than manual walk-in entries.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
          <h4 className="font-bold text-sm text-slate-900 mb-3">Staff Productivity Index</h4>
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 mb-4">
            <span className="text-xs text-emerald-900 font-semibold">Sprint Completion Rate:</span>
            <p className="text-2xl font-extrabold text-emerald-950 mt-1">94.8%</p>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            42 of 47 sprint deliverables resolved across all assigned branches this month.
          </p>
        </div>
      </div>
    </div>
  );
}
