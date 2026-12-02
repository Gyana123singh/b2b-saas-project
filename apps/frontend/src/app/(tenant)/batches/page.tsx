'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Layers,
  Plus,
  Clock,
  Users,
  Calendar,
  Award,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function BatchesPage() {
  const { activeTenant } = useAuthStore();
  const [batches] = useState([
    {
      id: 'b-1',
      name: 'Batch 2026-A (Morning)',
      course: 'Advanced Computer Science & AI',
      timings: '08:30 AM - 12:30 PM (Mon-Fri)',
      capacity: 60,
      enrolled: 58,
      mentor: 'Prof. Margaret Sterling',
      room: 'Lecture Hall 101',
      status: 'ONGOING',
    },
    {
      id: 'b-2',
      name: 'Batch 2026-B (Afternoon)',
      course: 'Executive Business Administration',
      timings: '01:30 PM - 05:30 PM (Mon-Fri)',
      capacity: 50,
      enrolled: 47,
      mentor: 'Elena Rostova, MBA',
      room: 'Management Wing 3B',
      status: 'ONGOING',
    },
    {
      id: 'b-3',
      name: 'Batch 2026-PreMed',
      course: 'Biomedical & Clinical Sciences',
      timings: '09:00 AM - 01:00 PM (Mon-Sat)',
      capacity: 45,
      enrolled: 44,
      mentor: 'Dr. Harrison Wells',
      room: 'Medical Lab Center 2',
      status: 'ONGOING',
    },
    {
      id: 'b-4',
      name: 'Batch 2026-Humanities',
      course: 'Modern Literature & Creative Media',
      timings: '10:00 AM - 02:00 PM (Mon-Thu)',
      capacity: 40,
      enrolled: 35,
      mentor: 'Julian Henderson',
      room: 'Arts Pavilion 1',
      status: 'ONGOING',
    },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Batches & Class Sessions</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-soft text-primary-dark">
              {batches.length} Active Cohorts
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Section schedules, mentor allocations, and classroom capacities for {activeTenant?.name || 'Beacon Academy'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Create Batch</span>
        </button>
      </div>

      {/* Batches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {batches.map((b) => (
          <div
            key={b.id}
            className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between space-y-4 hover:border-primary/50 transition"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-bold text-ink-primary">{b.name}</h3>
                  <p className="text-xs text-primary font-medium">{b.course}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                  {b.status}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-ink-secondary">
                  <Clock className="w-3.5 h-3.5 text-ink-muted" />
                  <span>{b.timings}</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-line">
                  <span className="text-ink-muted">Enrolled Students:</span>
                  <span className="font-bold text-ink-primary">
                    {b.enrolled} / {b.capacity} ({(b.enrolled / b.capacity * 100).toFixed(0)}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${(b.enrolled / b.capacity) * 100}%` }}
                    className="h-full rounded-full bg-primary"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between text-xs text-ink-secondary">
              <span>Mentor: <strong className="text-ink-primary">{b.mentor}</strong> • {b.room}</span>
              <Link href="/timetable" className="text-primary font-semibold hover:underline">
                Timetable →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
