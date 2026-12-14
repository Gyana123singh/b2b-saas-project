'use client';

import React from 'react';
import Link from 'next/link';
import {
  Building2,
  CalendarCheck,
  Car,
  Megaphone,
  QrCode,
  Receipt,
  Shield,
  Wrench,
} from 'lucide-react';
import { useApartmentStore } from '@/store/apartment-store';

export function ApartmentDashboard() {
  const {
    units,
    visitorPasses,
    dailyHelp,
    maintenanceBills,
    tickets,
    notices,
    parkingSlots,
  } = useApartmentStore();

  const insideVisitors = visitorPasses.filter((v) => v.status === 'INSIDE');
  const waitingVisitors = visitorPasses.filter((v) => v.status === 'WAITING_APPROVAL');
  const openTickets = tickets.filter((t) => t.status !== 'RESOLVED');
  const collected = maintenanceBills
    .filter((b) => b.status === 'PAID')
    .reduce((acc, b) => acc + b.totalAmount, 0);
  const pendingDue = maintenanceBills
    .filter((b) => b.status !== 'PAID')
    .reduce((acc, b) => acc + b.totalAmount, 0);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-ink-secondary">
            <span>Occupied Flats</span>
            <Building2 className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-ink-primary mt-1.5">
            {units.filter((u) => u.occupancy !== 'VACANT').length} / {units.length} Flats
          </div>
          <span className="mt-2 text-xs text-sky-600 font-semibold block">
            4 Towers • Intercom Synced
          </span>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-ink-secondary">
            <span>Gate &amp; Visitors Live</span>
            <QrCode className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1.5">
            {insideVisitors.length} Inside • {waitingVisitors.length} Waiting
          </div>
          <span className="mt-2 text-xs text-ink-secondary font-semibold block">
            {dailyHelp.filter((d) => d.isInside).length} domestic staff currently inside
          </span>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-ink-secondary">
            <span>RWA Maintenance</span>
            <Receipt className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-ink-primary mt-1.5">
            ₹{collected.toLocaleString()} Collected
          </div>
          <span className="mt-2 text-xs text-rose-600 font-semibold block">
            ₹{pendingDue.toLocaleString()} pending dues
          </span>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-ink-secondary">
            <span>Helpdesk &amp; Parking</span>
            <Wrench className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1.5">
            {openTickets.length} Open Tickets
          </div>
          <span className="mt-2 text-xs text-ink-secondary font-semibold block">
            {parkingSlots.filter((s) => s.occupied).length}/{parkingSlots.length} parking bays occupied
          </span>
        </div>
      </div>

      {/* Quick Action Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/apt-gate"
          className="p-4 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 transition flex items-center gap-3"
        >
          <QrCode className="w-5 h-5 text-sky-400 shrink-0" />
          <div>
            <p className="text-xs font-bold">Visitor OTP Gate</p>
            <p className="text-[11px] text-slate-300">{waitingVisitors.length} awaiting approval</p>
          </div>
        </Link>
        <Link
          href="/apt-maintenance"
          className="p-4 rounded-2xl bg-surface-card border border-line hover:border-sky-300 transition flex items-center gap-3"
        >
          <Receipt className="w-5 h-5 text-sky-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-ink-primary">RWA Billing</p>
            <p className="text-[11px] text-ink-secondary">Generate &amp; collect</p>
          </div>
        </Link>
        <Link
          href="/apt-amenities"
          className="p-4 rounded-2xl bg-surface-card border border-line hover:border-sky-300 transition flex items-center gap-3"
        >
          <CalendarCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-ink-primary">Clubhouse Slots</p>
            <p className="text-[11px] text-ink-secondary">Banquet &amp; courts</p>
          </div>
        </Link>
        <Link
          href="/apt-parking"
          className="p-4 rounded-2xl bg-surface-card border border-line hover:border-sky-300 transition flex items-center gap-3"
        >
          <Car className="w-5 h-5 text-indigo-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-ink-primary">Parking &amp; EV</p>
            <p className="text-[11px] text-ink-secondary">Plate lookup &amp; bays</p>
          </div>
        </Link>
      </div>

      {/* Live Gate + Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-surface-card rounded-2xl border border-line p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
              <Shield className="w-4 h-4 text-sky-600" />
              <span>Gate &amp; Visitor Activity</span>
            </h3>
            <Link href="/apt-gate" className="text-xs font-semibold text-sky-600 hover:underline">
              Open Gate Desk →
            </Link>
          </div>
          <div className="space-y-2">
            {visitorPasses.slice(0, 4).map((v) => (
              <div
                key={v.id}
                className="px-3.5 py-2.5 rounded-xl bg-surface-subtle border border-line flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-ink-primary">{v.visitorName}</span>
                  <span className="text-ink-muted ml-2">
                    • {v.flatLabel} • OTP {v.otpCode}
                  </span>
                </div>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                  {v.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface-card rounded-2xl border border-line p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-sky-600" />
              <span>Latest Society Circulars</span>
            </h3>
            <Link href="/apt-community" className="text-xs font-semibold text-sky-600 hover:underline">
              Polls &amp; Board →
            </Link>
          </div>
          <div className="space-y-2.5">
            {notices.slice(0, 3).map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-surface-subtle border border-line text-xs">
                <p className="font-bold text-ink-primary">{n.title}</p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {n.category} • {n.publishedAt}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
