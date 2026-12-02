'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Plus,
  DollarSign,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function ClientsPage() {
  const { activeTenant } = useAuthStore();
  const [clients] = useState([
    { id: 'cli-1', name: 'Vance Refrigeration Corp', retainer: '$14,500/mo', activeProjects: 2, lead: 'Alex Chen', health: 'EXCELLENT' },
    { id: 'cli-2', name: 'Good Place Sustainable Living', retainer: '$22,000/mo', activeProjects: 3, lead: 'Elena Rostova', health: 'EXCELLENT' },
    { id: 'cli-3', name: 'CareWell Polyclinic Group', retainer: '$18,500/mo', activeProjects: 1, lead: 'David Kim', health: 'GOOD' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Agency Clients Directory</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700">
              $84,000 Retainer MRR
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Client accounts, retainers, and milestone delivery for {activeTenant?.name || 'Hyperion Digital'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Onboard Client</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {clients.map((c) => (
          <div key={c.id} className="bg-surface-card p-5 rounded-2xl border border-line shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">{c.name}</h3>
            <div className="pt-2 border-t border-line space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Monthly Retainer:</span>
                <strong className="text-violet-600">{c.retainer}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Active Projects:</span>
                <strong className="text-ink-primary">{c.activeProjects} Sprints</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Account Lead:</span>
                <span className="text-ink-primary">{c.lead}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
