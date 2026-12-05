'use client';

import React, { useMemo, useState } from 'react';
import {
  Users,
  CalendarCheck,
  CheckCircle2,
  AlertTriangle,
  Download,
  Lock,
  ShieldAlert,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  calculateStudentAttendanceSummary,
  IndustryType,
  type PagarStudentDirectoryItem,
  type StudentAttendanceCode,
} from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { useWebCampusStore } from '@/store/campus-store';
import { usePagarBookStore } from '@/store/pagarbook-store';

type StudentSubTab = 'register' | 'summary' | 'leaves';

const CODE_META: Record<StudentAttendanceCode, { label: string; cls: string }> = {
  P: { label: 'Present', cls: 'bg-emerald-600 text-white' },
  L: { label: 'Late', cls: 'bg-amber-500 text-white' },
  HD: { label: 'Half Day', cls: 'bg-yellow-500 text-slate-950' },
  E: { label: 'Excused', cls: 'bg-sky-600 text-white' },
  A: { label: 'Absent', cls: 'bg-rose-600 text-white' },
};

const SUBJECTS = ['General Roll', 'Mathematics', 'Physics', 'Computer Science', 'Chemistry', 'English'];
const PERIODS = [
  'Daily Roll',
  'Period 1',
  'Period 2',
  'Period 3',
  'Period 4',
  'Period 5',
  'Period 6',
];

