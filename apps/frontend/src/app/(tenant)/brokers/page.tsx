'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Award,
  DollarSign,
  Plus,
  Mail,
  Phone,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function BrokersPage() {
  const { activeTenant } = useAuthStore();
  const [brokers] = useState([
    {
      id: 'brk-1',
      name: 'Alex Chen',
      license: 'IL-RE-88912',
      dealsClosed: 6,
      salesVolume: '$1,420,000',
      commissionEarned: '$42,600',
      email: 'alex@apexrealestate.com',
    },
    {
      id: 'brk-2',
      name: 'Elena Rostova',
      license: 'AZ-RE-44109',
      dealsClosed: 5,
      salesVolume: '$1,180,000',
      commissionEarned: '$35,400',
      email: 'elena@apexrealestate.com',
    },
    {
      id: 'brk-3',
      name: 'David Kim',
      license: 'CA-RE-91823',
      dealsClosed: 4,
      salesVolume: '$820,000',
      commissionEarned: '$24,600',
      email: 'david@apexrealestate.com',
    },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Brokers & Agents Network</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
              Active Licenses
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Broker roster, commission split tiers, and deal closing performance for {activeTenant?.name || 'Apex Real Estate'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Add Broker</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {brokers.map((b) => (
          <div key={b.id} className="bg-surface-card p-5 rounded-2xl border border-line shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-ink-primary">{b.name}</h3>
                <span className="text-[11px] text-ink-muted">Lic: {b.license}</span>
              </div>
              <Award className="w-5 h-5 text-amber-500" />
            </div>

            <div className="pt-2 border-t border-line space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Closed Volume:</span>
                <strong className="text-ink-primary">{b.salesVolume}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Commissions:</span>
                <strong className="text-emerald-600">{b.commissionEarned}</strong>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
