'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Check,
  X,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function AttendancePage() {
  const { activeTenant } = useAuthStore();
  const [selectedBatch, setSelectedBatch] = useState('Batch 2026-A (Morning)');
  const [attendance, setAttendance] = useState([
    { id: '1', roll: '2026-ENG-042', name: 'Aria Montgomery', status: 'PRESENT' },
    { id: '2', roll: '2026-ENG-099', name: 'Ethan Patel', status: 'PRESENT' },
    { id: '3', roll: '2026-ENG-104', name: 'Zoe Kravitz', status: 'LATE' },
    { id: '4', roll: '2026-ENG-112', name: 'Liam Sterling', status: 'ABSENT' },
    { id: '5', roll: '2026-ENG-128', name: 'Noah Davis', status: 'PRESENT' },
  ]);

  const markStatus = (id: string, st: 'PRESENT' | 'ABSENT' | 'LATE') => {
    setAttendance((prev) => prev.map((a) => (a.id === id ? { ...a, status: st } : a)));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Daily Attendance Registry</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
              94.2% Campus Attendance Today
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Real-time biometric & faculty attendance tracking for {activeTenant?.name || 'Beacon Academy'}.
          </p>
        </div>

        <button className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold shadow-xs hover:bg-primary-hover">
          Submit Attendance Record
        </button>
      </div>

      {/* Batch Selector Bar */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-ink-secondary">Select Cohort:</span>
          <select
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            className="px-3 py-1.5 bg-surface-subtle border border-line rounded-xl text-ink-primary font-semibold"
          >
            <option value="Batch 2026-A (Morning)">Batch 2026-A (Morning)</option>
            <option value="Batch 2026-B (Afternoon)">Batch 2026-B (Afternoon)</option>
            <option value="Batch 2026-PreMed">Batch 2026-PreMed</option>
          </select>
          <span className="text-ink-muted">Date: June 18, 2026</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-emerald-600 font-bold">Present: {attendance.filter((a) => a.status === 'PRESENT').length}</span>
          <span>•</span>
          <span className="text-rose-600 font-bold">Absent: {attendance.filter((a) => a.status === 'ABSENT').length}</span>
        </div>
      </div>

      {/* Roster Table */}
      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Roll Number</th>
              <th className="py-3 px-4">Student Name</th>
              <th className="py-3 px-4">Attendance Status</th>
              <th className="py-3 px-4 text-right">Quick Toggle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {attendance.map((row) => (
              <tr key={row.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4 font-mono font-medium text-ink-secondary">{row.roll}</td>
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{row.name}</td>
                <td className="py-3.5 px-4">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      row.status === 'PRESENT'
                        ? 'bg-emerald-50 text-emerald-700'
                        : row.status === 'ABSENT'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => markStatus(row.id, 'PRESENT')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                        row.status === 'PRESENT' ? 'bg-emerald-600 text-white border-emerald-600' : 'border-line text-ink-secondary'
                      }`}
                    >
                      P
                    </button>
                    <button
                      onClick={() => markStatus(row.id, 'LATE')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                        row.status === 'LATE' ? 'bg-amber-500 text-white border-amber-500' : 'border-line text-ink-secondary'
                      }`}
                    >
                      L
                    </button>
                    <button
                      onClick={() => markStatus(row.id, 'ABSENT')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                        row.status === 'ABSENT' ? 'bg-rose-600 text-white border-rose-600' : 'border-line text-ink-secondary'
                      }`}
                    >
                      A
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
