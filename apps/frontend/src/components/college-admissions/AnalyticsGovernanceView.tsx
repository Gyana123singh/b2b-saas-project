'use client';

import React, { useMemo } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Download,
  Lock,
  RefreshCcw,
  ShieldCheck,
} from 'lucide-react';
import { formatINR } from '@/store/campus-store';
import {
  AdmissionPermission,
  AdmissionStaffRole,
  useCollegeAdmissionsStore,
} from '@/store/college-admissions-store';

export function AdmissionAnalyticsReportsView() {
  const { applications, payments, enquiries } = useCollegeAdmissionsStore();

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
          <div>Enquiries: <strong>{enquiries.length}</strong></div>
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

export function CommunicationAuditPermissionsView() {
  const {
    communications,
    templates,
    auditLogs,
    rolePermissions,
    retryCommunication,
    toggleRolePermission,
  } = useCollegeAdmissionsStore();

  const roles: AdmissionStaffRole[] = [
    'COLLEGE_OWNER',
    'COLLEGE_ADMIN',
    'ADMISSION_MANAGER',
    'ADMISSION_COUNSELLOR',
    'DOC_VERIFICATION_OFFICER',
    'EXAMINATION_OFFICER',
    'ACCOUNTANT',
    'HOSTEL_WARDEN',
  ];

  const keyPerms: AdmissionPermission[] = [
    'view_enquiries',
    'assign_counsellors',
    'verify_documents',
    'approve_eligibility',
    'manage_examinations',
    'approve_admission_offers',
    'manage_admission_payments',
    'confirm_admissions',
    'manage_admission_settings',
  ];

  return (
    <div className="space-y-6 text-xs">
      {/* Notification Channels & Delivery Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-teal-700" />
            <span>Notification Delivery Log ({communications.length} Deduplicated Events)</span>
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {communications.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-surface-subtle border border-line flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-primary">{c.subject} ({c.channel})</div>
                  <div className="text-ink-secondary">{c.message}</div>
                  <div className="text-[10px] text-ink-muted">To: {c.recipient} • {c.timestamp}</div>
                </div>
                {c.status === 'FAILED' ? (
                  <button onClick={() => retryCommunication(c.id)} className="px-2 py-1 rounded bg-amber-500 text-white font-bold inline-flex items-center gap-1">
                    <RefreshCcw className="w-3 h-3" /> Retry
                  </button>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">{c.status}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Immutable Audit Trail */}
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-teal-700" />
              <span>Immutable Application Audit Logs ({auditLogs.length})</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold inline-flex items-center gap-1">
              <Lock className="w-3 h-3" /> Append-Only
            </span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3 rounded-xl bg-surface-subtle border border-line space-y-0.5">
                <div className="flex items-center justify-between font-bold text-ink-primary">
                  <span>{log.applicationNo} — {log.action}</span>
                  <span className="text-[10px] text-ink-muted font-mono">{log.timestamp}</span>
                </div>
                <div className="text-ink-secondary">
                  By {log.user} ({log.userRole}){log.newValue ? ` • New: ${log.newValue}` : ''}
                </div>
                {log.remarks && <div className="text-[11px] text-ink-muted">{log.remarks}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Templates */}
      <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
        <h3 className="text-sm font-bold text-ink-primary">Configured Multi-Channel Templates</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {templates.map((t) => (
            <div key={t.id} className="p-3.5 rounded-2xl bg-surface-subtle border border-line space-y-1">
              <div className="flex justify-between font-bold">
                <span>{t.title}</span>
                <span className="text-teal-700">{t.channel}</span>
              </div>
              <div className="text-[11px] text-ink-muted">{t.language} • {t.event}</div>
              <div className="text-ink-secondary font-mono text-[11px]">{t.body}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Granular RBAC Permissions Matrix */}
      <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
        <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-teal-700" />
          <span>Granular Admission RBAC Permission Matrix</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10px] uppercase text-ink-muted">
                <th className="py-2 pr-3">Staff Role</th>
                {keyPerms.map((p) => (
                  <th key={p} className="py-2 px-2 text-center">{p.replace(/_/g, ' ')}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {roles.map((r) => (
                <tr key={r}>
                  <td className="py-2 pr-3 font-bold text-ink-primary whitespace-nowrap">{r}</td>
                  {keyPerms.map((p) => {
                    const checked = (rolePermissions[r] ?? []).includes(p);
                    return (
                      <td key={p} className="py-2 px-2 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRolePermission(r, p)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
