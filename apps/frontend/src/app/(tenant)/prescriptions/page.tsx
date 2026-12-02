'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Pill,
  Plus,
  Clock,
  CheckCircle2,
  User,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function PrescriptionsPage() {
  const { activeTenant } = useAuthStore();
  const [prescriptions] = useState([
    { id: 'RX-9921', patient: 'Eleanor Vance', medication: 'Lisinopril 10mg Tablets', dosage: 'Once daily with meals', doctor: 'Dr. Sarah Smith', refills: 3, date: '2026-06-12' },
    { id: 'RX-8841', patient: 'James Henderson', medication: 'Metformin 500mg Extended Release', dosage: 'Twice daily morning & evening', doctor: 'Dr. Harrison Wells', refills: 2, date: '2026-06-14' },
    { id: 'RX-7731', patient: 'Maria Chen', medication: 'Amoxicillin 250mg Capsules', dosage: 'Every 8 hours for 7 days', doctor: 'Dr. Sarah Smith', refills: 0, date: '2026-06-16' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Prescriptions & Pharmacy Orders (RX)</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700">
              Verified Digital RX
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Doctor prescriptions, refill authorizations, and pharmacy dispensing for {activeTenant?.name || 'CareWell Polyclinic'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Write Digital RX</span>
        </button>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">RX ID</th>
              <th className="py-3 px-4">Patient</th>
              <th className="py-3 px-4">Medication & Dosage</th>
              <th className="py-3 px-4">Prescribing Doctor</th>
              <th className="py-3 px-4">Refills Left</th>
              <th className="py-3 px-4">Date Issued</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {prescriptions.map((rx) => (
              <tr key={rx.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4 font-mono font-medium text-sky-700">{rx.id}</td>
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{rx.patient}</td>
                <td className="py-3.5 px-4">
                  <span className="font-semibold text-ink-primary block">{rx.medication}</span>
                  <span className="text-[11px] text-ink-muted">{rx.dosage}</span>
                </td>
                <td className="py-3.5 px-4 font-medium text-ink-primary">{rx.doctor}</td>
                <td className="py-3.5 px-4 font-bold text-ink-primary">{rx.refills} refills</td>
                <td className="py-3.5 px-4 text-ink-muted">{rx.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
