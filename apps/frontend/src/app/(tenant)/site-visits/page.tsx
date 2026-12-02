'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Compass,
  Calendar,
  Clock,
  User,
  Plus,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function SiteVisitsPage() {
  const { activeTenant } = useAuthStore();
  const [visits] = useState([
    {
      id: 'sv-1',
      property: 'Logistics Hub 4 Industrial Depot',
      client: 'Marcus Vance (Vance Corp)',
      broker: 'Alex Chen',
      date: 'Today, 10:00 AM',
      status: 'CONFIRMED',
      notes: 'Verify dock heights and power substation feeds.',
    },
    {
      id: 'sv-2',
      property: 'Eco-Park Suites 12A',
      client: 'Eleanor Shellstrop',
      broker: 'Elena Rostova',
      date: 'Tomorrow, 02:00 PM',
      status: 'SCHEDULED',
      notes: 'Tour green building LEED Gold architectural installations.',
    },
    {
      id: 'sv-3',
      property: 'Metropolitan Medical Wing B',
      client: 'Dr. Sarah Smith',
      broker: 'Elena Rostova',
      date: 'June 22, 11:30 AM',
      status: 'COMPLETED',
      notes: 'Medical gas pipeline inspected and certified.',
    },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Site Visits & Field Inspections</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
              8 Scheduled This Week
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Buyer walkthrough appointments, logistics verification, and agent escort logs for {activeTenant?.name || 'Apex Real Estate'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Book Site Visit</span>
        </button>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Property</th>
              <th className="py-3 px-4">Client Buyer</th>
              <th className="py-3 px-4">Assigned Broker</th>
              <th className="py-3 px-4">Date & Time</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visits.map((v) => (
              <tr key={v.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{v.property}</td>
                <td className="py-3.5 px-4 text-ink-primary">{v.client}</td>
                <td className="py-3.5 px-4 font-medium text-emerald-700">{v.broker}</td>
                <td className="py-3.5 px-4 text-ink-muted">{v.date}</td>
                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                    {v.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
