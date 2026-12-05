'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Users, GraduationCap, DollarSign, ArrowUpRight } from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { StaffAttendanceStudio } from '@/components/pagarbook/StaffAttendanceStudio';
import { StudentAttendanceStudio } from '@/components/pagarbook/StudentAttendanceStudio';
import { useAuthStore } from '@/store/auth-store';

export default function AttendancePage() {
  const { activeTenant, previewRoleId } = useAuthStore();
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;

  const isTeacherRole =
    previewRoleId === 'EDU_TEACHER' ||
    previewRoleId === 'EDU_CLASS_TEACHER' ||
    previewRoleId === 'RC_TEACHER' ||
    previewRoleId === 'RC_CLASS_TEACHER';

  const [mode, setMode] = useState<'staff' | 'student'>(isTeacherRole ? 'student' : 'staff');

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary shrink-0">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
              {isResidential ? 'RESIDENTIAL COLLEGE ERP • PAGARBOOK ATTENDANCE' : 'SCHOOL MANAGEMENT • PAGARBOOK ATTENDANCE'}
            </span>
            <h1 className="text-xl font-bold text-ink-primary">
              {isResidential
                ? 'PagarBook Staff & Student Attendance Command'
                : 'PagarBook Staff & Student Attendance Suite'}
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              {isResidential
                ? 'PagarBook Lens selfie kiosk, GPS geo-fencing, shifts, overtime & fines for College/Hostel Staff + Student daily/period registers synced with Hostel Gate Passes.'
                : 'PagarBook Lens selfie kiosk, GPS geo-fencing, biometric logs, shifts & muster roll for School Staff + Period-wise Student Attendance & Parent leave approvals.'}
            </p>
          </div>
        </div>

        <Link
          href="/payroll"
          className="px-4 py-2.5 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition shrink-0 self-start lg:self-center"
        >
          <DollarSign className="w-4 h-4" />
          <span>Open PagarBook Payroll Engine</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* MODE SWITCHER */}
      <div className="flex flex-wrap items-center gap-2 bg-surface-card border border-line rounded-2xl p-2 shadow-card">
        <button
          onClick={() => setMode('staff')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
            mode === 'staff'
              ? 'bg-primary text-white shadow-xs'
              : 'bg-surface-subtle text-ink-secondary hover:text-ink-primary'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Staff Attendance (PagarBook Pro)</span>
        </button>

        <button
          onClick={() => setMode('student')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
            mode === 'student'
              ? 'bg-primary text-white shadow-xs'
              : 'bg-surface-subtle text-ink-secondary hover:text-ink-primary'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Student Attendance (Class &amp; Portals Sync)</span>
        </button>
      </div>

      {mode === 'staff' ? <StaffAttendanceStudio /> : <StudentAttendanceStudio />}
    </div>
  );
}
