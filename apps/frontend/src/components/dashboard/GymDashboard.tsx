'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  CalendarCheck,
  CreditCard,
  Dumbbell,
  QrCode,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react';
import { useGymStore } from '@/store/gym-store';

export function GymDashboard() {
  const { members, checkIns, classes, ptBookings, equipment, invoices } = useGymStore();

  const activeMembers = members.filter((m) => m.status === 'ACTIVE' || m.status === 'EXPIRING_SOON');
  const activeOnFloor = checkIns.filter((c) => c.result === 'GRANTED' && !c.checkedOutAt);
  const expiringOrDue = members.filter((m) => m.status === 'EXPIRING_SOON' || m.status === 'EXPIRED');
  const maintenanceDue = equipment.filter((eq) => eq.status !== 'OPERATIONAL');
  const collected = invoices.filter((i) => i.status === 'PAID').reduce((acc, i) => acc + i.amount, 0);
  const scheduledPt = ptBookings.filter((b) => b.status === 'SCHEDULED');

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-ink-secondary">
            <span>Active Members</span>
            <Users className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-ink-primary mt-1.5">
            {activeMembers.length} / {members.length}
          </div>
          <span className="mt-2 text-xs text-amber-600 font-semibold block">
            {expiringOrDue.length} renewals needing follow-up
          </span>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-ink-secondary">
            <span>Live Floor Occupancy</span>
            <QrCode className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1.5">
            {activeOnFloor.length} <span className="text-sm font-medium text-ink-muted">/ 120 cap</span>
          </div>
          <span className="mt-2 text-xs text-ink-secondary font-semibold block">
            24/7 QR Turnstile Synced
          </span>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-ink-secondary">
            <span>Classes &amp; PT Today</span>
            <CalendarCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-ink-primary mt-1.5">
            {classes.length} Classes • {scheduledPt.length} PT
          </div>
          <span className="mt-2 text-xs text-indigo-600 font-semibold block">
            Waitlist auto-promotion active
          </span>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-ink-secondary">
            <span>Collected Revenue</span>
            <CreditCard className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-600 mt-1.5">
            ₹{collected.toLocaleString()}
          </div>
          <span className="mt-2 text-xs text-amber-600 font-semibold block">
            {maintenanceDue.length} equipment service alert(s)
          </span>
        </div>
      </div>

      {/* Quick Action Command Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/gym-checkins"
          className="p-4 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 transition flex items-center gap-3"
        >
          <QrCode className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <p className="text-xs font-bold">24/7 QR Gate</p>
            <p className="text-[11px] text-slate-300">Verify &amp; unlock</p>
          </div>
        </Link>
        <Link
          href="/gym-members"
          className="p-4 rounded-2xl bg-surface-card border border-line hover:border-rose-300 transition flex items-center gap-3"
        >
          <Dumbbell className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-ink-primary">Members 360°</p>
            <p className="text-[11px] text-ink-secondary">Enroll, freeze &amp; renew</p>
          </div>
        </Link>
        <Link
          href="/gym-workouts"
          className="p-4 rounded-2xl bg-surface-card border border-line hover:border-rose-300 transition flex items-center gap-3"
        >
          <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-xs font-bold text-ink-primary">PRs &amp; Body Metrics</p>
            <p className="text-[11px] text-ink-secondary">WODs &amp; BMI tracking</p>
          </div>
        </Link>
        <Link
          href="/gym-equipment"
          className="p-4 rounded-2xl bg-surface-card border border-line hover:border-rose-300 transition flex items-center gap-3"
        >
          <Wrench className="w-5 h-5 text-indigo-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-ink-primary">Machines &amp; Lockers</p>
            <p className="text-[11px] text-ink-secondary">{maintenanceDue.length} due service</p>
          </div>
        </Link>
      </div>

      {/* Live Check-Ins & Class Occupancy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-surface-card rounded-2xl border border-line p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
              <Activity className="w-4 h-4 text-rose-600" />
              <span>Recent Turnstile &amp; Zone Activity</span>
            </h3>
            <Link href="/gym-checkins" className="text-xs font-semibold text-rose-600 hover:underline">
              Open Gate Console →
            </Link>
          </div>
          <div className="space-y-2">
            {checkIns.slice(0, 5).map((c) => (
              <div
                key={c.id}
                className="px-3.5 py-2.5 rounded-xl bg-surface-subtle border border-line flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-ink-primary">{c.memberName}</span>
                  <span className="text-ink-muted ml-2">
                    • {c.zone} • {c.timestamp}
                  </span>
                </div>
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    c.result === 'GRANTED'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {c.result}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-sm font-bold text-ink-primary">Today&apos;s Group Classes</h3>
            <Link href="/gym-classes" className="text-xs font-semibold text-rose-600 hover:underline">
              Manage Timetable →
            </Link>
          </div>
          <div className="space-y-2.5">
            {classes.map((cls) => (
              <div key={cls.id} className="p-3 rounded-xl bg-surface-subtle border border-line text-xs">
                <div className="flex items-center justify-between font-bold text-ink-primary">
                  <span>{cls.title}</span>
                  <span className="font-mono text-rose-600">
                    {cls.enrolledMemberIds.length}/{cls.capacity}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {cls.dayTime} • {cls.coachName}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
