'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BedDouble,
  CalendarCheck,
  Plus,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function RoomsManagementPage() {
  const { activeTenant } = useAuthStore();
  const [rooms] = useState([
    { id: 'RM-201', type: 'Deluxe King Suite', rate: '$280/nt', status: 'OCCUPIED', guest: 'Arthur Vance', nights: '3 nights', checkout: 'June 20' },
    { id: 'RM-202', type: 'Executive Double Queen', rate: '$340/nt', status: 'AVAILABLE', guest: 'Cleaned', nights: '-', checkout: '-' },
    { id: 'RM-301', type: 'Penthouse Panorama', rate: '$750/nt', status: 'RESERVED', guest: 'Elena Rostova', nights: '4 nights', checkout: 'June 24' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Hotel Rooms & Suites</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
              88% Occupancy
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Room availability, housekeeping status, and guest folios for {activeTenant?.name || 'Grand View Hotel'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>New Booking</span>
        </button>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Room #</th>
              <th className="py-3 px-4">Room Type</th>
              <th className="py-3 px-4">Nightly Rate</th>
              <th className="py-3 px-4">Current Guest</th>
              <th className="py-3 px-4">Stay Length</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rooms.map((rm) => (
              <tr key={rm.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-ink-primary">{rm.id}</td>
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{rm.type}</td>
                <td className="py-3.5 px-4 font-bold text-amber-700">{rm.rate}</td>
                <td className="py-3.5 px-4">{rm.guest}</td>
                <td className="py-3.5 px-4 text-ink-muted">{rm.nights}</td>
                <td className="py-3.5 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      rm.status === 'OCCUPIED'
                        ? 'bg-amber-50 text-amber-700'
                        : rm.status === 'AVAILABLE'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {rm.status}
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
