'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarCheck, DollarSign, Layers, Users } from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { StaffPayrollStudio } from '@/components/pagarbook/StaffPayrollStudio';
import { useAuthStore } from '@/store/auth-store';

export default function PayrollPage() {
  const { activeTenant } = useAuthStore();
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;

  return (
    <div className="space-y-6">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700">
              {isResidential ? 'RESIDENTIAL COLLEGE ERP • PAGARBOOK PAYROLL' : 'SCHOOL MANAGEMENT • PAGARBOOK PAYROLL'}
            </span>
            <h1 className="text-xl font-bold text-ink-primary">
              {isResidential
                ? 'PagarBook College & Hostel Payroll Command'
                : 'PagarBook School Staff Payroll Suite'}
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Monthly / Daily / Hourly / Work-Basis compensation, Calendar / 30-day / Exclude-WO modes, late fines, OT, advance EMI loans &amp; digital WhatsApp payslips.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/attendance"
            className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line border border-line text-xs font-bold flex items-center gap-1.5"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-primary" />
            <span>Staff &amp; Student Attendance</span>
          </Link>
          <Link
            href="/hrms-lifecycle"
            className="px-3.5 py-2 rounded-xl bg-indigo-50 text-primary hover:bg-indigo-100 border border-indigo-200 text-xs font-bold flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>HR Lifecycle &amp; Analytics</span>
          </Link>
          <Link
            href="/employees"
            className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line border border-line text-xs font-bold flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-primary" />
            <span>Staff HR Directory</span>
          </Link>
        </div>
      </div>

      <StaffPayrollStudio />
    </div>
  );
}
