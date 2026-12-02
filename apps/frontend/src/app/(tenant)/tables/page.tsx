'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  UtensilsCrossed,
  Plus,
  Clock,
  CheckCircle2,
  Users,
  DollarSign,
  CookingPot,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function TablesFloorPage() {
  const { activeTenant } = useAuthStore();
  const [tables] = useState([
    { id: 'T-01', capacity: 2, status: 'OCCUPIED', guest: 'Arthur Vance', bill: '$124.50', server: 'Marco R.' },
    { id: 'T-02', capacity: 4, status: 'OCCUPIED', guest: 'Eleanor Shellstrop', bill: '$248.00', server: 'Sarah K.' },
    { id: 'T-03', capacity: 6, status: 'RESERVED', guest: 'Dr. Smith Party (07:30 PM)', bill: '$0.00', server: 'Marco R.' },
    { id: 'T-04', capacity: 4, status: 'AVAILABLE', guest: 'None', bill: '$0.00', server: 'Unassigned' },
    { id: 'T-05', capacity: 2, status: 'DIRTY', guest: 'Cleaning in progress', bill: '$0.00', server: 'Busser Team' },
    { id: 'T-06', capacity: 8, status: 'AVAILABLE', guest: 'None', bill: '$0.00', server: 'Unassigned' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Restaurant Floor & Table Grid</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
              Dinner Service Active
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Real-time table seating, guest checks, and server section allocations for {activeTenant?.name || 'Grand View Bistro'}.
          </p>
        </div>

        <Link
          href="/kds"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition"
        >
          <CookingPot className="w-3.5 h-3.5" />
          <span>Kitchen Display (KDS)</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {tables.map((tbl) => (
          <div
            key={tbl.id}
            className={`p-4 rounded-2xl border transition shadow-xs flex flex-col justify-between space-y-2 ${
              tbl.status === 'OCCUPIED'
                ? 'bg-amber-50/70 border-amber-300'
                : tbl.status === 'RESERVED'
                ? 'bg-blue-50/70 border-blue-300'
                : tbl.status === 'DIRTY'
                ? 'bg-rose-50/70 border-rose-300'
                : 'bg-surface-card border-line hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-ink-primary">{tbl.id}</span>
              <span className="text-[10px] text-ink-muted">{tbl.capacity} Seats</span>
            </div>

            <div className="text-xs">
              <span
                className={`text-[10px] font-bold block ${
                  tbl.status === 'OCCUPIED' ? 'text-amber-800' : tbl.status === 'RESERVED' ? 'text-blue-800' : 'text-slate-600'
                }`}
              >
                {tbl.status}
              </span>
              <p className="text-[11px] text-ink-secondary truncate mt-0.5">{tbl.guest}</p>
            </div>

            <div className="pt-2 border-t border-line-soft flex items-center justify-between text-[11px]">
              <span className="font-bold text-ink-primary">{tbl.bill}</span>
              <span className="text-ink-muted text-[10px]">{tbl.server}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
