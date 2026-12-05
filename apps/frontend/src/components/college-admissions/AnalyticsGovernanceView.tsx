'use client';

import React, { useMemo } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { formatINR } from '@/store/campus-store';
import { useCollegeAdmissionsStore } from '@/store/college-admissions-store';

export function AdmissionAnalyticsReportsView() {
  const { applications, payments } = useCollegeAdmissionsStore();

  const stats = useMemo(() => {
    const byStream = {
      SCIENCE: applications.filter((a) => a.firstChoiceStream === 'SCIENCE').length,
      COMMERCE: applications.filter((a) => a.firstChoiceStream === 'COMMERCE').length,
      ARTS: applications.filter((a) => a.firstChoiceStream === 'ARTS').length,
    };
    const byGender = {
      MALE: applications.filter((a) => a.gender === 'MALE').length,
      FEMALE: applications.filter((a) => a.gender === 'FEMALE').length,
      OTHER: applications.filter((a) => a.gender === 'OTHER').length,
    };
    const byCategory = {
      GEN: applications.filter((a) => a.category === 'GEN').length,
      OBC: applications.filter((a) => a.category === 'OBC').length,
      SC_ST_EWS: applications.filter((a) => a.category !== 'GEN' && a.category !== 'OBC').length,
    };
    const hostellers = applications.filter((a) => a.hostelRequired).length;
    const dayScholars = applications.length - hostellers;
    const totalCollected = payments.filter((p) => p.status === 'SUCCESSFUL').reduce((a, p) => a + p.paidINR, 0);
    return { byStream, byGender, byCategory, hostellers, dayScholars, totalCollected };
  }, [applications, payments]);

  const handleExportCsv = () => {
    const header = 'ApplicationNo,Name,Stream,Gender,Category,Hostel,Status,AdmissionNo\n';
    const rows = applications
      .map((a) => `${a.applicationNo},"${a.fullName}",${a.firstChoiceStream},${a.gender},${a.category},${a.hostelRequired ? 'Residential' : 'DayScholar'},${a.status},${a.admissionNo ?? ''}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'college_admissions_report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex items-center justify-between bg-surface-card border border-line rounded-3xl p-5 shadow-card">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-teal-700" />
          <div>
            <h2 className="text-base font-bold text-ink-primary">Admission Analytics & Exports</h2>
            <p className="text-ink-muted">Stream, Gender, Category, Hostel vs Day-Scholar & Fee Collection Breakdown</p>
          </div>
        </div>
        <button onClick={handleExportCsv} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1.5">
          <Download className="w-4 h-4" /> Export Admission CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-1">
          <div className="text-ink-muted font-bold">Stream-Wise</div>
          <div>Science: <strong>{stats.byStream.SCIENCE}</strong></div>
          <div>Commerce: <strong>{stats.byStream.COMMERCE}</strong></div>
          <div>Arts: <strong>{stats.byStream.ARTS}</strong></div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-1">
          <div className="text-ink-muted font-bold">Gender-Wise</div>
          <div>Male: <strong>{stats.byGender.MALE}</strong></div>
          <div>Female: <strong>{stats.byGender.FEMALE}</strong></div>
          <div>Other: <strong>{stats.byGender.OTHER}</strong></div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-1">
          <div className="text-ink-muted font-bold">Category-Wise</div>
          <div>General: <strong>{stats.byCategory.GEN}</strong></div>
          <div>OBC: <strong>{stats.byCategory.OBC}</strong></div>
          <div>SC/ST/EWS: <strong>{stats.byCategory.SC_ST_EWS}</strong></div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-1">
          <div className="text-ink-muted font-bold">Hostel vs Day-Scholar</div>
          <div>Hostellers: <strong className="text-teal-700">{stats.hostellers}</strong></div>
          <div>Day-Scholars: <strong>{stats.dayScholars}</strong></div>
          <div>Total Apps: <strong>{applications.length}</strong></div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-1">
          <div className="text-ink-muted font-bold">Fee Collection</div>
          <div className="text-lg font-extrabold text-emerald-700">{formatINR(stats.totalCollected)}</div>
          <div className="text-[11px] text-ink-muted">{payments.length} payment records</div>
        </div>
      </div>
    </div>
  );
}
