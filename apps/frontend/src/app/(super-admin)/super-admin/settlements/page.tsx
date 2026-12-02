'use client';

import React, { useState } from 'react';
import {
  DollarSign,
  Send,
  CheckCircle2,
  Clock,
  Building,
  CreditCard,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface SettlementBatch {
  id: string;
  vendorName: string;
  amount: number;
  ordersCount: number;
  period: string;
  payoutStatus: 'PENDING_RELEASE' | 'TRANSFERRED' | 'HOLD_FOR_AUDIT';
  destinationBank: string;
}

const SETTLEMENTS: SettlementBatch[] = [
  { id: 'SET-901', vendorName: 'Apex Commercial Supplies Ltd', amount: 32400.0, ordersCount: 48, period: 'Nov 1 - Nov 15, 2026', payoutStatus: 'PENDING_RELEASE', destinationBank: 'JPMorgan Chase (****4891)' },
  { id: 'SET-902', vendorName: 'Sunrise Wholesale Distro Corp', amount: 58900.0, ordersCount: 112, period: 'Nov 1 - Nov 15, 2026', payoutStatus: 'PENDING_RELEASE', destinationBank: 'Bank of America (****9023)' },
  { id: 'SET-903', vendorName: 'MedTech Pharma Wholesale', amount: 12000.0, ordersCount: 19, period: 'Nov 1 - Nov 15, 2026', payoutStatus: 'HOLD_FOR_AUDIT', destinationBank: 'Wells Fargo (****1140)' },
  { id: 'SET-904', vendorName: 'Omni Kitchen & Hospitality Equip', amount: 21500.0, ordersCount: 26, period: 'Oct 16 - Oct 31, 2026', payoutStatus: 'TRANSFERRED', destinationBank: 'Citibank (****7721)' },
];

export default function SuperAdminSettlementsPage() {
  const [batches, setBatches] = useState<SettlementBatch[]>(SETTLEMENTS);
  const [disbursed, setDisbursed] = useState(false);

  const releaseBatch = (id: string) => {
    setBatches((prev) =>
      prev.map((b) => (b.id === id ? { ...b, payoutStatus: 'TRANSFERRED' } : b))
    );
  };

  const releaseAll = () => {
    setBatches((prev) =>
      prev.map((b) =>
        b.payoutStatus === 'PENDING_RELEASE' ? { ...b, payoutStatus: 'TRANSFERRED' } : b
      )
    );
    setDisbursed(true);
    setTimeout(() => setDisbursed(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
            <DollarSign className="w-6 h-6 text-emerald-400" />
            <span>Multi-Vendor Settlement & Payout Engine</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Automated Stripe / Razorpay escrow settlements, commission ledger deduction, and disbursement logs.
          </p>
        </div>

        <button
          onClick={releaseAll}
          className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition"
        >
          <Send className="w-4 h-4" />
          <span>Release Pending Batch Payouts ($91.3k)</span>
        </button>
      </div>

      {disbursed && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Automated ACH/Wire disbursement executed! Notifications dispatched to vendors.</span>
        </div>
      )}

      {/* Settlements Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-white text-xs">Escrow Settlement Ledger</h3>
          <span className="text-xs text-slate-500 font-mono">Bi-Weekly Automated Cycle</span>
        </div>

        <div className="divide-y divide-slate-800/60">
          {batches.map((b) => (
            <div
              key={b.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-800/20 transition"
            >
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold text-blue-400">{b.id}</span>
                  <span className="text-xs text-slate-500">•</span>
                  <span className="font-bold text-white text-sm">{b.vendorName}</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Cycle: {b.period} • {b.ordersCount} B2B Purchase Orders Fulfilled
                </p>
                <div className="flex items-center space-x-1.5 text-xs text-slate-500 mt-1 font-mono">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{b.destinationBank}</span>
                </div>
              </div>

              <div className="flex items-center space-x-6 shrink-0">
                <div className="text-right">
                  <span className="text-lg font-extrabold text-white">
                    ${b.amount.toLocaleString()}
                  </span>
                  <div className="mt-0.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        b.payoutStatus === 'TRANSFERRED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : b.payoutStatus === 'PENDING_RELEASE'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {b.payoutStatus.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {b.payoutStatus === 'PENDING_RELEASE' && (
                  <button
                    onClick={() => releaseBatch(b.id)}
                    className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
                  >
                    Release Now
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
