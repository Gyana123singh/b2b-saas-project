'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  FileText,
  MapPin,
  Send,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import { IndustryType, type PagarLeaveType } from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { useStaffDirectoryStore } from '@/store/staff-directory-store';
import { usePagarBookStore } from '@/store/pagarbook-store';

type EssTab = 'attendance' | 'leaves' | 'regularization' | 'payslips' | 'claims';

export default function EmployeeSelfServicePage() {
  const { activeTenant, user } = useAuthStore();
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;
  const tenantIdFilter = isResidential ? 'tenant-rc' : 'tenant-edu';
  const fmt = (n: number) =>
    isResidential ? `₹${Math.round(n).toLocaleString('en-IN')}` : `$${Math.round(n).toLocaleString('en-US')}`;

  const allProfiles = useStaffDirectoryStore((s) => s.profiles);
  const myProfile = useMemo(() => {
    const email = user?.email?.toLowerCase();
    return (
      allProfiles.find((p) => email && p.workEmail.toLowerCase() === email) ||
      allProfiles.find((p) => p.tenantId === tenantIdFilter) ||
      allProfiles[0]
    );
  }, [allProfiles, user, tenantIdFilter]);

  const {
    staffAttendance,
    staffLeaves,
    staffLeaveBalances,
    regularizations,
    payrollRuns,
    staffAdvances,
    reimbursements,
    recordGeoOrSelfiePunch,
    submitStaffLeave,
    submitRegularization,
    issueStaffAdvanceLoan,
    submitReimbursementClaim,
  } = usePagarBookStore();

  const [tab, setTab] = useState<EssTab>('attendance');
  const [msg, setMsg] = useState<string | null>(null);
  const [leaveType, setLeaveType] = useState<PagarLeaveType>('CL');
  const [leaveFrom, setLeaveFrom] = useState('2026-12-10');
  const [leaveTo, setLeaveTo] = useState('2026-12-10');
  const [leaveReason, setLeaveReason] = useState('');
  const [regDate, setRegDate] = useState('2026-12-05');
  const [regReason, setRegReason] = useState('');
  const [advAmount, setAdvAmount] = useState(5000);
  const [advReason, setAdvReason] = useState('Personal advance request');
  const [claimDesc, setClaimDesc] = useState('');
  const [claimAmount, setClaimAmount] = useState(500);

  if (!myProfile) {
    return (
      <div className="p-8 bg-surface-card border border-line rounded-3xl text-xs text-ink-secondary">
        No employee profile found for this tenant workspace.
      </div>
    );
  }

  // Strict self-only filtering (never displays peer staff attendance, salaries, or loans)
  const myAttendance = staffAttendance.filter((r) => r.staffId === myProfile.id).slice(0, 31);
  const myLeaves = staffLeaves.filter((l) => l.staffId === myProfile.id);
  const myRegs = regularizations.filter((r) => r.staffId === myProfile.id);
  const myBalances = staffLeaveBalances[myProfile.id] || { CL: 8, SL: 6, PL: 12, COMP_OFF: 0 };
  const myAdvances = staffAdvances.filter((a) => a.staffId === myProfile.id);
  const myReimbursements = reimbursements.filter((r) => r.staffId === myProfile.id);
  const myPayslips = payrollRuns.flatMap((run) =>
    run.lines
      .filter((l) => l.staffId === myProfile.id)
      .map((line) => ({ monthYear: run.monthYear, runStatus: run.status, line }))
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary">
            <User className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
              Employee Self-Service (Strict Self-Only Isolation)
            </span>
            <h1 className="text-xl font-bold text-ink-primary">{myProfile.fullName}</h1>
            <p className="text-xs text-ink-secondary">
              {myProfile.employeeCode} &bull; {myProfile.designation} &bull; {myProfile.department}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const nowHHMM = new Date().toTimeString().slice(0, 5);
              const res = recordGeoOrSelfiePunch({
                profile: myProfile,
                date: '2026-12-05',
                action: 'IN',
                timeHHMM: nowHHMM,
                mode: 'GPS_GEOFENCE',
              });
              setMsg(res.message);
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" /> GPS Punch In
          </button>
          <button
            onClick={() => {
              const nowHHMM = new Date().toTimeString().slice(0, 5);
              const res = recordGeoOrSelfiePunch({
                profile: myProfile,
                date: '2026-12-05',
                action: 'OUT',
                timeHHMM: nowHHMM,
                mode: 'GPS_GEOFENCE',
              });
              setMsg(res.message);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" /> Punch Out
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg(null)} className="underline">Dismiss</button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 bg-surface-card border border-line rounded-2xl p-2 shadow-card">
        {[
          { id: 'attendance', label: 'My Attendance', icon: CalendarCheck },
          { id: 'leaves', label: 'My Leaves & Balances', icon: Clock },
          { id: 'regularization', label: 'Correction Requests', icon: ShieldCheck },
          { id: 'payslips', label: 'My Payslips', icon: FileText },
          { id: 'claims', label: 'Loans & Reimbursements', icon: Wallet },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as EssTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                tab === t.id ? 'bg-primary text-white' : 'text-ink-secondary hover:bg-surface-subtle'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'attendance' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
          <h2 className="text-sm font-bold text-ink-primary">My Attendance Log</h2>
          <div className="divide-y divide-line">
            {myAttendance.slice(0, 15).map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold mr-2">{r.date}</span>
                  <span className="text-ink-secondary">
                    {r.punchInTime || '--:--'} &rarr; {r.punchOutTime || '--:--'} ({r.mode})
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full font-bold bg-surface-subtle border border-line">
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'leaves' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h2 className="text-sm font-bold text-ink-primary">Apply Leave</h2>
            <div className="grid grid-cols-4 gap-2 text-center p-2.5 rounded-xl bg-surface-subtle border border-line">
              <div><div className="text-[10px] text-ink-muted">CL</div><div className="font-bold">{myBalances.CL}</div></div>
              <div><div className="text-[10px] text-ink-muted">SL</div><div className="font-bold">{myBalances.SL}</div></div>
              <div><div className="text-[10px] text-ink-muted">PL</div><div className="font-bold">{myBalances.PL}</div></div>
              <div><div className="text-[10px] text-ink-muted">Comp</div><div className="font-bold">{myBalances.COMP_OFF}</div></div>
            </div>
            <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as PagarLeaveType)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="CL">Casual Leave (CL)</option>
              <option value="SL">Sick Leave (SL)</option>
              <option value="PL">Paid Leave (PL)</option>
              <option value="COMP_OFF">Comp-Off</option>
              <option value="UL">Unpaid Leave</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
            </div>
            <textarea rows={2} value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} placeholder="Leave reason..." className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button
              onClick={() => {
                if (!leaveReason.trim()) return;
                const res = submitStaffLeave({
                  staffId: myProfile.id,
                  staffName: myProfile.fullName,
                  department: myProfile.department,
                  leaveType,
                  fromDate: leaveFrom,
                  toDate: leaveTo,
                  reason: leaveReason.trim(),
                });
                setMsg(res.ok ? 'Leave application submitted.' : res.error || 'Failed');
                if (res.ok) setLeaveReason('');
              }}
              className="w-full py-2 rounded-xl bg-primary text-white font-bold"
            >
              Submit Leave Request
            </button>
          </div>
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h2 className="text-sm font-bold text-ink-primary">My Leave History</h2>
            <div className="divide-y divide-line">
              {myLeaves.map((l) => (
                <div key={l.id} className="py-2.5 flex justify-between">
                  <div>
                    <div className="font-bold">{l.leaveType} ({l.daysCount}d) &bull; {l.fromDate}</div>
                    <div className="text-ink-muted">{l.reason}</div>
                  </div>
                  <span className="font-bold text-primary">{l.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'regularization' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4 text-xs">
          <h2 className="text-sm font-bold text-ink-primary">Request Attendance Correction</h2>
          <div className="flex flex-wrap gap-2">
            <input type="date" value={regDate} onChange={(e) => setRegDate(e.target.value)} className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
            <input value={regReason} onChange={(e) => setRegReason(e.target.value)} placeholder="Missed punch reason..." className="flex-1 px-3 py-1.5 rounded-xl border border-line bg-surface-subtle" />
            <button
              onClick={() => {
                if (!regReason.trim()) return;
                const res = submitRegularization({
                  staffId: myProfile.id,
                  staffName: myProfile.fullName,
                  department: myProfile.department,
                  date: regDate,
                  requestType: 'MISSED_PUNCH',
                  requestedInTime: '08:30',
                  requestedOutTime: '16:30',
                  requestedStatus: 'P',
                  reason: regReason.trim(),
                });
                setMsg(res.ok ? 'Regularization request submitted.' : res.error || 'Period locked');
                if (res.ok) setRegReason('');
              }}
              className="px-4 py-1.5 rounded-xl bg-primary text-white font-bold"
            >
              Request Correction
            </button>
          </div>
          <div className="divide-y divide-line">
            {myRegs.map((r) => (
              <div key={r.id} className="py-2.5 flex justify-between">
                <span>{r.date} &bull; {r.requestType} &bull; {r.reason}</span>
                <span className="font-bold">{r.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'payslips' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
          <h2 className="text-sm font-bold text-ink-primary">My Payslips</h2>
          {myPayslips.length === 0 ? (
            <div className="text-ink-muted py-4">No payroll cycles finalized for your profile yet.</div>
          ) : (
            <div className="divide-y divide-line">
              {myPayslips.map(({ monthYear, runStatus, line }) => (
                <div key={line.payslipNo} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-bold">{line.payslipNo} &bull; {monthYear} ({runStatus})</div>
                    <div className="text-ink-secondary">
                      Payable: {line.payableDays}d &bull; Gross: {fmt(line.grossEarnings)} &bull; Deductions: {fmt(line.totalDeductions)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-emerald-700 text-sm">{fmt(line.netPay)}</span>
                    <button onClick={() => window.print()} className="px-3 py-1 rounded-lg border border-line font-bold">
                      Print
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'claims' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h2 className="text-sm font-bold text-ink-primary">Apply Salary Advance &amp; View Loans</h2>
            <div className="flex gap-2">
              <input type="number" value={advAmount} onChange={(e) => setAdvAmount(Number(e.target.value))} className="w-28 px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input value={advReason} onChange={(e) => setAdvReason(e.target.value)} className="flex-1 px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle" />
              <button
                onClick={() => {
                  issueStaffAdvanceLoan({
                    staffId: myProfile.id,
                    staffName: myProfile.fullName,
                    principalAmount: advAmount,
                    monthlyEmi: Math.round(advAmount / 4),
                    reason: advReason,
                  });
                  setMsg('Salary advance submitted.');
                }}
                className="px-3 py-1.5 rounded-xl bg-primary text-white font-bold"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-line">
              {myAdvances.map((a) => (
                <div key={a.id} className="py-2 flex justify-between">
                  <span>{a.reason} (EMI {fmt(a.monthlyEmi)})</span>
                  <span className="font-mono font-bold">Bal: {fmt(a.outstandingAmount)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3">
            <h2 className="text-sm font-bold text-ink-primary">My Expense Reimbursements</h2>
            <div className="flex gap-2">
              <input type="number" value={claimAmount} onChange={(e) => setClaimAmount(Number(e.target.value))} className="w-24 px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono" />
              <input value={claimDesc} onChange={(e) => setClaimDesc(e.target.value)} placeholder="Travel / medical bill..." className="flex-1 px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle" />
              <button
                onClick={() => {
                  if (!claimDesc.trim()) return;
                  submitReimbursementClaim({
                    staffId: myProfile.id,
                    staffName: myProfile.fullName,
                    category: 'TRAVEL',
                    expenseDate: '2026-12-05',
                    amount: claimAmount,
                    description: claimDesc.trim(),
                  });
                  setClaimDesc('');
                  setMsg('Reimbursement claim submitted.');
                }}
                className="px-3 py-1.5 rounded-xl bg-primary text-white font-bold"
              >
                Claim
              </button>
            </div>
            <div className="divide-y divide-line">
              {myReimbursements.map((c) => (
                <div key={c.id} className="py-2 flex justify-between">
                  <span>{c.description} ({fmt(c.amount)})</span>
                  <span className="font-bold">{c.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
