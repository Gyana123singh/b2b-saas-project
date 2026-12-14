'use client';

import React, { useMemo, useState } from 'react';
import {
  Dumbbell,
  Flame,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Snowflake,
  UserCheck,
  X,
} from 'lucide-react';
import { GymMemberStatus, useGymStore } from '@/store/gym-store';

const STATUS_BADGES: Record<GymMemberStatus, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  EXPIRING_SOON: 'bg-amber-50 text-amber-700 border-amber-200',
  FROZEN: 'bg-sky-50 text-sky-700 border-sky-200',
  EXPIRED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function GymMembersPage() {
  const { members, plans, trainers, addMember, toggleFreezeMember, renewMemberPlan } =
    useGymStore();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | GymMemberStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string>(members[0]?.id || '');
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    goal: 'Strength & Body Recomposition',
    planId: plans[0]?.id || '',
    trainerId: trainers[0]?.id || '',
    lockerNumber: '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.qrToken.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      );
    });
  }, [members, query, statusFilter]);

  const activeMember =
    members.find((m) => m.id === selectedId) || filtered[0] || members[0];

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) return;
    const created = addMember(form);
    setSelectedId(created.id);
    setForm({
      fullName: '',
      phone: '',
      email: '',
      goal: 'Strength & Body Recomposition',
      planId: plans[0]?.id || '',
      trainerId: trainers[0]?.id || '',
      lockerNumber: '',
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
            <Dumbbell className="w-6 h-6 text-rose-600" />
            <span>Members 360° Directory</span>
          </h1>
          <p className="text-sm text-ink-secondary mt-0.5">
            Manage club athletes, QR turnstile passes, membership freezes, PT credits, and streaks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Enroll New Member</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface-card p-4 rounded-2xl border border-line flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, GYM code, QR pass, or phone..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-line bg-surface-subtle text-xs text-ink-primary focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'ACTIVE', 'EXPIRING_SOON', 'FROZEN', 'EXPIRED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                statusFilter === st
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-surface-subtle text-ink-secondary border-line hover:text-ink-primary'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Split Directory & 360 Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-surface-card rounded-2xl border border-line overflow-hidden divide-y divide-line">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">
              No members match your filter.
            </div>
          ) : (
            filtered.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`w-full text-left p-4 flex items-center justify-between gap-4 transition ${
                  activeMember?.id === m.id ? 'bg-rose-50/70' : 'hover:bg-surface-subtle'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-ink-primary truncate">
                      {m.fullName}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">{m.memberCode}</span>
                  </div>
                  <p className="text-xs text-ink-secondary mt-0.5 truncate">
                    {m.planName} • Expires {m.expiryDate}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {m.streakDays > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                      <Flame className="w-3.5 h-3.5" />
                      {m.streakDays}d
                    </span>
                  )}
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${STATUS_BADGES[m.status]}`}
                  >
                    {m.status.replace('_', ' ')}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Selected Member 360 Card */}
        {activeMember && (
          <div className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
              <div>
                <span className="font-mono text-[11px] font-bold text-rose-600">
                  {activeMember.memberCode} • {activeMember.qrToken}
                </span>
                <h2 className="text-xl font-extrabold text-ink-primary mt-0.5">
                  {activeMember.fullName}
                </h2>
                <p className="text-xs text-ink-secondary">{activeMember.phone} • {activeMember.email}</p>
              </div>
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${STATUS_BADGES[activeMember.status]}`}
              >
                {activeMember.status.replace('_', ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-ink-muted">Active Plan</span>
                <p className="font-bold text-ink-primary mt-0.5">{activeMember.planName}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-ink-muted">PT Credits / Locker</span>
                <p className="font-bold text-ink-primary mt-0.5">
                  {activeMember.ptCreditsRemaining} PT • {activeMember.lockerNumber || 'No Locker'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-ink-muted">Assigned Coach</span>
                <p className="font-bold text-ink-primary mt-0.5">
                  {activeMember.trainerName || 'Self-Guided'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle border border-line">
                <span className="text-ink-muted">Balance Due</span>
                <p className={`font-bold mt-0.5 ${activeMember.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  ₹{activeMember.balanceDue.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <QrCode className="w-8 h-8 text-rose-400" />
                <div>
                  <p className="text-[10px] font-mono uppercase text-slate-400">
                    24/7 Turnstile QR Pass
                  </p>
                  <p className="font-mono text-sm font-bold">{activeMember.qrToken}</p>
                </div>
              </div>
              <span className="text-xs font-mono text-emerald-400">
                {activeMember.totalVisits} visits
              </span>
            </div>

            {activeMember.freezeReason && (
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-800">
                <strong>Freeze Note:</strong> {activeMember.freezeReason}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => renewMemberPlan(activeMember.id, activeMember.planId)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Renew Plan</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  toggleFreezeMember(
                    activeMember.id,
                    activeMember.status === 'FROZEN' ? undefined : 'Temporary medical/travel freeze',
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold transition"
              >
                <Snowflake className="w-3.5 h-3.5" />
                <span>{activeMember.status === 'FROZEN' ? 'Unfreeze (+7d)' : 'Freeze Plan'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Enroll Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-card rounded-2xl border border-line max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-lg font-extrabold text-ink-primary flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-rose-600" />
                <span>Enroll New Gym Member</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">
                    Smart Locker #
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. L-31"
                    value={form.lockerNumber}
                    onChange={(e) => setForm((f) => ({ ...f, lockerNumber: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">
                    Membership Plan
                  </label>
                  <select
                    value={form.planId}
                    onChange={(e) => setForm((f) => ({ ...f, planId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.price})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">
                    Assigned Coach
                  </label>
                  <select
                    value={form.trainerId}
                    onChange={(e) => setForm((f) => ({ ...f, trainerId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                  >
                    {trainers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">
                  Fitness Goal
                </label>
                <input
                  type="text"
                  value={form.goal}
                  onChange={(e) => setForm((f) => ({ ...f, goal: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-xl border border-line text-xs font-semibold text-ink-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Enroll & Issue QR Pass</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
