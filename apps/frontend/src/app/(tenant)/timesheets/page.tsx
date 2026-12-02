'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Plus,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function TimesheetsPage() {
  const { activeTenant } = useAuthStore();
  const [entries] = useState([
    { id: 'ts-1', dev: 'Alex Chen', client: 'Vance Corp', project: 'Cloud Architecture Migration', hours: 38.5, billable: true, rate: '$150/hr' },
    { id: 'ts-2', dev: 'Elena Rostova', client: 'Good Place', project: 'Brand & UX Design System', hours: 42.0, billable: true, rate: '$160/hr' },
    { id: 'ts-3', dev: 'David Kim', client: 'CareWell', project: 'HIPAA Portal Security Audit', hours: 35.0, billable: true, rate: '$175/hr' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Team Timesheets & Billable Hours</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700">
              92% Utilization
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Weekly client sprint hours, billable rates, and engineer logs for {activeTenant?.name || 'Hyperion Digital'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Log Hours</span>
        </button>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Team Member</th>
              <th className="py-3 px-4">Client & Project</th>
              <th className="py-3 px-4">Logged Hours</th>
              <th className="py-3 px-4">Billable Rate</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {entries.map((e) => (
              <tr key={e.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{e.dev}</td>
                <td className="py-3.5 px-4">
                  <span className="font-semibold text-ink-primary block">{e.client}</span>
                  <span className="text-[11px] text-ink-muted">{e.project}</span>
                </td>
                <td className="py-3.5 px-4 font-bold text-ink-primary">{e.hours} hrs</td>
                <td className="py-3.5 px-4 font-medium text-violet-700">{e.rate}</td>
                <td className="py-3.5 px-4">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                    APPROVED
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
