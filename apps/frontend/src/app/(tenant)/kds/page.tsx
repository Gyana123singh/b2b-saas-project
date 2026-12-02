'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CookingPot,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function KitchenDisplayPage() {
  const { activeTenant } = useAuthStore();
  const [tickets, setTickets] = useState([
    { id: 'TKT-104', table: 'Table T-01', time: '8m ago', items: ['1x Ribeye Steak (Med-Rare)', '1x Truffle Fries', '1x Ceasar Salad'], status: 'COOKING' },
    { id: 'TKT-105', table: 'Table T-02', time: '3m ago', items: ['2x Pan-Seared Salmon', '1x Asparagus Risotto'], status: 'PREPARING' },
    { id: 'TKT-106', table: 'Bar Seat 04', time: '1m ago', items: ['1x Wagyu Sliders', '2x Old Fashioned'], status: 'NEW' },
  ]);

  const markComplete = (id: string) => {
    setTickets((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Kitchen Display System (KDS)</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 animate-pulse">
              Live Kitchen Queue
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Real-time culinary order routing and preparation timing for {activeTenant?.name || 'Grand View Bistro'}.
          </p>
        </div>

        <Link href="/tables" className="text-xs font-semibold text-amber-600 hover:underline">
          ← Back to Floor Tables
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tickets.map((t) => (
          <div key={t.id} className="bg-surface-card p-5 rounded-2xl border-2 border-amber-400 shadow-md flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between border-b border-line pb-2">
                <span className="font-mono font-bold text-sm text-ink-primary">{t.id}</span>
                <span className="font-bold text-primary text-xs">{t.table}</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-amber-700 mt-2 font-medium">
                <Clock className="w-3.5 h-3.5" />
                <span>Elapsed: {t.time}</span>
              </div>

              <div className="mt-3 space-y-1.5">
                {t.items.map((item, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-surface-subtle text-xs font-bold text-ink-primary">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => markComplete(t.id)}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
            >
              Mark Order Ready (Bump)
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
