'use client';

import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Receipt } from 'lucide-react';
import { useGymStore } from '@/store/gym-store';

export default function GymBillingPage() {
  const { invoices, markInvoicePaid } = useGymStore();
  const [method, setMethod] = useState<'UPI' | 'CARD' | 'CASH' | 'AUTO_DEBIT'>('UPI');

  const collected = invoices
    .filter((i) => i.status === 'PAID')
    .reduce((acc, i) => acc + i.amount, 0);
  const outstanding = invoices
    .filter((i) => i.status !== 'PAID')
    .reduce((acc, i) => acc + i.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <Receipt className="w-6 h-6 text-rose-600" />
            <span>Dues, Auto-Pay &amp; Club Invoices</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Collect membership renewals, PT packages, and overdue balances via UPI, Card, Cash, or Auto-Debit.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-ink-secondary">Collection Method:</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as 'UPI' | 'CARD' | 'CASH' | 'AUTO_DEBIT')}
            className="px-3 py-2 rounded-xl border border-line bg-surface-card text-xs font-bold"
          >
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="AUTO_DEBIT">Auto-Debit</option>
            <option value="CASH">Cash</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-card p-5 rounded-2xl border border-line">
          <span className="text-xs font-semibold uppercase text-ink-muted">Collected Revenue</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">₹{collected.toLocaleString()}</p>
        </div>
        <div className="bg-surface-card p-5 rounded-2xl border border-line">
          <span className="text-xs font-semibold uppercase text-ink-muted">Pending / Overdue Dues</span>
          <p className="text-2xl font-black text-rose-600 mt-1">₹{outstanding.toLocaleString()}</p>
        </div>
        <div className="bg-surface-card p-5 rounded-2xl border border-line">
          <span className="text-xs font-semibold uppercase text-ink-muted">Total Invoices</span>
          <p className="text-2xl font-black text-ink-primary mt-1">{invoices.length}</p>
        </div>
      </div>

      <div className="bg-surface-card rounded-2xl border border-line overflow-hidden divide-y divide-line">
        {invoices.map((inv) => (
          <div
            key={inv.id}
            className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-ink-muted">{inv.invoiceNo}</span>
                <span className="font-bold text-sm text-ink-primary">{inv.memberName}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    inv.status === 'PAID'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : inv.status === 'OVERDUE'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {inv.status}
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-0.5">
                {inv.description} • ₹{inv.amount.toLocaleString()}
                {inv.paidAt ? ` • Paid ${inv.paidAt} (${inv.method})` : ''}
              </p>
            </div>

            {inv.status === 'PAID' ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                <CheckCircle2 className="w-4 h-4" />
                Settled
              </span>
            ) : (
              <button
                type="button"
                onClick={() => markInvoicePaid(inv.id, method)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Collect via {method}</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
