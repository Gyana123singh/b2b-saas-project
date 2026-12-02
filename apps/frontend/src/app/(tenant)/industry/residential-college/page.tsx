'use client';

import React from 'react';
import Link from 'next/link';
import { BedDouble, Building2, CalendarCheck, FileCheck, QrCode, ShieldAlert, UtensilsCrossed } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { IndustryType } from '@businessos/shared';

export default function ResidentialCollegeIndustryPage() {
  const { switchIndustry } = useAuthStore();

  const modules = [
    { title: 'Warden Command Center', href: '/warden-portal', icon: Building2, desc: 'Hostel occupancy, pending outing approvals & alerts.' },
    { title: 'Hostel Buildings & Beds', href: '/hostel', icon: BedDouble, desc: 'Manage Vivekananda, Tagore, Kalam & Sarojini blocks.' },
    { title: 'Hostel Roll Call', href: '/hostel-attendance', icon: CalendarCheck, desc: 'Morning, Evening & Night Curfew attendance tracking.' },
    { title: 'Outing & QR Gate Passes', href: '/leave-approvals', icon: FileCheck, desc: 'Student → Parent → Warden approval & QR generation.' },
    { title: 'Gate Security Console', href: '/gate-security', icon: QrCode, desc: 'Watchman QR scanner, exit/return & Aadhaar visitor log.' },
    { title: 'Mess & Dining Menu', href: '/mess-management', icon: UtensilsCrossed, desc: 'Weekly Indian menu & expected plate counts.' },
    { title: 'Complaints & SOS Desk', href: '/hostel-complaints', icon: ShieldAlert, desc: 'Maintenance tickets & emergency campus alerts.' },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="bg-gradient-to-r from-teal-900 to-slate-900 text-white rounded-3xl p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/30">
            Campus OS • Residential College Vertical
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">Residential College ERP & Campus Management</h1>
          <p className="text-xs sm:text-sm text-teal-100/90 mt-1 max-w-2xl">
            Dedicated enterprise suite for residential colleges with hostel blocks, warden curfew roll call, parent-to-warden QR gate pass approvals, mess menus, INR fees, and main gate watchman security.
          </p>
        </div>
        <Link
          href="/dashboard"
          onClick={() => switchIndustry(IndustryType.RESIDENTIAL_COLLEGE)}
          className="px-5 py-3 rounded-xl bg-white text-teal-900 text-xs font-bold shrink-0 hover:bg-teal-50 transition"
        >
          Switch Workspace to Residential College →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              onClick={() => switchIndustry(IndustryType.RESIDENTIAL_COLLEGE)}
              className="bg-surface-card border border-line hover:border-teal-500/50 rounded-2xl p-5 shadow-card space-y-2 transition"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-ink-primary">{m.title}</h2>
              </div>
              <p className="text-xs text-ink-secondary">{m.desc}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
