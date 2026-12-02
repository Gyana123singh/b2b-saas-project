'use client';

import React, { useState } from 'react';
import {
  Briefcase,
  Clock,
  DollarSign,
  TrendingUp,
  FileCheck,
  CheckCircle2,
  Plus,
} from 'lucide-react';

export default function AgencyWorkspace() {
  return (
    <div className="space-y-6">
      {/* Agency Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Service & Digital Agency Suite</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Client retainers, employee billable timesheets, project deliverables, and milestone approvals.
            </p>
          </div>
        </div>

        <button className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs shadow-sm transition">
          <Plus className="w-4 h-4" />
          <span>New Retainer Contract</span>
        </button>
      </div>

      {/* Retainer Tracker & Timesheet Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <h3 className="font-bold text-slate-900 text-sm mb-4">Active Client Retainers & Hours Burn</h3>
          <div className="space-y-4">
            {[
              { client: 'Acme SaaS Corp', retainer: '$8,500/mo', hoursAllocated: 60, hoursUsed: 42, deliverables: 'Brand Identity & Web App Design' },
              { client: 'Fintech Nexus Ltd', retainer: '$14,000/mo', hoursAllocated: 100, hoursUsed: 88, deliverables: 'SEO Campaign & Paid Ads Optimization' },
              { client: 'Omni Retail Group', retainer: '$6,000/mo', hoursAllocated: 40, hoursUsed: 15, deliverables: 'Mobile App UX Audit & Prototyping' },
            ].map((r, i) => {
              const pct = Math.round((r.hoursUsed / r.hoursAllocated) * 100);
              return (
                <div key={i} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{r.client}</h4>
                      <p className="text-xs text-slate-500">{r.deliverables}</p>
                    </div>
                    <span className="text-sm font-extrabold text-slate-900">{r.retainer}</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="pt-2">
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>Retainer Hours: {r.hoursUsed} of {r.hoursAllocated} hrs</span>
                      <span className="font-bold text-indigo-700">{pct}% burned</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${pct > 85 ? 'bg-amber-500' : 'bg-indigo-600'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Timesheet Logger */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center space-x-2">
            <Clock className="w-4 h-4 text-indigo-700" />
            <span>Log Billable Hours</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Target Client</label>
              <select className="w-full p-2 border border-slate-200 rounded-lg bg-white">
                <option>Acme SaaS Corp</option>
                <option>Fintech Nexus Ltd</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Hours Spent</label>
              <input type="number" defaultValue={3.5} className="w-full p-2 border border-slate-200 rounded-lg" />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Task Description</label>
              <textarea rows={3} defaultValue="Figma mobile checkout redesign & responsive testing" className="w-full p-2 border border-slate-200 rounded-lg" />
            </div>

            <button className="w-full py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white font-bold rounded-xl transition mt-2">
              Submit Billable Timesheet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
