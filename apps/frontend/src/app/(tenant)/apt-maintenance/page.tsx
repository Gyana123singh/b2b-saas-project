'use client';

import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Plus, Receipt } from 'lucide-react';
import { useApartmentStore } from '@/store/apartment-store';

export default function ApartmentMaintenancePage() {
  const { maintenanceBills, generateMonthlyBills, payMaintenanceBill } = useApartmentStore();
  const [billingMonth, setBillingMonth] = useState('January 2027');
  const [ratePerSqFt, setRatePerSqFt] = useState(2.2);
  const [method, setMethod] = useState<'UPI' | 'NEFT' | 'CARD' | 'AUTO_DEBIT'>('UPI');

  const collected = maintenanceBills
    .filter((b) => b.status === 'PAID')
    .reduce((acc, b) => acc + b.totalAmount, 0);
  const pending = maintenanceBills
    .filter((b) => b.status !== 'PAID')
    .reduce((acc, b) => acc + b.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <Receipt className="w-6 h-6 text-sky-600" />
            <span>RWA Maintenance &amp; Utility Billing</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            ADDA-grade sq.ft maintenance generation, water &amp; DG backup charges, sinking fund, and online receipts.
          </p>
        </div>

        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as 'UPI' | 'NEFT' | 'CARD' | 'AUTO_DEBIT')}
          className="px-3 py-2 rounded-xl border border-line bg-surface-card text-xs font-bold"
        >
          <option value="UPI">Collect via UPI</option>
          <option value="NEFT">Collect via NEFT</option>
          <option value="AUTO_DEBIT">Auto-Debit</option>
          <option value="CARD">Card</option>
        </select>
      </div>

      {/* Summary + Bulk Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-3 bg-surface-card p-5 rounded-2xl border border-line">
          <span className="text-xs font-semibold uppercase text-ink-muted">RWA Collected</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">₹{collected.toLocaleString()}</p>
        </div>
        <div className="lg:col-span-3 bg-surface-card p-5 rounded-2xl border border-line">
          <span className="text-xs font-semibold uppercase text-ink-muted">Pending / Overdue</span>
          <p className="text-2xl font-black text-rose-600 mt-1">₹{pending.toLocaleString()}</p>
        </div>
        <div className="lg:col-span-6 bg-surface-card p-5 rounded-2xl border border-line flex flex-col sm:flex-row items-stretch sm:items-end gap-3 text-xs">
          <div className="flex-1">
            <label className="block font-semibold text-ink-secondary mb-1">Billing Month</label>
            <input
              type="text"
              value={billingMonth}
              onChange={(e) => setBillingMonth(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
          </div>
          <div className="w-28">
            <label className="block font-semibold text-ink-secondary mb-1">₹ / sq.ft</label>
            <input
              type="number"
              step="0.1"
              value={ratePerSqFt}
              onChange={(e) => setRatePerSqFt(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
            />
          </div>
          <button
            type="button"
            onClick={() => generateMonthlyBills(billingMonth, ratePerSqFt)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Generate Bills</span>
          </button>
        </div>
      </div>

      {/* Bills List */}
      <div className="bg-surface-card rounded-2xl border border-line overflow-hidden divide-y divide-line">
        {maintenanceBills.map((b) => (
          <div
            key={b.id}
            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-sky-600">{b.billNo}</span>
                <span className="font-bold text-sm text-ink-primary">
                  {b.flatLabel} — {b.residentName}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    b.status === 'PAID'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : b.status === 'OVERDUE'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {b.status}
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-0.5">
                {b.billingMonth} • Base ₹{b.baseCharge} + Water/DG ₹{b.waterAndDgCharge} + Sinking ₹{b.sinkingFund} ={' '}
                <strong className="text-ink-primary">₹{b.totalAmount.toLocaleString()}</strong>
                {b.paidAt ? ` • Paid ${b.paidAt} (${b.method})` : ` • Due ${b.dueDate}`}
              </p>
            </div>

            {b.status === 'PAID' ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                <CheckCircle2 className="w-4 h-4" /> Paid
              </span>
            ) : (
              <button
                type="button"
                onClick={() => payMaintenanceBill(b.id, method)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Mark Paid ({method})</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
