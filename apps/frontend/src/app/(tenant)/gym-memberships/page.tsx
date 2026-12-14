'use client';

import React, { useState } from 'react';
import { CreditCard, Plus, RefreshCw, Snowflake, X } from 'lucide-react';
import { useGymStore } from '@/store/gym-store';

export default function GymMembershipsPage() {
  const { plans, members, addPlan, renewMemberPlan, toggleFreezeMember } = useGymStore();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '',
    durationDays: 30,
    price: 2999,
    accessWindow: '24/7 All-Access' as '24/7 All-Access' | 'Off-Peak (6AM-4PM)' | 'VIP + PT + Sauna',
    includedPtSessions: 2,
    freezeLimitDays: 7,
  });

  const attentionMembers = members.filter(
    (m) => m.status === 'EXPIRING_SOON' || m.status === 'EXPIRED' || m.status === 'FROZEN',
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addPlan(form);
    setForm({
      name: '',
      durationDays: 30,
      price: 2999,
      accessWindow: '24/7 All-Access',
      includedPtSessions: 2,
      freezeLimitDays: 7,
    });
    setShowCreate(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <CreditCard className="w-6 h-6 text-rose-600" />
            <span>Plans, Renewals &amp; Membership Freeze</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Configure recurring access tiers, freeze allowances, included PT credits, and instant renewals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>New Membership Plan</span>
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="bg-surface-card rounded-2xl border border-line p-5 flex flex-col justify-between space-y-4"
          >
            <div>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                {plan.accessWindow}
              </span>
              <h2 className="text-base font-extrabold text-ink-primary mt-2">{plan.name}</h2>
              <p className="text-2xl font-black text-ink-primary mt-2">
                ₹{plan.price.toLocaleString()}
                <span className="text-xs font-normal text-ink-muted"> / {plan.durationDays}d</span>
              </p>
            </div>
            <div className="space-y-1.5 text-xs text-ink-secondary pt-3 border-t border-line">
              <p>• Included PT Credits: {plan.includedPtSessions}</p>
              <p>• Max Freeze Allowance: {plan.freezeLimitDays} days</p>
              <p className="font-semibold text-ink-primary">
                • Active Subscribers: {plan.activeMembersCount}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Renewal & Freeze Action Queue */}
      <div className="bg-surface-card rounded-2xl border border-line overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink-primary">
            Renewals, Expiring &amp; Frozen Memberships Queue
          </h2>
          <span className="text-xs font-mono text-rose-600 font-bold">
            {attentionMembers.length} requiring action
          </span>
        </div>
        <div className="divide-y divide-line">
          {attentionMembers.map((m) => (
            <div
              key={m.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-ink-primary">{m.fullName}</span>
                  <span className="font-mono text-[11px] text-ink-muted">{m.memberCode}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    {m.status}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">
                  {m.planName} • Expiry: {m.expiryDate}
                  {m.freezeReason ? ` • ${m.freezeReason}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => renewMemberPlan(m.id, m.planId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Renew</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleFreezeMember(m.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-300 bg-sky-50 text-sky-800 text-xs font-bold"
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  <span>{m.status === 'FROZEN' ? 'Unfreeze' : 'Freeze'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-surface-card rounded-2xl border border-line max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-base font-bold text-ink-primary">Create Membership Plan</h3>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="w-4 h-4 text-ink-muted" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Plan Name (e.g., Transformation 6-Month)"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  value={form.durationDays}
                  onChange={(e) => setForm((f) => ({ ...f, durationDays: Number(e.target.value) }))}
                  placeholder="Duration (days)"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
                  placeholder="Price (INR)"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={0}
                  value={form.includedPtSessions}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, includedPtSessions: Number(e.target.value) }))
                  }
                  placeholder="Included PT Sessions"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={form.freezeLimitDays}
                  onChange={(e) => setForm((f) => ({ ...f, freezeLimitDays: Number(e.target.value) }))}
                  placeholder="Freeze Limit (days)"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Save Plan
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
