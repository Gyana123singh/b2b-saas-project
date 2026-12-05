'use client';

import React, { useMemo, useState } from 'react';
import {
  DollarSign,
  Calendar,
  CreditCard,
  Printer,
  Send,
  Plus,
  CheckCircle2,
  FileText,
  Wallet,
  Briefcase,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  calculateMonthDenominator,
  IndustryType,
  type PagarDisbursementMode,
  type PagarMonthCalculationMode,
  type PagarPayrollLine,
  type PagarSalaryBasis,
} from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { useStaffDirectoryStore } from '@/store/staff-directory-store';
import { getEffectiveCompConfig, usePagarBookStore } from '@/store/pagarbook-store';

type PayrollSubTab = 'run' | 'setup' | 'advances' | 'reimbursements' | 'notifications';

export function StaffPayrollStudio() {
  const { activeTenant, user } = useAuthStore();
  const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Finance Admin';
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;
  const tenantScope = isResidential ? 'tenant-rc' : 'tenant-edu';
  const institutionName = isResidential
    ? 'Nalanda Residential Junior College'
    : 'Beacon Academy High School';
  const currency = isResidential ? '₹' : '$';
  const fmt = (n: number) =>
    isResidential ? `₹${Math.round(n).toLocaleString('en-IN')}` : `$${Math.round(n).toLocaleString('en-US')}`;

  const allProfiles = useStaffDirectoryStore((s) => s.profiles);
  const tenantProfiles = useMemo(() => {
    const matched = allProfiles.filter((p) => p.tenantId === tenantScope && p.accountStatus !== 'EXITED');
    return matched.length > 0 ? matched : allProfiles.filter((p) => p.accountStatus !== 'EXITED');
  }, [allProfiles, tenantScope]);

  const {
    monthCalculationMode,
    staffCompConfigs,
    workBasisEntries,
    staffAdvances,
    payrollRuns,
    dispatchLogs,
    setMonthCalculationMode,
    updateStaffCompensation,
    addWorkBasisEntry,
    toggleWorkBasisApproval,
    issueStaffAdvanceLoan,
    recordManualAdvanceRepayment,
    generatePayrollCycleRun,
    disbursePayrollCycleRun,
    markSingleLinePaid,
    markLinePaymentOutcome,
    adjustPayrollLine,
    sendPayslipNotification,
    transitionPayrollRun,
    reimbursements,
    submitReimbursementClaim,
    reviewReimbursementClaim,
  } = usePagarBookStore();

  const [claimStaffId, setClaimStaffId] = useState(tenantProfiles[0]?.id || '');
  const [claimCategory, setClaimCategory] = useState<'TRAVEL' | 'FOOD' | 'TRANSPORT' | 'MEDICAL' | 'ACADEMIC' | 'OTHER'>('TRAVEL');
  const [claimAmount, setClaimAmount] = useState(1200);
  const [claimDesc, setClaimDesc] = useState('');

  const [subTab, setSubTab] = useState<PayrollSubTab>('run');
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [bulkMode, setBulkMode] = useState<PagarDisbursementMode>('BANK_TRANSFER');
  const [payslipPreview, setPayslipPreview] = useState<PagarPayrollLine | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [adjStaffId, setAdjStaffId] = useState('');
  const [adjAmount, setAdjAmount] = useState(500);
  const [adjReason, setAdjReason] = useState('Academic Incentive / Spot Adjustment');

  // Add Work-Basis / Extra Class entry state
  const [wbStaffId, setWbStaffId] = useState(tenantProfiles[0]?.id || '');
  const [wbLabel, setWbLabel] = useState('Extra Substitute Lecture / Lab');
  const [wbUnits, setWbUnits] = useState(2);
  const [wbRate, setWbRate] = useState(500);

  // Issue Advance / Loan state
  const [advStaffId, setAdvStaffId] = useState(tenantProfiles[0]?.id || '');
  const [advPrincipal, setAdvPrincipal] = useState(10000);
  const [advEmi, setAdvEmi] = useState(2500);
  const [advReason, setAdvReason] = useState('Festival / Personal Emergency Advance');

  const activeRun = useMemo(() => {
    return payrollRuns.find((r) => r.tenantScope === tenantScope && r.monthYear === selectedMonth);
  }, [payrollRuns, tenantScope, selectedMonth]);

  const denomPreview = useMemo(() => {
    return calculateMonthDenominator({
      monthYear: selectedMonth,
      monthMode: monthCalculationMode,
      weeklyOffDays: [0],
      alternateSaturdayOff: false,
    });
  }, [selectedMonth, monthCalculationMode]);

  const handleGenerateRun = () => {
    const run = generatePayrollCycleRun({
      tenantScope,
      monthYear: selectedMonth,
      profiles: tenantProfiles,
    });
    setToastMsg(
      `Computed PagarBook payroll for ${run.lines.length} staff (${selectedMonth}) using ${monthCalculationMode.replace(/_/g, ' ')}.`
    );
  };

  return (
    <div className="space-y-5">
      {/* MONTH MODE & KPI BANNER */}
      <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
          <div>
            <h2 className="text-sm font-bold text-ink-primary flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              <span>PagarBook Month Calculation Basis</span>
            </h2>
            <p className="text-[11px] text-ink-secondary">
              Switch between Calendar Month, Fixed 30 Days, or Exclude Weekly Offs &mdash; auto-prorates Monthly, Daily, Hourly & Work-Basis pay.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'CALENDAR_MONTH', label: `Calendar Month (${denomPreview.totalDays}d)` },
                { id: 'FIXED_30_DAYS', label: 'Every 30 Days (30d)' },
                { id: 'EXCLUDE_WEEKLY_OFFS', label: `Exclude Weekly Offs (${denomPreview.totalDays - denomPreview.weeklyOffCount}d)` },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => setMonthCalculationMode(m.id as PagarMonthCalculationMode)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  monthCalculationMode === m.id
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-surface-subtle text-ink-secondary border-line hover:text-ink-primary'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line">
            <div className="text-[11px] uppercase font-bold text-ink-muted">Payroll Month</div>
            <div className="text-lg font-bold font-mono text-ink-primary mt-0.5">{selectedMonth}</div>
            <div className="text-[11px] text-ink-secondary">Denominator: {denomPreview.denominator} days</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line">
            <div className="text-[11px] uppercase font-bold text-ink-muted">Gross Earnings</div>
            <div className="text-lg font-bold font-mono text-ink-primary mt-0.5">
              {activeRun ? fmt(activeRun.totalGross) : fmt(0)}
            </div>
            <div className="text-[11px] text-ink-secondary">Base + OT + Work Units</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-surface-subtle border border-line">
            <div className="text-[11px] uppercase font-bold text-rose-700">Statutory + Fines + EMI</div>
            <div className="text-lg font-bold font-mono text-rose-600 mt-0.5">
              {activeRun ? fmt(activeRun.totalDeductions) : fmt(0)}
            </div>
            <div className="text-[11px] text-ink-secondary">EPF, ESI, PT, TDS, Lates & Advances</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
            <div className="text-[11px] uppercase font-bold text-emerald-700">Total Net Disbursement</div>
            <div className="text-lg font-bold font-mono text-emerald-700 mt-0.5">
              {activeRun ? fmt(activeRun.totalNetPay) : fmt(0)}
            </div>
            <div className="text-[11px] text-emerald-700">
              {activeRun
                ? `${activeRun.lines.filter((l) => l.disbursementStatus === 'PAID').length}/${activeRun.lines.length} Paid`
                : 'Generate cycle below'}
            </div>
          </div>
        </div>
      </div>

      {/* SUB-TABS */}
      <div className="flex flex-wrap items-center gap-2 bg-surface-card border border-line rounded-2xl p-2 shadow-card">
        {[
          { id: 'run', label: 'Monthly Payroll Run & Payslips', icon: FileText },
          { id: 'setup', label: 'Salary Modes (Monthly/Daily/Hourly/Work) & Extra Units', icon: Briefcase },
          { id: 'advances', label: `Advances & Loans (${staffAdvances.filter((a) => a.status === 'ACTIVE').length})`, icon: Wallet },
          { id: 'reimbursements', label: `Reimbursements (${reimbursements.filter((c) => c.status === 'PENDING').length})`, icon: Plus },
          { id: 'notifications', label: `WhatsApp / SMS Payslip Dispatch (${dispatchLogs.length})`, icon: Send },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as PayrollSubTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                active
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toastMsg}</span>
          </div>
          <button onClick={() => setToastMsg(null)} className="underline text-[11px]">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: MONTHLY PAYROLL RUN */}
      {subTab === 'run' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <Calendar className="w-4 h-4 text-primary" />
                <span className="font-bold text-ink-secondary">Pay Period:</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono font-bold"
                />
              </div>
              <button
                onClick={handleGenerateRun}
                disabled={Boolean(activeRun && (activeRun.status === 'FINALIZED' || activeRun.status === 'LOCKED' || activeRun.status === 'DISBURSED'))}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {activeRun && (activeRun.status === 'FINALIZED' || activeRun.status === 'LOCKED' || activeRun.status === 'DISBURSED')
                    ? `Run ${activeRun.status} (Locked)`
                    : activeRun
                    ? 'Re-Calculate From Attendance'
                    : 'Calculate PagarBook Payroll'}
                </span>
              </button>
            </div>

            {activeRun && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-primary border border-indigo-200 text-[11px] font-mono font-bold">
                  Stage: {activeRun.status}
                </span>
                {activeRun.status === 'DRAFT' && (
                  <button
                    onClick={() => transitionPayrollRun(activeRun.id, 'HR_REVIEW', actorName, 'Submitted for HR review')}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold"
                  >
                    Mark HR Review
                  </button>
                )}
                {(activeRun.status === 'DRAFT' || activeRun.status === 'HR_REVIEW') && (
                  <button
                    onClick={() => transitionPayrollRun(activeRun.id, 'FINALIZED', actorName, 'Finalized & attendance locked')}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                  >
                    Finalize &amp; Lock Period
                  </button>
                )}
                {(activeRun.status === 'FINALIZED' || activeRun.status === 'LOCKED' || activeRun.status === 'DISBURSED') && (
                  <button
                    onClick={() => transitionPayrollRun(activeRun.id, 'REVERSED', actorName, 'Unlocked & reversed for correction')}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold"
                  >
                    Reverse Run
                  </button>
                )}
                <select
                  value={bulkMode}
                  onChange={(e) => setBulkMode(e.target.value as PagarDisbursementMode)}
                  className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle text-xs font-semibold"
                >
                  <option value="BANK_TRANSFER">Bank / NEFT</option>
                  <option value="UPI">UPI Instant</option>
                  <option value="CASH">Cash Register</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
                <button
                  onClick={() => {
                    disbursePayrollCycleRun({
                      runId: activeRun.id,
                      paymentModeOverride: bulkMode,
                      sendNotifications: true,
                    });
                    setToastMsg(`Disbursed pending salaries for ${selectedMonth} via ${bulkMode} & queued digital payslip alerts.`);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Bulk Pay All & Dispatch Slips</span>
                </button>
              </div>
            )}
          </div>

          {!activeRun ? (
            <div className="p-10 text-center space-y-3">
              <div className="text-sm font-bold text-ink-primary">
                No PagarBook Payroll Run computed for {selectedMonth} yet
              </div>
              <p className="text-xs text-ink-secondary max-w-lg mx-auto">
                Click &ldquo;Calculate PagarBook Payroll&rdquo; to automatically pull Muster Roll payable days, overtime hours, late fines, extra work/substitute units, statutory EPF/ESI/PT/TDS, and active staff loan EMIs.
              </p>
              <button
                onClick={handleGenerateRun}
                className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-xs"
              >
                Calculate Payroll for {selectedMonth}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase text-ink-muted bg-surface-subtle/60">
                    <th className="py-2.5 px-3">Staff</th>
                    <th className="py-2.5 px-3">Basis / Payable</th>
                    <th className="py-2.5 px-3 text-right">Earned + OT/Work</th>
                    <th className="py-2.5 px-3 text-right">Fines + Statutory</th>
                    <th className="py-2.5 px-3 text-right">Adv EMI</th>
                    <th className="py-2.5 px-3 text-right">Net Pay</th>
                    <th className="py-2.5 px-3 text-right">Status & Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {activeRun.lines
                    .filter((l) => deptFilter === 'ALL' || l.department === deptFilter)
                    .map((line) => (
                    <tr key={line.staffId} className="hover:bg-surface-subtle/40 transition">
                      <td className="py-3 px-3">
                        <div className="font-bold text-ink-primary">{line.staffName}</div>
                        <div className="text-[11px] text-ink-muted">
                          {line.employeeCode} &bull; {line.department}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-primary text-[10px] font-mono font-bold">
                          {line.salaryBasis}
                        </span>
                        <div className="text-[11px] text-ink-secondary mt-0.5 font-mono">
                          {line.salaryBasis === 'HOURLY'
                            ? `${line.workedHours}h worked`
                            : line.salaryBasis === 'WORK_BASIS'
                            ? `${line.workUnitsCount} units`
                            : `${line.payableDays}/${line.monthDenominator}d`}
                          {line.approvedOtHours > 0 ? ` • +${line.approvedOtHours}h OT` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        <div className="font-bold text-ink-primary">{fmt(line.grossEarnings)}</div>
                        {(line.overtimePay > 0 || line.workBasisPay > 0) && (
                          <div className="text-[10px] text-emerald-700">
                            OT {fmt(line.overtimePay)} + Work {fmt(line.workBasisPay)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-rose-700">
                        <div>{fmt(line.totalDeductions - line.advanceRecovery)}</div>
                        {(line.lateEarlyFine > 0 || line.slabLatePenalty > 0) && (
                          <div className="text-[10px]">
                            Late Fine: {fmt(line.lateEarlyFine + line.slabLatePenalty)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-amber-700">
                        {line.advanceRecovery > 0 ? fmt(line.advanceRecovery) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-sm text-emerald-700">
                        {fmt(line.netPay)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setPayslipPreview(line)}
                            className="px-2.5 py-1 rounded-lg bg-surface-subtle hover:bg-line border border-line text-[11px] font-bold flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" /> Slip
                          </button>
                          {line.disbursementStatus === 'PAID' ? (
                            <div className="flex items-center gap-1">
                              <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                {line.transactionRef?.startsWith('UTR:') ? 'BANK SETTLED' : `PAID (${line.paymentMode})`}
                              </span>
                              {!line.transactionRef?.startsWith('UTR:') && (
                                <button
                                  onClick={() =>
                                    markLinePaymentOutcome({
                                      runId: activeRun.id,
                                      staffId: line.staffId,
                                      outcome: 'SETTLED',
                                      bankUtr: `UTR${Date.now().toString().slice(-6)}`,
                                    })
                                  }
                                  className="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold"
                                  title="Confirm bank settlement UTR"
                                >
                                  Settle UTR
                                </button>
                              )}
                              <button
                                onClick={() =>
                                  markLinePaymentOutcome({
                                    runId: activeRun.id,
                                    staffId: line.staffId,
                                    outcome: 'FAILED',
                                  })
                                }
                                className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold"
                                title="Mark bank failure & reverse EMI deduction"
                              >
                                Fail/Rev
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() =>
                                markSingleLinePaid({
                                  runId: activeRun.id,
                                  staffId: line.staffId,
                                  paymentMode: line.paymentMode,
                                  transactionRef: `${line.paymentMode}-${Date.now().toString().slice(-6)}`,
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700"
                            >
                              Pay Now
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink-secondary">Dept Filter:</span>
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="px-2.5 py-1 rounded-xl border border-line bg-surface-subtle font-semibold"
                  >
                    <option value="ALL">All Departments ({activeRun.lines.length})</option>
                    {Array.from(new Set(activeRun.lines.map((l) => l.department))).map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                {(activeRun.status === 'DRAFT' || activeRun.status === 'HR_REVIEW') && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={adjStaffId || activeRun.lines[0]?.staffId || ''}
                      onChange={(e) => setAdjStaffId(e.target.value)}
                      className="px-2 py-1 rounded-lg border border-line bg-surface-subtle"
                    >
                      {activeRun.lines.map((l) => (
                        <option key={l.staffId} value={l.staffId}>{l.staffName}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={adjAmount}
                      onChange={(e) => setAdjAmount(Number(e.target.value))}
                      className="w-20 px-2 py-1 rounded-lg border border-line bg-surface-subtle font-mono"
                      title="Positive = Bonus addition, Negative = Deduction"
                    />
                    <input
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      placeholder="Reason"
                      className="w-36 px-2 py-1 rounded-lg border border-line bg-surface-subtle"
                    />
                    <button
                      onClick={() => {
                        const tid = adjStaffId || activeRun.lines[0]?.staffId;
                        if (!tid) return;
                        adjustPayrollLine(activeRun.id, tid, adjAmount, adjReason);
                        setToastMsg(`Applied ${fmt(adjAmount)} payroll adjustment (${adjReason}).`);
                      }}
                      className="px-3 py-1 rounded-lg bg-primary text-white font-bold"
                    >
                      Apply Adjustment
                    </button>
                  </div>
                )}
              </div>
              {activeRun.approvalHistory && activeRun.approvalHistory.length > 0 && (
                <div className="mt-4 pt-3 border-t border-line flex flex-wrap gap-2 text-[11px]">
                  <span className="font-bold text-ink-secondary">Approval Audit Trail:</span>
                  {activeRun.approvalHistory.map((h, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-surface-subtle border border-line font-mono">
                      {h.stage} by {h.actor} ({h.actedAt.slice(0, 10)})
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SALARY MODES & WORK UNITS */}
      {subTab === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-ink-primary">
              Staff Salary Structure Basis (Monthly / Daily / Hourly / Work-Basis)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase text-ink-muted">
                    <th className="py-2 px-2">Staff</th>
                    <th className="py-2 px-2">Salary Mode</th>
                    <th className="py-2 px-2">Daily Rate ({currency})</th>
                    <th className="py-2 px-2">Hourly Rate ({currency})</th>
                    <th className="py-2 px-2">Work Unit Rate ({currency})</th>
                    <th className="py-2 px-2">Pay Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {tenantProfiles.map((p) => {
                    const comp = getEffectiveCompConfig(p, staffCompConfigs);
                    return (
                      <tr key={p.id}>
                        <td className="py-2.5 px-2">
                          <div className="font-bold text-ink-primary">{p.fullName}</div>
                          <div className="text-[10px] text-ink-muted">Monthly Base: {fmt(p.basicPay + p.hra + p.da)}</div>
                        </td>
                        <td className="py-2.5 px-2">
                          <select
                            value={comp.salaryBasis}
                            onChange={(e) =>
                              updateStaffCompensation(p.id, { salaryBasis: e.target.value as PagarSalaryBasis })
                            }
                            className="px-2 py-1 rounded-lg border border-line bg-surface-subtle font-bold text-[11px]"
                          >
                            <option value="MONTHLY">Monthly Salary</option>
                            <option value="DAILY">Daily Wage</option>
                            <option value="HOURLY">Hourly Basis</option>
                            <option value="WORK_BASIS">Work / Lecture Basis</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            value={comp.dailyRate}
                            onChange={(e) => updateStaffCompensation(p.id, { dailyRate: Number(e.target.value) })}
                            className="w-20 px-2 py-1 rounded-lg border border-line bg-surface-subtle font-mono"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            value={comp.hourlyRate}
                            onChange={(e) => updateStaffCompensation(p.id, { hourlyRate: Number(e.target.value) })}
                            className="w-20 px-2 py-1 rounded-lg border border-line bg-surface-subtle font-mono"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="number"
                            value={comp.workUnitRate}
                            onChange={(e) => updateStaffCompensation(p.id, { workUnitRate: Number(e.target.value) })}
                            className="w-20 px-2 py-1 rounded-lg border border-line bg-surface-subtle font-mono"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <select
                            value={comp.paymentMode}
                            onChange={(e) =>
                              updateStaffCompensation(p.id, { paymentMode: e.target.value as PagarDisbursementMode })
                            }
                            className="px-2 py-1 rounded-lg border border-line bg-surface-subtle text-[11px]"
                          >
                            <option value="BANK_TRANSFER">Bank / NEFT</option>
                            <option value="UPI">UPI</option>
                            <option value="CASH">Cash</option>
                            <option value="CHEQUE">Cheque</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
            <h3 className="text-sm font-bold text-ink-primary">Log Extra Work / Substitute Periods</h3>
            <div className="space-y-2">
              <select
                value={wbStaffId}
                onChange={(e) => setWbStaffId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              >
                {tenantProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
              <input
                value={wbLabel}
                onChange={(e) => setWbLabel(e.target.value)}
                placeholder="Work unit description"
                className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-ink-muted mb-0.5">Units / Periods</label>
                  <input
                    type="number"
                    value={wbUnits}
                    onChange={(e) => setWbUnits(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-ink-muted mb-0.5">Rate / Unit ({currency})</label>
                  <input
                    type="number"
                    value={wbRate}
                    onChange={(e) => setWbRate(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                  />
                </div>
              </div>
              <button
                onClick={() => {
                  addWorkBasisEntry({
                    staffId: wbStaffId || tenantProfiles[0]?.id || '',
                    date: `${selectedMonth}-18`,
                    monthYear: selectedMonth,
                    unitLabel: wbLabel,
                    units: wbUnits,
                    ratePerUnit: wbRate,
                    approved: true,
                  });
                }}
                className="w-full py-2 rounded-xl bg-primary text-white font-bold flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Approved Work Units
              </button>
            </div>

            <div className="pt-3 border-t border-line space-y-2 max-h-56 overflow-y-auto">
              {workBasisEntries.map((w) => {
                const stf = allProfiles.find((p) => p.id === w.staffId);
                return (
                  <div key={w.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-ink-primary">{stf?.fullName || w.staffId}</div>
                      <div className="text-[11px] text-ink-secondary">
                        {w.unitLabel} ({w.units}u) &bull; {w.monthYear}
                      </div>
                    </div>
                    <button
                      onClick={() => toggleWorkBasisApproval(w.id)}
                      className={`px-2 py-1 rounded text-[10px] font-bold ${
                        w.approved ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {w.approved ? 'Approved' : 'Pending'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ADVANCES & LOAN LEDGER */}
      {subTab === 'advances' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Issue Staff Salary Advance / Loan</h3>
            <div className="space-y-2.5">
              <select
                value={advStaffId}
                onChange={(e) => setAdvStaffId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle"
              >
                {tenantProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-ink-muted mb-0.5">Principal ({currency})</label>
                  <input
                    type="number"
                    value={advPrincipal}
                    onChange={(e) => setAdvPrincipal(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-ink-muted mb-0.5">Monthly EMI ({currency})</label>
                  <input
                    type="number"
                    value={advEmi}
                    onChange={(e) => setAdvEmi(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                  />
                </div>
              </div>
              <input
                value={advReason}
                onChange={(e) => setAdvReason(e.target.value)}
                placeholder="Advance purpose"
                className="w-full px-3 py-1.5 rounded-xl border border-line bg-surface-subtle"
              />
              <button
                onClick={() => {
                  const prof = tenantProfiles.find((p) => p.id === advStaffId) || tenantProfiles[0];
                  if (!prof) return;
                  issueStaffAdvanceLoan({
                    staffId: prof.id,
                    staffName: prof.fullName,
                    principalAmount: advPrincipal,
                    monthlyEmi: advEmi,
                    reason: advReason,
                  });
                  setToastMsg(`Issued ${fmt(advPrincipal)} advance to ${prof.fullName} (Auto-EMI ${fmt(advEmi)}/mo).`);
                }}
                className="w-full py-2 rounded-xl bg-primary text-white font-bold"
              >
                Issue Advance & Schedule EMI
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Active Staff Advance & EMI Recovery Ledger</h3>
            <div className="divide-y divide-line">
              {staffAdvances.map((adv) => (
                <div key={adv.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-ink-primary flex items-center gap-2">
                      <span>{adv.staffName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          adv.status === 'SETTLED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {adv.status}
                      </span>
                    </div>
                    <div className="text-ink-secondary mt-0.5">
                      {adv.reason} &bull; Principal: {fmt(adv.principalAmount)} &bull; EMI: {fmt(adv.monthlyEmi)}/mo &bull; Outstanding:{' '}
                      <strong className="text-rose-700">{fmt(adv.outstandingAmount)}</strong>
                    </div>
                  </div>
                  {adv.status === 'ACTIVE' && (
                    <button
                      onClick={() => recordManualAdvanceRepayment(adv.id, adv.monthlyEmi)}
                      className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-line border border-line font-bold shrink-0"
                    >
                      Record Cash Repayment ({fmt(Math.min(adv.monthlyEmi, adv.outstandingAmount))})
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: REIMBURSEMENTS */}
      {subTab === 'reimbursements' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Submit Institutional Expense / Reimbursement</h3>
            <select value={claimStaffId} onChange={(e) => setClaimStaffId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              {tenantProfiles.map((p) => (
                <option key={p.id} value={p.id}>{p.fullName}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={claimCategory} onChange={(e) => setClaimCategory(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle">
                <option value="TRAVEL">Travel</option>
                <option value="FOOD">Food</option>
                <option value="TRANSPORT">Transport</option>
                <option value="MEDICAL">Medical</option>
                <option value="ACADEMIC">Academic</option>
                <option value="OTHER">Other</option>
              </select>
              <input type="number" value={claimAmount} onChange={(e) => setClaimAmount(Number(e.target.value))} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <textarea rows={2} value={claimDesc} onChange={(e) => setClaimDesc(e.target.value)} placeholder="Claim description & receipt ref..." className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button
              onClick={() => {
                const prof = tenantProfiles.find((p) => p.id === claimStaffId) || tenantProfiles[0];
                if (!prof || !claimDesc.trim()) return;
                submitReimbursementClaim({
                  staffId: prof.id,
                  staffName: prof.fullName,
                  category: claimCategory,
                  expenseDate: `${selectedMonth}-15`,
                  amount: claimAmount,
                  description: claimDesc.trim(),
                });
                setClaimDesc('');
                setToastMsg(`Submitted reimbursement claim for ${prof.fullName}.`);
              }}
              className="w-full py-2 rounded-xl bg-primary text-white font-bold"
            >
              Submit Reimbursement Claim
            </button>
          </div>
          <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-ink-primary">Staff Expense Reimbursements</h3>
            <div className="divide-y divide-line">
              {reimbursements.map((c) => (
                <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-ink-primary flex items-center gap-2">
                      <span>{c.staffName}</span>
                      <span className="px-2 py-0.5 rounded bg-surface-subtle border border-line font-mono text-[10px]">{c.category}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700">{c.status}</span>
                    </div>
                    <div className="text-ink-secondary mt-0.5">{c.expenseDate} &bull; {fmt(c.amount)} &bull; {c.description}</div>
                  </div>
                  {c.status === 'PENDING' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => reviewReimbursementClaim(c.id, 'APPROVED', actorName)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">Approve</button>
                      <button onClick={() => reviewReimbursementClaim(c.id, 'REJECTED', actorName)} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold">Reject</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: NOTIFICATION LOGS */}
      {subTab === 'notifications' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
          <h3 className="text-sm font-bold text-ink-primary">WhatsApp / SMS Digital Payslip Dispatch Audit Log</h3>
          {dispatchLogs.length === 0 ? (
            <div className="p-6 text-center text-ink-muted">
              No payslip messages dispatched yet. Disburse a payroll cycle or open a payslip to send notifications.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {dispatchLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-ink-primary">
                      {log.staffName} &bull;{' '}
                      <span className="font-mono text-emerald-700">[{log.channel}]</span> ({log.recipient})
                    </div>
                    <div className="text-ink-secondary mt-0.5">{log.messagePreview}</div>
                  </div>
                  <span className="text-[10px] font-mono text-ink-muted shrink-0">
                    {log.sentAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DIGITAL PAYSLIP MODAL */}
      {payslipPreview && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-3xl w-full max-w-2xl p-6 space-y-4 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  PagarBook Certified Salary Slip &bull; {payslipPreview.payslipNo}
                </div>
                <h2 className="text-lg font-bold">{institutionName}</h2>
                <p className="text-xs text-slate-500">
                  Pay Period: {selectedMonth} &bull; Calculation Mode: {payslipPreview.monthMode.replace(/_/g, ' ')}
                </p>
              </div>
              <button onClick={() => setPayslipPreview(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs">
              <div>
                <div className="text-slate-500 text-[10px] uppercase">Staff Name</div>
                <div className="font-bold">{payslipPreview.staffName}</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px] uppercase">Emp Code / Dept</div>
                <div className="font-bold">
                  {payslipPreview.employeeCode} &bull; {payslipPreview.department}
                </div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px] uppercase">Payable / Worked</div>
                <div className="font-mono font-bold">
                  {payslipPreview.payableDays}/{payslipPreview.monthDenominator}d &bull; {payslipPreview.workedHours}h
                </div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px] uppercase">Payment Status</div>
                <div className="font-bold text-emerald-700">{payslipPreview.disbursementStatus}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 rounded-2xl p-3.5 space-y-2">
                <div className="font-bold uppercase text-[11px] text-emerald-700 border-b border-slate-100 pb-1">
                  Earnings & Additions
                </div>
                <div className="flex justify-between"><span>Earned Basic / Base Pay</span><span className="font-mono font-semibold">{fmt(payslipPreview.earnedBasePay)}</span></div>
                <div className="flex justify-between"><span>HRA / DA / Campus Allowances</span><span className="font-mono font-semibold">{fmt(payslipPreview.allowancesTotal)}</span></div>
                <div className="flex justify-between"><span>Overtime Pay ({payslipPreview.approvedOtHours}h)</span><span className="font-mono font-semibold">{fmt(payslipPreview.overtimePay)}</span></div>
                <div className="flex justify-between"><span>Extra Work / Output ({payslipPreview.workUnitsCount}u)</span><span className="font-mono font-semibold">{fmt(payslipPreview.workBasisPay)}</span></div>
                <div className="flex justify-between"><span>Bonus & Incentives</span><span className="font-mono font-semibold">{fmt(payslipPreview.bonusPay)}</span></div>
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold">
                  <span>Total Gross Earnings</span>
                  <span className="font-mono">{fmt(payslipPreview.grossEarnings)}</span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl p-3.5 space-y-2">
                <div className="font-bold uppercase text-[11px] text-rose-700 border-b border-slate-100 pb-1">
                  Deductions, Fines & Recoveries
                </div>
                <div className="flex justify-between"><span>Late & Early Exit Fines</span><span className="font-mono font-semibold">{fmt(payslipPreview.lateEarlyFine + payslipPreview.slabLatePenalty)}</span></div>
                <div className="flex justify-between"><span>EPF Employee Contribution</span><span className="font-mono font-semibold">{fmt(payslipPreview.epfDeduction)}</span></div>
                <div className="flex justify-between"><span>ESI & Professional Tax (PT)</span><span className="font-mono font-semibold">{fmt(payslipPreview.esiDeduction + payslipPreview.ptDeduction)}</span></div>
                <div className="flex justify-between"><span>TDS Tax Deduction</span><span className="font-mono font-semibold">{fmt(payslipPreview.tdsDeduction)}</span></div>
                <div className="flex justify-between"><span>Advance / Loan EMI Recovery</span><span className="font-mono font-semibold">{fmt(payslipPreview.advanceRecovery)}</span></div>
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-rose-700">
                  <span>Total Deductions</span>
                  <span className="font-mono">{fmt(payslipPreview.totalDeductions)}</span>
                </div>
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase text-emerald-700">Net Take-Home Salary</div>
                <div className="text-2xl font-bold font-mono text-emerald-800">{fmt(payslipPreview.netPay)}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const prof = allProfiles.find((p) => p.id === payslipPreview.staffId);
                    sendPayslipNotification({
                      monthYear: selectedMonth,
                      staffId: payslipPreview.staffId,
                      staffName: payslipPreview.staffName,
                      recipient: prof?.phone || prof?.workEmail || 'Registered Contact',
                      netPay: payslipPreview.netPay,
                      payslipNo: payslipPreview.payslipNo,
                      channel: 'WHATSAPP',
                    });
                    setToastMsg(`WhatsApp/SMS Payslip (${payslipPreview.payslipNo}) sent to ${payslipPreview.staffName}.`);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Send WhatsApp Slip
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
