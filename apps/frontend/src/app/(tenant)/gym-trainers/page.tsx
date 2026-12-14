'use client';

import React, { useState } from 'react';
import { Award, CheckCircle2, Dumbbell, Plus, Star } from 'lucide-react';
import { useGymStore } from '@/store/gym-store';

export default function GymTrainersPage() {
  const { trainers, members, ptBookings, schedulePtSession, completePtSession } = useGymStore();
  const [form, setForm] = useState({
    memberId: members[0]?.id || '',
    trainerId: trainers[0]?.id || '',
    scheduledAt: '2026-12-16 07:30',
    focusArea: 'Strength Progression & Core Stability',
    fee: 1200,
  });

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.memberId || !form.trainerId) return;
    schedulePtSession(form);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink-primary flex items-center gap-2.5">
          <Dumbbell className="w-6 h-6 text-rose-600" />
          <span>Personal Trainers &amp; 1-on-1 PT Booking</span>
        </h1>
        <p className="text-sm text-ink-secondary mt-0.5">
          Manage certified coaches, commission splits, PT session scheduling, and automatic credit deduction.
        </p>
      </div>

      {/* Trainer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {trainers.map((tr) => (
          <div key={tr.id} className="bg-surface-card rounded-2xl border border-line p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-extrabold text-ink-primary">{tr.name}</h2>
                <p className="text-xs font-semibold text-rose-600">{tr.specialty}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {tr.rating}
              </span>
            </div>
            <div className="text-xs text-ink-secondary space-y-1">
              <p className="inline-flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-indigo-500" />
                {tr.certification}
              </p>
              <p>{tr.availability}</p>
              <p className="font-semibold text-ink-primary">
                {tr.activeClients} Active Clients • {tr.commissionPct}% PT Commission
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Schedule PT + Session Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSchedule}
          className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-ink-primary flex items-center gap-2">
            <Plus className="w-4 h-4 text-rose-600" />
            <span>Book 1-on-1 PT Session</span>
          </h2>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Member</label>
            <select
              value={form.memberId}
              onChange={(e) => setForm((f) => ({ ...f, memberId: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.ptCreditsRemaining} credits left)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Coach</label>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">Date &amp; Time</label>
              <input
                type="text"
                value={form.scheduledAt}
                onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">Session Fee (₹)</label>
              <input
                type="number"
                value={form.fee}
                onChange={(e) => setForm((f) => ({ ...f, fee: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Focus Area</label>
            <input
              type="text"
              value={form.focusArea}
              onChange={(e) => setForm((f) => ({ ...f, focusArea: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
          >
            Confirm PT Booking
          </button>
        </form>

        <div className="lg:col-span-7 bg-surface-card rounded-2xl border border-line overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line">
            <h2 className="text-sm font-bold text-ink-primary">PT Session Schedule</h2>
          </div>
          <div className="divide-y divide-line">
            {ptBookings.map((b) => (
              <div
                key={b.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-ink-primary">
                    {b.memberName} <span className="font-normal text-ink-muted">with</span> {b.trainerName}
                  </p>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    {b.focusArea} • {b.scheduledAt} • ₹{b.fee}
                  </p>
                </div>
                {b.status === 'COMPLETED' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Completed
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => completePtSession(b.id)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Mark Completed (-1 Credit)
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
