'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  UserCheck,
  Search,
  Plus,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function AdmissionsPage() {
  const { activeTenant } = useAuthStore();
  const [admissions, setAdmissions] = useState([
    {
      id: 'adm-1',
      candidate: 'Lucas Vance',
      program: 'Advanced Computer Science & AI',
      email: 'lucas.v@gmail.com',
      phone: '+1 (555) 781-9920',
      status: 'VERIFICATION',
      appliedDate: '2026-06-14',
      entranceScore: 94,
    },
    {
      id: 'adm-2',
      candidate: 'Clara Oswald',
      program: 'Biomedical & Clinical Sciences',
      email: 'clara.o@yahoo.com',
      phone: '+1 (555) 442-1088',
      status: 'OFFER_EXTENDED',
      appliedDate: '2026-06-12',
      entranceScore: 98,
    },
    {
      id: 'adm-3',
      candidate: 'Noah Bennett',
      program: 'Executive Business Administration',
      email: 'nbennett@outlook.com',
      phone: '+1 (555) 321-9944',
      status: 'UNDER_REVIEW',
      appliedDate: '2026-06-15',
      entranceScore: 82,
    },
    {
      id: 'adm-4',
      candidate: 'Isabella Rossi',
      program: 'Modern Literature & Creative Media',
      email: 'irossi@gmail.com',
      phone: '+1 (555) 556-7811',
      status: 'ADMITTED',
      appliedDate: '2026-06-08',
      entranceScore: 96,
    },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Admissions & Enquiries</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              Fall 2026 Cohort
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Application pipelines, candidate entrance scoring, and enrollment verification for {activeTenant?.name || 'Beacon Academy'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>New Application</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Candidate Name</th>
                <th className="py-3 px-4">Program Applied</th>
                <th className="py-3 px-4">Entrance Score</th>
                <th className="py-3 px-4">Application Status</th>
                <th className="py-3 px-4">Applied Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {admissions.map((adm) => (
                <tr key={adm.id} className="hover:bg-surface-subtle/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-ink-primary block">{adm.candidate}</span>
                    <span className="text-[11px] text-ink-muted">{adm.email}</span>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-ink-primary">{adm.program}</td>
                  <td className="py-3.5 px-4 font-bold text-primary">{adm.entranceScore}/100</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        adm.status === 'ADMITTED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : adm.status === 'OFFER_EXTENDED'
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {adm.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-ink-muted">{adm.appliedDate}</td>
                  <td className="py-3.5 px-4 text-right">
                    <button className="px-2.5 py-1 rounded-lg border border-line bg-surface-card hover:bg-surface-subtle text-ink-primary text-[11px] font-semibold">
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