export function StudentAttendanceStudio() {
  const { activeTenant, user } = useAuthStore();
  const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Faculty Lead';
  const isResidential = (activeTenant?.industry as IndustryType) === IndustryType.RESIDENTIAL_COLLEGE;

  const campusStudents = useWebCampusStore((s) => s.students);
  const {
    schoolStudents,
    studentAttendance,
    studentLeaves,
    markStudentAttendanceBatch,
    syncHostelApprovedLeavesToAttendance,
    reviewStudentLeaveApplication,
  } = usePagarBookStore();

  const directoryStudents: PagarStudentDirectoryItem[] = useMemo(() => {
    if (isResidential) {
      return campusStudents.map((cs) => ({
        id: cs.id,
        industryScope: 'RESIDENTIAL_COLLEGE',
        rollNo: cs.rollNo,
        name: cs.name,
        cohort: `${cs.year} ${cs.stream} (${cs.batch})`,
        streamOrGrade: cs.stream,
        parentName: cs.parentName,
        parentPhone: cs.parentPhone,
        isHosteller: cs.isHosteller,
        movementStatus: cs.movementStatus,
      }));
    }
    return schoolStudents;
  }, [isResidential, campusStudents, schoolStudents]);

  const cohorts = useMemo(() => {
    return Array.from(new Set(directoryStudents.map((s) => s.cohort)));
  }, [directoryStudents]);

  const [subTab, setSubTab] = useState<StudentSubTab>('register');
  const [selectedCohort, setSelectedCohort] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState('2026-12-05');
  const [selectedPeriod, setSelectedPeriod] = useState('Daily Roll');
  const [selectedSubject, setSelectedSubject] = useState('General Roll');
  const [draftStatuses, setDraftStatuses] = useState<Record<string, StudentAttendanceCode>>({});
  const [draftRemarks, setDraftRemarks] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  const visibleStudents = useMemo(() => {
    if (selectedCohort === 'ALL') return directoryStudents;
    return directoryStudents.filter((s) => s.cohort === selectedCohort);
  }, [directoryStudents, selectedCohort]);

  const getEffectiveStatus = (stu: PagarStudentDirectoryItem): StudentAttendanceCode => {
    if (draftStatuses[stu.id]) return draftStatuses[stu.id];
    const saved = studentAttendance.find(
      (e) => e.studentId === stu.id && e.date === selectedDate && e.period === selectedPeriod
    );
    if (saved) return saved.status;
    if (stu.movementStatus === 'ON_LEAVE' || stu.movementStatus === 'OUTSIDE_CAMPUS') return 'E';
    return 'P';
  };

  const sessionLocked = useMemo(() => {
    return visibleStudents.some((stu) =>
      studentAttendance.some(
        (e) =>
          e.studentId === stu.id &&
          e.date === selectedDate &&
          e.period === selectedPeriod &&
          e.isLocked
      )
    );
  }, [visibleStudents, studentAttendance, selectedDate, selectedPeriod]);

  const studentSummaries = useMemo(() => {
    return visibleStudents.map((stu) => {
      const entries = studentAttendance.filter((a) => a.studentId === stu.id);
      const summary = calculateStudentAttendanceSummary(entries);
      return { student: stu, summary };
    });
  }, [visibleStudents, studentAttendance]);

  const shortAttendanceStudents = useMemo(() => {
    return studentSummaries.filter((item) => item.summary.isShortAttendance);
  }, [studentSummaries]);

  const sessionStats = useMemo(() => {
    let p = 0;
    let l = 0;
    let hd = 0;
    let e = 0;
    let a = 0;
    for (const stu of visibleStudents) {
      const code = getEffectiveStatus(stu);
      if (code === 'P') p += 1;
      else if (code === 'L') l += 1;
      else if (code === 'HD') hd += 1;
      else if (code === 'E') e += 1;
      else a += 1;
    }
    return { p, l, hd, e, a, total: visibleStudents.length };
  }, [visibleStudents, draftStatuses, studentAttendance, selectedDate, selectedPeriod]);

  const handleMarkAllPresent = () => {
    const next: Record<string, StudentAttendanceCode> = { ...draftStatuses };
    visibleStudents.forEach((s) => {
      next[s.id] = s.movementStatus === 'ON_LEAVE' ? 'E' : 'P';
    });
    setDraftStatuses(next);
  };

  const handleSaveRegister = (lockSession: boolean) => {
    markStudentAttendanceBatch({
      entries: visibleStudents.map((s) => ({
        studentId: s.id,
        rollNo: s.rollNo,
        studentName: s.name,
        cohort: s.cohort,
        status: getEffectiveStatus(s),
        remarks: draftRemarks[s.id],
      })),
      date: selectedDate,
      period: selectedPeriod,
      subject: selectedSubject,
      markedBy: actorName,
      mode: selectedPeriod === 'Daily Roll' ? 'DAILY' : 'PERIOD_WISE',
      lockSession,
    });
    setToast(
      `Saved ${visibleStudents.length} student attendance records (${selectedDate} • ${selectedPeriod})${
        lockSession ? ' & Locked' : ''
      }. Synced live with Student & Parent Portals.`
    );
  };

  const handleExportCsv = () => {
    const header = ['RollNo', 'StudentName', 'Cohort', 'TotalSessions', 'Present', 'Late', 'HalfDay', 'Excused', 'Absent', 'AttendancePct', 'Alert'];
    const lines = studentSummaries.map(({ student, summary }) =>
      [
        student.rollNo,
        `"${student.name}"`,
        `"${student.cohort}"`,
        summary.totalSessions,
        summary.presentCount,
        summary.lateCount,
        summary.halfDayCount,
        summary.excusedCount,
        summary.absentCount,
        `${summary.attendancePct}%`,
        summary.isShortAttendance ? 'SHORTAGE_<75%' : 'OK',
      ].join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-attendance-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* KPI BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-ink-muted">Roster Strength</div>
          <div className="text-2xl font-bold text-ink-primary mt-1">{sessionStats.total}</div>
          <div className="text-[11px] text-ink-secondary">{isResidential ? 'Residential & Day' : 'Enrolled Students'}</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-emerald-700">Present</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{sessionStats.p}</div>
          <div className="text-[11px] text-ink-muted">In Class</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-amber-700">Late Arrivals</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{sessionStats.l}</div>
          <div className="text-[11px] text-ink-muted">Tardy Alert</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-sky-700">Excused / Hostel</div>
          <div className="text-2xl font-bold text-sky-600 mt-1">{sessionStats.e}</div>
          <div className="text-[11px] text-ink-muted">Approved Leave</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-rose-700">Absent</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{sessionStats.a}</div>
          <div className="text-[11px] text-ink-muted">SMS Trigger Eligible</div>
        </div>
        <div className="bg-surface-card border border-line rounded-2xl p-3.5 shadow-card">
          <div className="text-[11px] font-bold uppercase text-rose-700">&lt;75% Short Alerts</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{shortAttendanceStudents.length}</div>
          <div className="text-[11px] text-ink-muted">Parent Notice Needed</div>
        </div>
      </div>

      {/* SHORTAGE WARNING BANNER */}
      {shortAttendanceStudents.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>Short-Attendance Alert (&lt;75% Threshold):</strong>{' '}
              {shortAttendanceStudents
                .map((s) => `${s.student.name} (${s.summary.attendancePct}%)`)
                .join(', ')}
            </span>
          </div>
          <span className="text-[11px] font-mono text-rose-700 font-bold">
            Visible in Student & Parent Portals
          </span>
        </div>
      )}

      {/* SUB-TABS */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-card border border-line rounded-2xl p-2 shadow-card">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'register', label: 'Daily & Period-Wise Register', icon: CalendarCheck },
            { id: 'summary', label: 'Cumulative Attendance % & Alerts', icon: Users },
            {
              id: 'leaves',
              label: `Student & Parent Leave Queue (${studentLeaves.filter((l) => l.status === 'PENDING').length})`,
              icon: AlertTriangle,
            },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as StudentSubTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  subTab === t.id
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

        <button
          onClick={handleExportCsv}
          className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-line border border-line text-xs font-bold flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Export Register CSV
        </button>
      </div>

      {toast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toast}</span>
          </div>
          <button onClick={() => setToast(null)} className="underline text-[11px]">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: DAILY & PERIOD ATTENDANCE */}
      {subTab === 'register' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedCohort}
                onChange={(e) => setSelectedCohort(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold"
              >
                <option value="ALL">All Classes / Batches ({directoryStudents.length})</option>
                {cohorts.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono font-bold"
              />

              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold"
              >
                {PERIODS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold"
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    Subject: {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isResidential && (
                <button
                  onClick={() => {
                    const count = syncHostelApprovedLeavesToAttendance(
                      selectedDate,
                      actorName
                    );
                    setToast(
                      `Synced ${count} hostellers currently ON_LEAVE / OUTSIDE_CAMPUS as Excused (E) on ${selectedDate}.`
                    );
                  }}
                  className="px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 font-bold flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Hostel Gate Passes
                </button>
              )}
              <button
                onClick={handleMarkAllPresent}
                className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-line border border-line font-bold"
              >
                Mark All Present
              </button>
              <button
                onClick={() => handleSaveRegister(false)}
                className="px-3.5 py-1.5 rounded-xl bg-primary text-white font-bold shadow-xs"
              >
                Save Roll
              </button>
              <button
                onClick={() => handleSaveRegister(true)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-bold flex items-center gap-1"
              >
                <Lock className="w-3 h-3" /> Lock Register
              </button>
            </div>
          </div>

          {sessionLocked && (
            <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
              <Lock className="w-3.5 h-3.5" />
              <span>This session has locked entries for {selectedDate} ({selectedPeriod}).</span>
            </div>
          )}

          <div className="divide-y divide-line">
            {visibleStudents.map((stu) => {
              const status = getEffectiveStatus(stu);
              const overall = calculateStudentAttendanceSummary(
                studentAttendance.filter((a) => a.studentId === stu.id)
              );
              return (
                <div key={stu.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-ink-muted w-24 shrink-0">{stu.rollNo}</span>
                    <div>
                      <div className="text-xs font-bold text-ink-primary flex items-center gap-2">
                        <span>{stu.name}</span>
                        {stu.isHosteller && (
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-primary text-[10px] font-bold">
                            Hosteller
                          </span>
                        )}
                        {stu.movementStatus === 'ON_LEAVE' && (
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-bold">
                            Gate Pass Leave
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            overall.isShortAttendance
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {overall.attendancePct}% Overall
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {stu.cohort} &bull; Parent: {stu.parentName} ({stu.parentPhone})
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={draftRemarks[stu.id] || ''}
                      onChange={(e) => setDraftRemarks((p) => ({ ...p, [stu.id]: e.target.value }))}
                      placeholder="Optional remark..."
                      className="px-2.5 py-1 rounded-lg border border-line bg-surface-subtle text-[11px] w-36"
                    />
                    <div className="flex items-center gap-1">
                      {(['P', 'L', 'HD', 'E', 'A'] as const).map((code) => (
                        <button
                          key={code}
                          onClick={() => setDraftStatuses((p) => ({ ...p, [stu.id]: code }))}
                          title={CODE_META[code].label}
                          className={`px-2.5 py-1.5 rounded-xl font-bold text-xs transition ${
                            status === code
                              ? CODE_META[code].cls + ' shadow-xs'
                              : 'bg-surface-subtle text-ink-secondary border border-line hover:bg-line/50'
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CUMULATIVE SUMMARY */}
      {subTab === 'summary' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase text-ink-muted bg-surface-subtle/60">
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Cohort</th>
                <th className="py-2.5 px-3 text-right">Sessions</th>
                <th className="py-2.5 px-3 text-right">Present</th>
                <th className="py-2.5 px-3 text-right">Late / HD</th>
                <th className="py-2.5 px-3 text-right">Excused</th>
                <th className="py-2.5 px-3 text-right">Absent</th>
                <th className="py-2.5 px-3 text-right">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {studentSummaries.map(({ student, summary }) => (
                <tr key={student.id} className="hover:bg-surface-subtle/40">
                  <td className="py-3 px-3">
                    <div className="font-bold text-ink-primary">{student.name}</div>
                    <div className="text-[11px] font-mono text-ink-muted">{student.rollNo}</div>
                  </td>
                  <td className="py-3 px-3 text-ink-secondary">{student.cohort}</td>
                  <td className="py-3 px-3 text-right font-mono">{summary.totalSessions}</td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 font-bold">{summary.presentCount}</td>
                  <td className="py-3 px-3 text-right font-mono text-amber-700">
                    {summary.lateCount} / {summary.halfDayCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-sky-700">{summary.excusedCount}</td>
                  <td className="py-3 px-3 text-right font-mono text-rose-700 font-bold">{summary.absentCount}</td>
                  <td className="py-3 px-3 text-right">
                    <span
                      className={`px-2.5 py-1 rounded-full font-mono font-bold text-[11px] ${
                        summary.isShortAttendance
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {summary.attendancePct}% {summary.isShortAttendance ? '(SHORT)' : ''}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: STUDENT & PARENT LEAVE APPROVAL QUEUE */}
      {subTab === 'leaves' && (
        <div className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
          <h3 className="text-sm font-bold text-ink-primary">
            Student & Parent Leave Applications (Auto-marks Excused Attendance on Approval)
          </h3>
          <div className="divide-y divide-line">
            {studentLeaves.map((lv) => (
              <div key={lv.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-primary flex items-center gap-2">
                    <span>{lv.studentName} ({lv.rollNo})</span>
                    <span className="px-2 py-0.5 rounded bg-surface-subtle border border-line text-[10px] font-mono">
                      {lv.leaveType} &bull; By {lv.submittedByRole} ({lv.submittedByName})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        lv.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : lv.status === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {lv.status}
                    </span>
                  </div>
                  <div className="text-ink-secondary mt-0.5">
                    {lv.fromDate} &rarr; {lv.toDate} &bull; &ldquo;{lv.reason}&rdquo;
                  </div>
                </div>
                {lv.status === 'PENDING' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() =>
                        reviewStudentLeaveApplication(lv.id, 'APPROVED', actorName)
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve & Mark Excused
                    </button>
                    <button
                      onClick={() =>
                        reviewStudentLeaveApplication(lv.id, 'REJECTED', actorName)
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
