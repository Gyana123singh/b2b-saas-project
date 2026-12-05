'use client';

import React from 'react';
import Link from 'next/link';
import { Layers, CalendarCheck, DollarSign } from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { HrLifecycleAnalyticsStudio } from '@/components/pagarbook/HrLifecycleAnalyticsStudio';
import { useAuthStore } from '@/store/auth-store';

export default function HrmsLifecyclePage() {
  const { activeTenant } = useAuthStore();
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;

  return (
    <div className="space-y-6">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
              {isResidential ? 'RESIDENTIAL COLLEGE ERP • ENTERPRISE HRMS' : 'SCHOOL MANAGEMENT • ENTERPRISE HRMS'}
            </span>
            <h1 className="text-xl font-bold text-ink-primary">
              HR Lifecycle, Statutory Compliance &amp; Analytics
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Onboarding checklists, effective-dated salary revisions, Exit F&amp;F settlements, Indian EPF/ESI/PT/Gratuity rules, leave accrual &amp; school/hostel duty tracking.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/attendance" className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line border border-line text-xs font-bold flex items-center gap-1.5">
            <CalendarCheck className="w-3.5 h-3.5 text-primary" />
            <span>Attendance</span>
          </Link>
          <Link href="/payroll" className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line border border-line text-xs font-bold flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-emerald-700" />
            <span>Payroll Engine</span>
          </Link>
        </div>
      </div>

      <HrLifecycleAnalyticsStudio />
    </div>
  );
}
