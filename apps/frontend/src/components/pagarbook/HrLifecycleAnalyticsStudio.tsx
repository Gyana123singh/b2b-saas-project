'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Download,
  FileCheck,
  Layers,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  UserMinus,
} from 'lucide-react';
import { calculateStatutoryCompliance, IndustryType } from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { useStaffDirectoryStore } from '@/store/staff-directory-store';
import { usePagarBookStore } from '@/store/pagarbook-store';

type LifecycleTab = 'analytics' | 'emp360' | 'onboarding' | 'revisions_exit' | 'statutory_leave' | 'specialized';

export function HrLifecycleAnalyticsStudio() {
  const { activeTenant, user } = useAuthStore();
  const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'HR Admin';
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;
  const tenantIdFilter = isResidential ? 'tenant-rc' : 'tenant-edu';
  const fmt = (n: number) =>
    isResidential ? `₹${Math.round(n).toLocaleString('en-IN')}` : `$${Math.round(n).toLocaleString('en-US')}`;

  const allProfiles = useStaffDirectoryStore((s) => s.profiles);
  const tenantProfiles = useMemo(() => {
    const matched = allProfiles.filter((p) => p.tenantId === tenantIdFilter);
    return matched.length > 0 ? matched : allProfiles;
  }, [allProfiles, tenantIdFilter]);

  const activeProfiles = useMemo(
    () => tenantProfiles.filter((p) => p.accountStatus !== 'EXITED'),
    [tenantProfiles]
  );

  const {
    staffAttendance,
    staffAdvances,
    staffLeaveBalances,
    leaveLedger,
    payrollRuns,
    statutoryConfig,
    leavePolicies,
    onboardingRecords,
    salaryRevisions,
    exitSettlements,
    teacherSubstitutions,
    wardenHandovers,
    updateStatutoryConfig,
    updateLeavePolicy,
    runMonthlyLeaveAccrual,
    runYearEndCarryForward,
    toggleOnboardingTask,
    issueAppointmentLetter,
    requestSalaryRevision,
    reviewSalaryRevision,
    initiateExitSettlement,
    finalizeExitSettlement,
    assignSubstituteTeacher,
    approveSubstitution,
    recordWardenHandover,
    acknowledgeWardenHandover,
  } = usePagarBookStore();

  const [tab, setTab] = useState<LifecycleTab>('analytics');
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [toast, setToast] = useState<string | null>(null);
  const [emp360Id, setEmp360Id] = useState(tenantProfiles[0]?.id || '');

  // Revision form
  const [revStaffId, setRevStaffId] = useState(activeProfiles[0]?.id || '');
  const [revBasic, setRevBasic] = useState(55000);
  const [revHra, setRevHra] = useState(16500);
  const [revDa, setRevDa] = useState(6000);
  const [revReason, setRevReason] = useState('Annual appraisal & responsibility upgrade');

  // Exit F&F form
  const [exitStaffId, setExitStaffId] = useState(activeProfiles[0]?.id || '');
  const [exitYears, setExitYears] = useState(5);
  const [exitRemDays, setExitRemDays] = useState(15);
  const [exitReason, setExitReason] = useState('Resignation accepted with standard notice period');

  // School Substitution form
  const [subAbsentId, setSubAbsentId] = useState(activeProfiles[0]?.id || '');
  const [subCoverId, setSubCoverId] = useState(activeProfiles[1]?.id || activeProfiles[0]?.id || '');
  const [subSubject, setSubSubject] = useState('Mathematics');
  const [subPeriod, setSubPeriod] = useState('Period 4');
  const [subAllowance, setSubAllowance] = useState(450);

  // Warden Handover form
  const [hovBuilding, setHovBuilding] = useState('Vivekananda Boys Hostel');
  const [hovNotes, setHovNotes] = useState('All wing curfew gates locked; night roll call verified.');

  // Analytics summary
  const analytics = useMemo(() => {
    const monthAtt = staffAttendance.filter((r) => r.date.startsWith(selectedMonth));
    const lateCount = monthAtt.filter((r) => r.status === 'L' || r.lateMinutes > 0).length;
    const absentCount = monthAtt.filter((r) => r.status === 'A' || r.status === 'UL').length;
    const otHours = Math.round((monthAtt.reduce((s, r) => s + (r.overtimeMinutes || 0), 0) / 60) * 10) / 10;

    const deptCostMap = new Map<string, { count: number; monthlyCost: number }>();
    for (const p of activeProfiles) {
      const gross =
        p.basicPay +
        p.hra +
        p.da +
        p.teachingAllowance +
        p.hostelDutyAllowance +
        p.nightDutyAllowance +
        p.transportAllowance +
        p.otherEarnings;
      const curr = deptCostMap.get(p.department) || { count: 0, monthlyCost: 0 };
      deptCostMap.set(p.department, { count: curr.count + 1, monthlyCost: curr.monthlyCost + gross });
    }
    const totalMonthlyPayrollEst = Array.from(deptCostMap.values()).reduce((s, d) => s + d.monthlyCost, 0);
    const totalOutstandingAdvances = staffAdvances
      .filter((a) => a.status === 'ACTIVE')
      .reduce((s, a) => s + a.outstandingAmount, 0);

    return {
      lateCount,
      absentCount,
      otHours,
      deptBreakdown: Array.from(deptCostMap.entries()),
      totalMonthlyPayrollEst,
      totalOutstandingAdvances,
    };
  }, [staffAttendance, selectedMonth, activeProfiles, staffAdvances]);

  const exportWageRegisterCsv = () => {
    const header = [
      'EmployeeCode',
      'FullName',
      'Department',
      'BasicPay',
      'GrossEst',
      'EPF_Emp',
      'EPF_Employer',
      'ESI_Emp',
      'PT',
      'LWF_Emp',
    ];
    const rows = activeProfiles.map((p) => {
      const gross =
        p.basicPay + p.hra + p.da + p.teachingAllowance + p.hostelDutyAllowance + p.nightDutyAllowance + p.transportAllowance;
      const stat = calculateStatutoryCompliance({
        earnedBasic: p.basicPay,
        grossEarnings: gross,
        config: statutoryConfig,
      });
      return [
        p.employeeCode,
        `"${p.fullName}"`,
        `"${p.department}"`,
        p.basicPay,
        gross,
        stat.epfEmployee,
        stat.epfEmployer,
        stat.esiEmployee,
        stat.professionalTax,
        stat.lwfEmployee,
      ].join(',');
    });
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statutory-wage-register-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportForm24QCsv = () => {
    const header = ['QuarterYear', 'EmployeeCode', 'StaffName', 'PAN', 'Month', 'GrossPaid', 'TDS_Deducted', 'EPF_Employee'];
    const rows: string[] = [];
    for (const run of payrollRuns) {
      for (const l of run.lines) {
        const prof = tenantProfiles.find((p) => p.id === l.staffId);
        rows.push(
          [
            run.monthYear.slice(0, 4),
            l.employeeCode,
            `"${l.staffName}"`,
            prof?.panNumber || 'PENDING_PAN',
            run.monthYear,
            l.grossEarnings,
            l.tdsDeduction,
            l.epfDeduction,
          ].join(',')
        );
      }
    }
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `form24q-tds-summary-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* SUB-TABS */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-card border border-line rounded-2xl p-2 shadow-card">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'analytics', label: 'HR Analytics & Wage Register', icon: BarChart3 },
            { id: 'emp360', label: 'Employee 360° Profile', icon: UserCheck },
            { id: 'onboarding', label: 'Onboarding & Checklists', icon: FileCheck },
            { id: 'revisions_exit', label: 'Salary Revisions & Exit F&F', icon: UserMinus },
            { id: 'statutory_leave', label: 'Statutory Rules & Leave Accrual', icon: ShieldCheck },
            {
              id: 'specialized',
              label: isResidential ? 'Hostel Duty & Academic Workload' : 'Teacher Substitution & Workload',
              icon: isResidential ? Building2 : BookOpen,
            },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as LifecycleTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  tab === t.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportWageRegisterCsv}
            className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-line border border-line text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Wage Register CSV
          </button>
          <button
            onClick={exportForm24QCsv}
            className="px-3 py-1.5 rounded-xl bg-indigo-50 text-primary hover:bg-indigo-100 border border-indigo-200 text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Form 24Q / TDS CSV
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toast}</span>
          </div>
          <button onClick={() => setToast(null)} className="underline text-[11px]">Dismiss</button>
        </div>
      )}

      {/* TAB 1: HR ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-ink-muted">Active Headcount</div>
              <div className="text-2xl font-bold text-ink-primary mt-1">{activeProfiles.length}</div>
              <div className="text-[11px] text-ink-secondary">{tenantProfiles.length - activeProfiles.length} Exited</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-ink-muted">Monthly Payroll Cost</div>
              <div className="text-2xl font-bold text-primary mt-1">{fmt(analytics.totalMonthlyPayrollEst)}</div>
              <div className="text-[11px] text-ink-secondary">{payrollRuns.length} Generated Cycles</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-amber-700">Late Instances ({selectedMonth})</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{analytics.lateCount}</div>
              <div className="text-[11px] text-ink-muted">{analytics.absentCount} Absent Days</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-indigo-700">Overtime Logged</div>
              <div className="text-2xl font-bold text-primary mt-1">{analytics.otHours}h</div>
              <div className="text-[11px] text-ink-muted">Across Active Shifts</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase text-rose-700">Outstanding Loans</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{fmt(analytics.totalOutstandingAdvances)}</div>
              <div className="text-[11px] text-ink-muted">EMI Auto-Recovery</div>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span>Department-Wise Salary Cost Distribution</span>
              </h3>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-1 rounded-xl border border-line bg-surface-subtle font-mono font-bold"
              />
            </div>
            <div className="space-y-3">
              {analytics.deptBreakdown.map(([dept, data]) => {
                const pct =
                  analytics.totalMonthlyPayrollEst > 0
                    ? Math.round((data.monthlyCost / analytics.totalMonthlyPayrollEst) * 100)
                    : 0;
                return (
                  <div key={dept} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>{dept} ({data.count} staff)</span>
                      <span className="font-mono text-primary">{fmt(data.monthlyCost)} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2.5 bg-surface-subtle rounded-full overflow-hidden">
                      <div style={{ width: `${pct}%` }} className="h-full bg-primary" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2A: EMPLOYEE 360° PROFILE INSPECTOR */}
      {tab === 'emp360' && (() => {
        const emp = tenantProfiles.find((p) => p.id === emp360Id) || tenantProfiles[0];
        if (!emp) return null;
        const empAtt = staffAttendance.filter((a) => a.staffId === emp.id);
        const empBal = staffLeaveBalances[emp.id] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 0 };
        const empLoans = staffAdvances.filter((a) => a.staffId === emp.id);
        const empRevs = salaryRevisions.filter((r) => r.staffId === emp.id);
        const empExit = exitSettlements.find((e) => e.staffId === emp.id);
        const empOnb = onboardingRecords.find((o) => o.staffId === emp.id);
        return (
          <div className="space-y-4 text-xs">
            <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-ink-primary">{emp.fullName} ({emp.employeeCode})</h3>
                <p className="text-ink-secondary">{emp.designation} &bull; {emp.department} &bull; Campus: {emp.branchName} &bull; Status: <strong>{emp.accountStatus}</strong></p>
              </div>
              <select value={emp.id} onChange={(e) => setEmp360Id(e.target.value)} className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold">
                {tenantProfiles.map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName} ({p.employeeCode})</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-1.5">
                <div className="font-bold text-ink-primary uppercase text-[11px]">Employment &amp; Compensation</div>
                <div>Joined: <span className="font-mono">{emp.dateOfJoining}</span> &bull; {emp.employmentType}</div>
                <div>Manager: {emp.reportingManager || 'Campus Principal'}</div>
                <div>Basic {fmt(emp.basicPay)} &bull; HRA {fmt(emp.hra)} &bull; DA {fmt(emp.da)}</div>
                <div>Bank: {emp.bankName || 'N/A'} ({emp.bankAccountMasked || 'Unverified'})</div>
              </div>
              <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-1.5">
                <div className="font-bold text-ink-primary uppercase text-[11px]">Attendance &amp; Leave Summary</div>
                <div>Records Logged: {empAtt.length} &bull; Late Entries: {empAtt.filter((r) => r.status === 'L').length}</div>
                <div>Balances: CL {empBal.CL}d &bull; SL {empBal.SL}d &bull; PL {empBal.PL}d &bull; Comp {empBal.COMP_OFF}d</div>
                <div>Onboarding: {empOnb?.overallStatus || 'VERIFIED'}</div>
              </div>
              <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-1.5">
                <div className="font-bold text-ink-primary uppercase text-[11px]">Revisions, Loans &amp; Exit</div>
                <div>Salary Revisions: {empRevs.length} ({empRevs[0]?.status || 'None'})</div>
                <div>Active Loans: {empLoans.filter((l) => l.status === 'ACTIVE').length} &bull; Outstanding: {fmt(empLoans.reduce((s, l) => s + l.outstandingAmount, 0))}</div>
                <div>Exit Status: {empExit ? `${empExit.status} (Net ${fmt(empExit.netFinalSettlement)})` : 'Active Staff'}</div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 2: ONBOARDING */}
      {tab === 'onboarding' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {onboardingRecords.map((rec) => (
            <div key={rec.id} className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-bold text-sm text-ink-primary">{rec.staffName}</div>
                  <div className="text-ink-muted">{rec.department} &bull; Joined {rec.joiningDate}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  rec.overallStatus === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}>
                  {rec.overallStatus}
                </span>
              </div>
              <div className="space-y-1.5">
                {rec.checklist.map((item) => (
                  <label key={item.key} className="flex items-center gap-2 p-2 rounded-xl bg-surface-subtle cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => toggleOnboardingTask(rec.id, item.key)}
                    />
                    <span className={item.completed ? 'line-through text-ink-muted' : 'font-medium text-ink-primary'}>
                      {item.label}
                    </span>
                  </label>
                ))}
              </div>
              <button
                onClick={() => {
                  issueAppointmentLetter(rec.id);
                  setToast(`Appointment letter issued for ${rec.staffName}.`);
                }}
                disabled={rec.appointmentLetterIssued}
                className="w-full py-2 rounded-xl bg-primary disabled:opacity-50 text-white font-bold flex items-center justify-center gap-1.5"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>{rec.appointmentLetterIssued ? 'Appointment Letter Issued' : 'Issue Appointment Letter'}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: SALARY REVISIONS & EXIT F&F */}
      {tab === 'revisions_exit' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* Salary Revisions */}
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Effective-Dated Salary Revisions</h3>
            <select value={revStaffId} onChange={(e) => setRevStaffId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              {activeProfiles.map((p) => (
                <option key={p.id} value={p.id}>{p.fullName} (Basic {fmt(p.basicPay)})</option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="text-[10px] text-ink-muted">New Basic</label><input type="number" value={revBasic} onChange={(e) => setRevBasic(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
              <div><label className="text-[10px] text-ink-muted">New HRA</label><input type="number" value={revHra} onChange={(e) => setRevHra(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
              <div><label className="text-[10px] text-ink-muted">New DA</label><input type="number" value={revDa} onChange={(e) => setRevDa(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
            </div>
            <input value={revReason} onChange={(e) => setRevReason(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle" />
            <button
              onClick={() => {
                const prof = activeProfiles.find((p) => p.id === revStaffId) || activeProfiles[0];
                if (!prof) return;
                requestSalaryRevision({
                  profile: prof,
                  effectiveFromDate: `${selectedMonth}-01`,
                  newBasicPay: revBasic,
                  newHra: revHra,
                  newDa: revDa,
                  reason: revReason,
                });
                setToast(`Requested salary revision for ${prof.fullName}.`);
              }}
              className="w-full py-2 rounded-xl bg-primary text-white font-bold"
            >
              Submit Revision Request
            </button>

            <div className="divide-y divide-line pt-2">
              {salaryRevisions.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{r.staffName} ({r.status})</div>
                    <div className="text-ink-secondary">
                      Basic {fmt(r.oldBasicPay)} &rarr; {fmt(r.newBasicPay)} &bull; Effective {r.effectiveFromDate}
                    </div>
                  </div>
                  {r.status === 'PENDING' && (
                    <div className="flex gap-1">
                      <button onClick={() => { reviewSalaryRevision(r.id, 'APPROVED', actorName); setToast(`Applied revised salary to ${r.staffName}.`); }} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">Approve</button>
                      <button onClick={() => reviewSalaryRevision(r.id, 'REJECTED', actorName)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold">Reject</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Exit & F&F Settlement */}
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Employee Exit &amp; Full-and-Final (F&amp;F) Settlement</h3>
            <select value={exitStaffId} onChange={(e) => setExitStaffId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              {activeProfiles.map((p) => (
                <option key={p.id} value={p.id}>{p.fullName} ({p.employeeCode})</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-ink-muted">Completed Years (Gratuity &ge; 5y)</label><input type="number" value={exitYears} onChange={(e) => setExitYears(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
              <div><label className="text-[10px] text-ink-muted">Final Month Worked Days</label><input type="number" value={exitRemDays} onChange={(e) => setExitRemDays(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
            </div>
            <input value={exitReason} onChange={(e) => setExitReason(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle" />
            <button
              onClick={() => {
                const prof = activeProfiles.find((p) => p.id === exitStaffId) || activeProfiles[0];
                if (!prof) return;
                initiateExitSettlement({
                  profile: prof,
                  resignationDate: '2026-12-01',
                  lastWorkingDate: '2026-12-31',
                  noticePeriodDays: 30,
                  completedServiceYears: exitYears,
                  remainingWorkingDays: exitRemDays,
                  reason: exitReason,
                });
                setToast(`Calculated F&F settlement estimate for ${prof.fullName}.`);
              }}
              className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold"
            >
              Initiate Exit &amp; Compute F&amp;F
            </button>

            <div className="divide-y divide-line pt-2">
              {exitSettlements.map((e) => (
                <div key={e.id} className="py-2.5 space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{e.staffName} ({e.status})</span>
                    <span className="font-mono text-emerald-700">Net F&amp;F: {fmt(e.netFinalSettlement)}</span>
                  </div>
                  <div className="text-ink-secondary">
                    Salary {fmt(e.remainingSalaryPayable)} + PL Encash ({e.encashablePlDays}d) {fmt(e.leaveEncashmentAmount)} + Gratuity {fmt(e.gratuityAmount)} &minus; Loan Recovery {fmt(e.loanRecoveryDeducted)}
                  </div>
                  {e.status === 'INITIATED' && (
                    <button
                      onClick={() => {
                        finalizeExitSettlement(e.id, actorName);
                        setToast(`Settled F&F for ${e.staffName}, cleared loans & revoked active login.`);
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                    >
                      Approve Clearances, Settle Loans &amp; Mark EXITED
                    </button>
                  )}
                  {e.relievingLetterRef && (
                    <div className="text-[10px] font-mono text-primary">Relieving Letter Ref: {e.relievingLetterRef}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONFIGURABLE STATUTORY COMPLIANCE & LEAVE ACCRUAL */}
      {tab === 'statutory_leave' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Configurable Indian Statutory Rules ({statutoryConfig.ptState})</h3>
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 p-2.5 rounded-xl">
              Effective-dated configurable limits (validate jurisdictional rates with qualified payroll professionals prior to live filing).
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-[10px] text-ink-muted">EPF Wage Ceiling</label><input type="number" value={statutoryConfig.epfWageCeiling} onChange={(e) => updateStatutoryConfig({ epfWageCeiling: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
              <div><label className="text-[10px] text-ink-muted">EPF Employee %</label><input type="number" value={statutoryConfig.epfEmployeePct} onChange={(e) => updateStatutoryConfig({ epfEmployeePct: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
              <div><label className="text-[10px] text-ink-muted">ESI Gross Ceiling</label><input type="number" value={statutoryConfig.esiGrossCeiling} onChange={(e) => updateStatutoryConfig({ esiGrossCeiling: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
              <div><label className="text-[10px] text-ink-muted">ESI Employee %</label><input type="number" step="0.05" value={statutoryConfig.esiEmployeePct} onChange={(e) => updateStatutoryConfig({ esiEmployeePct: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
              <div><label className="text-[10px] text-ink-muted">Gratuity Min Years</label><input type="number" value={statutoryConfig.gratuityYearsEligibility} onChange={(e) => updateStatutoryConfig({ gratuityYearsEligibility: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
              <div><label className="text-[10px] text-ink-muted">LWF Monthly Emp</label><input type="number" value={statutoryConfig.lwfMonthlyEmployee} onChange={(e) => updateStatutoryConfig({ lwfMonthlyEmployee: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" /></div>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-ink-primary">Leave Policy, Accrual &amp; Carry-Forward</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const count = runMonthlyLeaveAccrual(activeProfiles);
                    setToast(`Credited monthly leave accrual for ${count} active staff.`);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  Run Monthly Accrual
                </button>
                <button
                  onClick={() => {
                    const count = runYearEndCarryForward(activeProfiles);
                    setToast(`Processed year-end carry-forward & expiry caps for ${count} active staff.`);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold"
                >
                  Year-End Carry-Forward
                </button>
              </div>
            </div>
            <div className="divide-y divide-line">
              {leavePolicies.map((pol) => (
                <div key={pol.leaveType} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold font-mono text-primary mr-2">{pol.leaveType}</span>
                    <span>Quota: {pol.annualQuota}d &bull; Carry: {pol.maxCarryForward}d</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-ink-muted">Monthly +</span>
                    <input
                      type="number"
                      step="0.25"
                      value={pol.monthlyAccrualRate}
                      onChange={(e) => updateLeavePolicy(pol.leaveType, { monthlyAccrualRate: Number(e.target.value) })}
                      className="w-16 px-2 py-1 rounded-lg border border-line bg-surface-subtle font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SCHOOL SUBSTITUTIONS & RESIDENTIAL HOSTEL HANDOVER */}
      {tab === 'specialized' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* School Substitute Teacher Allocation */}
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">School Substitute Teacher &amp; Extra Period Sync</h3>
            <div className="grid grid-cols-2 gap-2">
              <select value={subAbsentId} onChange={(e) => setSubAbsentId(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle">
                {activeProfiles.map((p) => (
                  <option key={p.id} value={p.id}>Absent: {p.fullName}</option>
                ))}
              </select>
              <select value={subCoverId} onChange={(e) => setSubCoverId(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle">
                {activeProfiles.map((p) => (
                  <option key={p.id} value={p.id}>Cover: {p.fullName}</option>
                ))}
              </select>
              <input value={subSubject} onChange={(e) => setSubSubject(e.target.value)} placeholder="Subject" className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle" />
              <input type="number" value={subAllowance} onChange={(e) => setSubAllowance(Number(e.target.value))} placeholder="Allowance" className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <button
              onClick={() => {
                const abs = activeProfiles.find((p) => p.id === subAbsentId) || activeProfiles[0];
                const cov = activeProfiles.find((p) => p.id === subCoverId) || activeProfiles[0];
                if (!abs || !cov) return;
                assignSubstituteTeacher({
                  date: '2026-12-05',
                  monthYear: selectedMonth,
                  absentTeacherId: abs.id,
                  absentTeacherName: abs.fullName,
                  substituteTeacherId: cov.id,
                  substituteTeacherName: cov.fullName,
                  cohort: 'Grade 10 - Section A',
                  subject: subSubject,
                  period: subPeriod,
                  allowanceAmount: subAllowance,
                });
                setToast(`Assigned ${cov.fullName} as substitute cover.`);
              }}
              className="w-full py-2 rounded-xl bg-primary text-white font-bold"
            >
              Allocate Substitute Duty
            </button>
            <div className="divide-y divide-line">
              {teacherSubstitutions.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{s.substituteTeacherName} &rarr; {s.subject} ({s.period})</div>
                    <div className="text-ink-muted">Covering {s.absentTeacherName} &bull; Pay Bonus {fmt(s.allowanceAmount)}</div>
                  </div>
                  {s.approved ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">Synced to Payroll</span>
                  ) : (
                    <button onClick={() => { approveSubstitution(s.id); setToast(`Approved & synced substitution bonus to PagarBook Payroll.`); }} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold">
                      Approve &amp; Pay
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Residential Warden Handover */}
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Residential Hostel Warden Shift Handover</h3>
            <input value={hovBuilding} onChange={(e) => setHovBuilding(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle" />
            <textarea rows={2} value={hovNotes} onChange={(e) => setHovNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button
              onClick={() => {
                const out = activeProfiles[0];
                const inc = activeProfiles[1] || activeProfiles[0];
                if (!out || !inc) return;
                recordWardenHandover({
                  date: '2026-12-05',
                  buildingName: hovBuilding,
                  shiftLabel: 'Night Shift (21:00 - 06:00)',
                  outgoingWardenId: out.id,
                  outgoingWardenName: out.fullName,
                  incomingWardenId: inc.id,
                  incomingWardenName: inc.fullName,
                  headcountPresent: 96,
                  headcountOnLeave: 4,
                  emergencyNotes: hovNotes,
                });
                setToast('Recorded warden shift handover.');
              }}
              className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold"
            >
              Log Duty Handover
            </button>
            <div className="divide-y divide-line">
              {wardenHandovers.map((h) => (
                <div key={h.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{h.buildingName} &bull; {h.shiftLabel}</div>
                    <div className="text-ink-muted">{h.outgoingWardenName} &rarr; {h.incomingWardenName} &bull; &ldquo;{h.emergencyNotes}&rdquo;</div>
                  </div>
                  {h.acknowledged ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">Acknowledged</span>
                  ) : (
                    <button onClick={() => acknowledgeWardenHandover(h.id)} className="px-3 py-1 rounded-lg bg-primary text-white font-bold">
                      Acknowledge
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
