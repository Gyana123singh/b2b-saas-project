'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Stethoscope,
  Users,
  Plus,
  HeartPulse,
  Pill,
  Calendar,
  Search,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function PatientsPage() {
  const { activeTenant } = useAuthStore();
  const [patients] = useState([
    { id: 'pat-1', name: 'Eleanor Vance', mrn: 'MRN-99201', dob: '1988-04-12', bloodGroup: 'O+', lastVisit: '2026-06-12', primaryDoctor: 'Dr. Sarah Smith', condition: 'Hypertension Managed' },
    { id: 'pat-2', name: 'James Henderson', mrn: 'MRN-88412', dob: '1975-09-24', bloodGroup: 'A+', lastVisit: '2026-06-14', primaryDoctor: 'Dr. Harrison Wells', condition: 'Type 2 Diabetes Screening' },
    { id: 'pat-3', name: 'Maria Chen', mrn: 'MRN-77319', dob: '1995-11-03', bloodGroup: 'B-', lastVisit: '2026-06-16', primaryDoctor: 'Dr. Sarah Smith', condition: 'Routine Physical Exam' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Patient Health Registry (EHR)</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 flex items-center gap-1">
              <Lock className="w-3 h-3" /> HIPAA Compliant
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Clinical history, encrypted records, and consultation appointments for {activeTenant?.name || 'CareWell Polyclinic'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Register Patient</span>
        </button>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Patient Name & MRN</th>
              <th className="py-3 px-4">Date of Birth</th>
              <th className="py-3 px-4">Blood Group</th>
              <th className="py-3 px-4">Attending Physician</th>
              <th className="py-3 px-4">Clinical Diagnosis</th>
              <th className="py-3 px-4">Last Visit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {patients.map((p) => (
              <tr key={p.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4">
                  <span className="font-semibold text-ink-primary block">{p.name}</span>
                  <span className="text-[11px] font-mono text-ink-muted">{p.mrn}</span>
                </td>
                <td className="py-3.5 px-4 text-ink-secondary">{p.dob}</td>
                <td className="py-3.5 px-4 font-bold text-sky-700">{p.bloodGroup}</td>
                <td className="py-3.5 px-4 font-medium text-ink-primary">{p.primaryDoctor}</td>
                <td className="py-3.5 px-4 text-ink-secondary">{p.condition}</td>
                <td className="py-3.5 px-4 text-ink-muted">{p.lastVisit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
