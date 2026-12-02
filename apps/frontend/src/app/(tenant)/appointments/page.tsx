'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  User,
  Plus,
  Stethoscope,
  CheckCircle2,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export default function AppointmentsPage() {
  const { activeTenant } = useAuthStore();
  const [appointments] = useState([
    { id: 'apt-1', patient: 'Eleanor Vance', time: '10:00 AM', doctor: 'Dr. Sarah Smith', department: 'Internal Medicine', room: 'Suite 204', status: 'CONFIRMED' },
    { id: 'apt-2', patient: 'James Henderson', time: '11:30 AM', doctor: 'Dr. Harrison Wells', department: 'Endocrinology', room: 'Suite 108', status: 'IN_CONSULTATION' },
    { id: 'apt-3', patient: 'Maria Chen', time: '02:00 PM', doctor: 'Dr. Sarah Smith', department: 'General Practice', room: 'Suite 204', status: 'SCHEDULED' },
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-primary">Clinical Appointments</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700">
              24 Today
            </span>
          </div>
          <p className="text-sm text-ink-secondary mt-1">
            Doctor consultation schedules and patient queue management for {activeTenant?.name || 'CareWell Polyclinic'}.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition">
          <Plus className="w-3.5 h-3.5" />
          <span>Book Appointment</span>
        </button>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-surface-subtle border-b border-line text-ink-secondary uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Time</th>
              <th className="py-3 px-4">Patient</th>
              <th className="py-3 px-4">Physician</th>
              <th className="py-3 px-4">Clinic Suite</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {appointments.map((apt) => (
              <tr key={apt.id} className="hover:bg-surface-subtle/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-sky-700">{apt.time}</td>
                <td className="py-3.5 px-4 font-semibold text-ink-primary">{apt.patient}</td>
                <td className="py-3.5 px-4 font-medium text-ink-primary">{apt.doctor} ({apt.department})</td>
                <td className="py-3.5 px-4 text-ink-muted">{apt.room}</td>
                <td className="py-3.5 px-4">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700">
                    {apt.status}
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
