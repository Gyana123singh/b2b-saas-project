'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calculator,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  History,
  Lock,
  Printer,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { MarksCellStatus } from '@businessos/shared';
import { useExaminationStore } from '../../store/examination-store';
import { mapCampusStudentToCandidate, SEED_EXAM_CANDIDATES } from '../../store/examination-seed';
import { useWebCampusStore } from '../../store/campus-store';
import { SEED_TEACHERS } from '../../store/timetable-seed';

interface Props {
  subView: 'MARKS' | 'CLASS_RESULT';
  onToast: (msg: string, isErr?: boolean) => void;
  lockedActorTeacherId?: string;
  canApproveAndLockMarks?: boolean;
  canPublishResults?: boolean;
}

export function MarksResultSheetPanel({
  subView,
  onToast,
  lockedActorTeacherId,
  canApproveAndLockMarks = true,
  canPublishResults = true,
}: Props) {
  const store = useExaminationStore();
  const campusStudents = useWebCampusStore((s) => s.students);

  const activeExam = useMemo(
    () => store.examinations.find((e) => e.id === store.activeExamId) || store.examinations[0],
    [store.examinations, store.activeExamId]
  );

  // ---------- MARKS ENTRY STATE ----------
  const [selectedSubjectCfgId, setSelectedSubjectCfgId] = useState(activeExam?.subjects[0]?.id || '');
  const [actingAs, setActingAs] = useState<string>(
    lockedActorTeacherId || (canApproveAndLockMarks ? 'ADMIN' : SEED_TEACHERS[0]?.id || 'tch-1')
  );
  const [correctionReason, setCorrectionReason] = useState('Re-evaluation / Scrutiny Update');
  const [bulkCompValue, setBulkCompValue] = useState<number>(0);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // ---------- CLASS RESULT FILTERS ----------
  const [classFilter, setClassFilter] = useState('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [editingRemarkId, setEditingRemarkId] = useState<string | null>(null);
  const [remarkTeacher, setRemarkTeacher] = useState('');
  const [remarkPrincipal, setRemarkPrincipal] = useState('');

  const eligibleCandidates = useMemo(() => {
    if (!activeExam) return SEED_EXAM_CANDIDATES;
    const allCampus = campusStudents.map(mapCampusStudentToCandidate);
    const filtered = allCampus.filter((s) =>
      activeExam.eligibleStudentIds.length > 0
        ? activeExam.eligibleStudentIds.includes(s.id)
        : activeExam.applicableClassIds.includes(s.classId)
    );
    return filtered.length > 0 ? filtered : SEED_EXAM_CANDIDATES.slice(0, 8);
  }, [activeExam, campusStudents]);

  const activeSubjectCfg = useMemo(() => {
    if (!activeExam) return undefined;
    return activeExam.subjects.find((s) => s.id === selectedSubjectCfgId) || activeExam.subjects[0];
  }, [activeExam, selectedSubjectCfgId]);

  const subjectMarks = useMemo(() => {
    if (!activeExam || !activeSubjectCfg) return [];
    return store.marksEntries.filter(
      (m) => m.examId === activeExam.id && (m.subjectConfigId === activeSubjectCfg.id || m.subjectId === activeSubjectCfg.subjectId)
    );
  }, [store.marksEntries, activeExam, activeSubjectCfg]);

  const examCorrectionLogs = useMemo(
    () => store.correctionLogs.filter((l) => l.examId === activeExam?.id),
    [store.correctionLogs, activeExam]
  );

  const actorRole: 'ADMIN' | 'TEACHER' = actingAs === 'ADMIN' ? 'ADMIN' : 'TEACHER';
  const actorTeacher = SEED_TEACHERS.find((t) => t.id === actingAs);
  const actorName = actingAs === 'ADMIN' ? 'College Admin' : actorTeacher?.name || actingAs;

  const commitCell = (
    student: { id: string; name: string; rollNo: string },
    nextCompMarks: Record<string, number>,
    status: MarksCellStatus
  ) => {
    if (!activeExam || !activeSubjectCfg) return;
    const res = store.upsertMarksEntry({
      actorRole,
      actorId: actingAs,
      actorName,
      examId: activeExam.id,
      subjectConfigId: activeSubjectCfg.id,
      studentId: student.id,
      studentName: student.name,
      rollNo: student.rollNo,
      componentMarks: nextCompMarks,
      status,
      correctionReason,
    });
    if (!res.ok) {
      onToast(res.error || 'Failed to save marks', true);
    }
  };

  const handleSpreadsheetKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number,
    compCount: number,
    stuCount: number
  ) => {
    let nextRow = rowIdx;
    let nextCol = colIdx;
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      nextRow = Math.min(stuCount - 1, rowIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nextRow = Math.max(0, rowIdx - 1);
    } else if (e.key === 'ArrowRight') {
      nextCol = Math.min(compCount - 1, colIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      nextCol = Math.max(0, colIdx - 1);
    } else {
      return;
    }
    const target = inputRefs.current[`cell-${nextRow}-${nextCol}`];
    if (target) {
      target.focus();
      target.select();
    }
  };

  // ==========================================
  // VIEW 1: EXCEL-STYLE MARKS ENTRY & APPROVAL
  // ==========================================
  if (subView === 'MARKS') {
    if (!activeExam || !activeSubjectCfg) {
      return <div className="p-6 text-sm text-slate-500">Select or create an examination with subjects first.</div>;
    }

    const approvedCount = subjectMarks.filter((m) => m.approvalStatus === 'APPROVED' || m.approvalStatus === 'LOCKED').length;

    return (
      <div className="space-y-5">
        {/* Top Toolbar: Subject Switcher, Role Access Verification & Bulk Tools */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold text-slate-700">Subject Sheet:</span>
              <select
                value={activeSubjectCfg.id}
                onChange={(e) => setSelectedSubjectCfgId(e.target.value)}
                className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
              >
                {activeExam.subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.subjectName} ({sub.subjectCode}) — Assigned: {sub.teacherName || 'Unassigned'}
                  </option>
                ))}
              </select>
              <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-lg text-[11px] font-bold">
                Max {activeSubjectCfg.maxMarks} | Pass {activeSubjectCfg.passingMarks}
              </span>
            </div>

            {!lockedActorTeacherId && canApproveAndLockMarks && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500">RBAC Acting Identity:</span>
                <select
                  value={actingAs}
                  onChange={(e) => setActingAs(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                >
                  <option value="ADMIN">College Admin / Exam Controller (Full Access)</option>
                  {SEED_TEACHERS.map((t) => (
                    <option key={t.id} value={t.id}>
                      Teacher: {t.name} ({t.specialization.split('&')[0].trim()})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                placeholder="Audit reason for post-save edits..."
                className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl w-64"
              />
              <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2 py-1">
                <span className="text-[11px] font-bold text-slate-500">Fill 1st Comp:</span>
                <input
                  type="number"
                  value={bulkCompValue}
                  onChange={(e) => setBulkCompValue(Number(e.target.value))}
                  className="w-14 px-1.5 py-0.5 text-xs border border-slate-200 rounded font-bold"
                />
                <button
                  onClick={() => {
                    const firstCompKey = activeSubjectCfg.components[0]?.key || 'THEORY';
                    let blocked = 0;
                    eligibleCandidates.forEach((stu) => {
                      const prev = subjectMarks.find((m) => m.studentId === stu.id);
                      const nextMap = { ...(prev?.componentMarks || {}), [firstCompKey]: bulkCompValue };
                      const res = store.upsertMarksEntry({
                        actorRole,
                        actorId: actingAs,
                        actorName,
                        examId: activeExam.id,
                        subjectConfigId: activeSubjectCfg.id,
                        studentId: stu.id,
                        studentName: stu.name,
                        rollNo: stu.rollNo,
                        componentMarks: nextMap,
                        status: 'ENTERED',
                        correctionReason: 'Bulk fill spreadsheet operation',
                      });
                      if (!res.ok) blocked++;
                    });
                    if (blocked > 0) onToast(`Blocked ${blocked} rows due to subject permission or range validation.`, true);
                    else onToast(`Bulk filled ${firstCompKey}=${bulkCompValue} across ${eligibleCandidates.length} students.`);
                  }}
                  className="px-2 py-0.5 text-[11px] font-bold bg-indigo-50 text-indigo-700 rounded hover:bg-indigo-100"
                >
                  Apply All
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  store.reviewSubjectMarks({ examId: activeExam.id, subjectId: activeSubjectCfg.subjectId, approvalStatus: 'SUBMITTED' });
                  onToast(`${activeSubjectCfg.subjectName} marks submitted for Admin verification.`);
                }}
                className="px-3 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-xl flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Submit Sheet
              </button>
              {actorRole === 'ADMIN' && canApproveAndLockMarks && (
                <>
                  <button
                    onClick={() => {
                      store.reviewSubjectMarks({ examId: activeExam.id, subjectId: activeSubjectCfg.subjectId, approvalStatus: 'APPROVED' });
                      onToast(`${activeSubjectCfg.subjectName} marks APPROVED (${approvedCount} -> ${eligibleCandidates.length}).`);
                    }}
                    className="px-3 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-xl flex items-center gap-1"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    onClick={() => {
                      store.reviewSubjectMarks({
                        examId: activeExam.id,
                        subjectId: activeSubjectCfg.subjectId,
                        approvalStatus: 'REJECTED',
                        rejectionReason: 'Recheck moderation requested by Controller',
                      });
                      onToast(`${activeSubjectCfg.subjectName} returned to teacher for correction.`, true);
                    }}
                    className="px-3 py-1.5 text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 rounded-xl flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    onClick={() => {
                      store.reviewSubjectMarks({ examId: activeExam.id, subjectId: activeSubjectCfg.subjectId, approvalStatus: 'LOCKED' });
                      onToast(`${activeSubjectCfg.subjectName} marks sheet LOCKED.`);
                    }}
                    className="px-3 py-1.5 text-xs font-bold bg-slate-800 text-white rounded-xl flex items-center gap-1"
                  >
                    <Lock className="w-3.5 h-3.5" /> Lock
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Excel-Like Grid */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-100 border-b border-slate-200 text-[11px] uppercase text-slate-600 font-bold">
              <tr>
                <th className="px-3 py-2.5 border-r border-slate-200">Roll No</th>
                <th className="px-3 py-2.5 border-r border-slate-200">Student Name</th>
                {activeSubjectCfg.components.map((comp) => (
                  <th key={comp.key} className="px-3 py-2.5 border-r border-slate-200 text-center">
                    <div>{comp.label}</div>
                    <div className="text-[10px] font-mono text-indigo-600">Max {comp.maxMarks} (Min {comp.passingMarks})</div>
                  </th>
                ))}
                <th className="px-3 py-2.5 border-r border-slate-200 text-center">Total / {activeSubjectCfg.maxMarks}</th>
                <th className="px-3 py-2.5 border-r border-slate-200">Status</th>
                <th className="px-3 py-2.5">Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {eligibleCandidates.map((stu, rIdx) => {
                const entry = subjectMarks.find((m) => m.studentId === stu.id);
                const compMap = entry?.componentMarks || {};
                const status = entry?.status || 'PENDING';
                const approval = entry?.approvalStatus || 'DRAFT';
                const obtained = entry?.obtainedTotal ?? Object.values(compMap).reduce((a, b) => a + b, 0);
                const isPassing = status === 'EXEMPTED' || (status !== 'ABSENT' && obtained >= activeSubjectCfg.passingMarks);

                return (
                  <tr key={stu.id} className="hover:bg-indigo-50/30">
                    <td className="px-3 py-2 font-mono text-xs font-bold text-slate-700 border-r border-slate-200">{stu.rollNo}</td>
                    <td className="px-3 py-2 font-bold text-slate-900 border-r border-slate-200">{stu.name}</td>
                    {activeSubjectCfg.components.map((comp, cIdx) => (
                      <td key={comp.key} className="p-1 border-r border-slate-200 text-center">
                        <input
                          ref={(el) => {
                            inputRefs.current[`cell-${rIdx}-${cIdx}`] = el;
                          }}
                          type="number"
                          min={0}
                          max={comp.maxMarks}
                          step={store.settings.allowDecimalMarks ? '0.5' : '1'}
                          disabled={status === 'ABSENT' || status === 'EXEMPTED'}
                          value={compMap[comp.key] ?? 0}
                          onChange={(e) => {
                            const num = Number(e.target.value);
                            commitCell(stu, { ...compMap, [comp.key]: num }, 'ENTERED');
                          }}
                          onKeyDown={(e) =>
                            handleSpreadsheetKeyDown(e, rIdx, cIdx, activeSubjectCfg.components.length, eligibleCandidates.length)
                          }
                          className="w-20 text-center px-2 py-1 text-xs font-bold border border-transparent focus:border-indigo-500 focus:bg-white rounded bg-slate-50/70 disabled:opacity-40"
                        />
                      </td>
                    ))}
                    <td className={`px-3 py-2 text-center font-black border-r border-slate-200 ${isPassing ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {status === 'ABSENT' ? 'ABS' : status === 'EXEMPTED' ? 'EX' : obtained}
                    </td>
                    <td className="px-2 py-1.5 border-r border-slate-200">
                      <select
                        value={status}
                        onChange={(e) => commitCell(stu, compMap, e.target.value as MarksCellStatus)}
                        className="px-2 py-1 text-xs font-bold border border-slate-200 rounded-lg bg-white"
                      >
                        {(['PENDING', 'ENTERED', 'ABSENT', 'EXEMPTED', 'WITHHELD', 'MALPRACTICE', 'NOT_APPLICABLE'] as MarksCellStatus[]).map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          approval === 'LOCKED'
                            ? 'bg-slate-800 text-white'
                            : approval === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : approval === 'REJECTED'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {approval}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Immutable Correction Audit Log */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600" /> Immutable Marks Correction Audit Log ({examCorrectionLogs.length})
          </div>
          {examCorrectionLogs.length === 0 ? (
            <div className="text-xs text-slate-400">No post-submission edits logged yet.</div>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {examCorrectionLogs.map((l) => (
                <div key={l.id} className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap justify-between gap-2">
                  <span>
                    <strong className="text-slate-900">{l.studentName}</strong> ({l.subjectName}):{' '}
                    <span className="text-rose-600 font-mono">{l.previousTotal}</span> →{' '}
                    <span className="text-emerald-700 font-mono font-bold">{l.newTotal}</span> —{' '}
                    <em className="text-slate-600">&ldquo;{l.reason}&rdquo;</em>
                  </span>
                  <span className="text-[11px] text-slate-400">{l.changedBy} • {new Date(l.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: CALCULATION & SINGLE-PAGE CLASS RESULT SHEET
  // ==========================================
  if (!activeExam) {
    return <div className="p-6 text-sm text-slate-500">Select an examination first.</div>;
  }

  const examResults = store.results
    .filter((r) => r.examId === activeExam.id)
    .filter((r) => (classFilter === 'ALL' ? true : r.classId === classFilter))
    .filter((r) => (sectionFilter === 'ALL' ? true : r.sectionId === sectionFilter))
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  const passCount = examResults.filter((r) => r.overallResult === 'PASS').length;
  const avgPct = examResults.length ? (examResults.reduce((a, b) => a + b.overallPercentage, 0) / examResults.length).toFixed(1) : '0.0';
  const highPct = examResults.length ? Math.max(...examResults.map((r) => r.overallPercentage)).toFixed(1) : '0.0';
  const lowPct = examResults.length ? Math.min(...examResults.map((r) => r.overallPercentage)).toFixed(1) : '0.0';

  const exportClassSheetCsv = () => {
    const subHeaders = activeExam.subjects.map((s) => s.subjectCode).join(',');
    const rows = examResults.map(
      (r) =>
        `${r.rollNo},"${r.studentName}",${r.className},${r.sectionId},${activeExam.subjects
          .map((s) => r.subjectResults.find((x) => x.subjectId === s.subjectId)?.obtainedMarks ?? '-')
          .join(',')},${r.totalObtained},${r.totalMax},${r.overallPercentage}%,${r.overallGrade},${r.overallResult},${r.rank || '-'}`
    );
    const csv = [`RollNo,Student,Class,Section,${subHeaders},TotalObt,TotalMax,Percentage,Grade,Result,Rank`, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `class-result-sheet-${activeExam.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Exported Single-Page Class-Wise Result Sheet CSV.');
  };

  return (
    <div className="space-y-5">
      {/* Control Strip */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Calculator className="w-4 h-4 text-indigo-600" />
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold">
            <option value="ALL">All Applicable Classes</option>
            {activeExam.applicableClassIds.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-bold">
            <option value="ALL">All Sections</option>
            <option value="A">Section A</option>
            <option value="B">Section B</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canPublishResults && (
            <>
              <button
                onClick={() => {
                  const res = store.calculateResultsForExam(activeExam.id, eligibleCandidates);
                  if (!res.ok) onToast(res.error || 'Result calculation blocked.', true);
                  else onToast(`Calculated results for ${res.count} students using configured calculation & grading rules.`);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
              >
                <Calculator className="w-3.5 h-3.5" /> Calculate / Recalculate Results
              </button>
              <button
                onClick={() => {
                  const res = store.publishResultsForExam(activeExam.id, 'Principal Office');
                  if (!res.ok) onToast(res.error || 'Publish failed', true);
                  else onToast(`Published ${res.count} results + Report Cards! Historical policy snapshot locked.`);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
              >
                <Award className="w-3.5 h-3.5" /> Approve & Publish Results
              </button>
            </>
          )}
          <button onClick={exportClassSheetCsv} className="px-3 py-2 bg-white border border-slate-200 text-xs font-bold rounded-xl flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button onClick={() => window.print()} className="px-3 py-2 bg-white border border-slate-200 text-xs font-bold rounded-xl flex items-center gap-1">
            <Printer className="w-3.5 h-3.5" /> Print Sheet
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-[11px] font-bold text-slate-500">Evaluated Students</div>
          <div className="text-xl font-black text-slate-900">{examResults.length}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <div className="text-[11px] font-bold text-emerald-700">Pass Percentage</div>
          <div className="text-xl font-black text-emerald-900">
            {examResults.length ? ((passCount / examResults.length) * 100).toFixed(1) : '0.0'}% ({passCount}/{examResults.length})
          </div>
        </div>
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3">
          <div className="text-[11px] font-bold text-indigo-700">Class Average</div>
          <div className="text-xl font-black text-indigo-900">{avgPct}%</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-[11px] font-bold text-slate-500">Highest Score</div>
          <div className="text-xl font-black text-slate-900">{highPct}%</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="text-[11px] font-bold text-slate-500">Lowest Score</div>
          <div className="text-xl font-black text-slate-900">{lowPct}%</div>
        </div>
      </div>

      {/* Single-Page Class-Wise Consolidation Table */}
      {examResults.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center text-xs font-semibold text-amber-800">
          <AlertTriangle className="w-5 h-5 mx-auto mb-2" />
          No calculated results for this exam yet. Approve subject marks and click &ldquo;Calculate / Recalculate Results&rdquo;.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-800 text-white text-[11px] uppercase">
              <tr>
                <th className="px-3 py-3 border-r border-slate-700">Roll No</th>
                <th className="px-3 py-3 border-r border-slate-700">Student Name</th>
                {activeExam.subjects.map((sub) => (
                  <th key={sub.id} className="px-3 py-3 border-r border-slate-700 text-center">
                    <div>{sub.subjectCode}</div>
                    <div className="text-[10px] font-normal text-slate-300">/{sub.maxMarks}</div>
                  </th>
                ))}
                <th className="px-3 py-3 border-r border-slate-700 text-center">Total</th>
                <th className="px-3 py-3 border-r border-slate-700 text-center">%</th>
                <th className="px-3 py-3 border-r border-slate-700 text-center">Grade</th>
                <th className="px-3 py-3 border-r border-slate-700 text-center">Result</th>
                <th className="px-3 py-3 text-center">Rank & Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {examResults.map((res) => (
                <tr key={res.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-mono font-bold text-slate-700 border-r border-slate-200">{res.rollNo}</td>
                  <td className="px-3 py-2.5 font-bold text-slate-900 border-r border-slate-200">{res.studentName}</td>
                  {activeExam.subjects.map((sub) => {
                    const sr = res.subjectResults.find((x) => x.subjectId === sub.subjectId);
                    return (
                      <td
                        key={sub.id}
                        className={`px-3 py-2.5 text-center border-r border-slate-200 ${
                          sr && !sr.isPass ? 'bg-rose-50 text-rose-700 font-black' : 'text-slate-800'
                        }`}
                      >
                        {sr?.status === 'ABSENT' ? (
                          <span className="font-bold text-amber-700">ABS</span>
                        ) : sr?.status === 'EXEMPTED' ? (
                          <span className="font-bold text-slate-400">EX</span>
                        ) : (
                          <div>
                            <div className="font-bold">{sr?.obtainedMarks ?? '—'}</div>
                            <div className="text-[10px] text-slate-400">{sr?.grade}</div>
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2.5 text-center font-black border-r border-slate-200">
                    {res.totalObtained} / {res.totalMax}
                  </td>
                  <td className="px-3 py-2.5 text-center font-black text-indigo-700 border-r border-slate-200">
                    {res.overallPercentage.toFixed(1)}%
                  </td>
                  <td className="px-3 py-2.5 text-center font-black border-r border-slate-200">{res.overallGrade}</td>
                  <td className="px-3 py-2.5 text-center border-r border-slate-200">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        res.overallResult === 'PASS'
                          ? 'bg-emerald-100 text-emerald-700'
                          : res.overallResult === 'ABSENT'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {res.overallResult}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <div className="font-bold text-slate-900">{res.rank ? `#${res.rank}` : '—'}</div>
                    <button
                      onClick={() => {
                        setEditingRemarkId(res.id);
                        setRemarkTeacher(res.teacherRemarks);
                        setRemarkPrincipal(res.principalRemarks);
                      }}
                      className="text-[10px] font-bold text-indigo-600 hover:underline"
                    >
                      Edit Remarks
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingRemarkId && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3">
          <div className="text-xs font-bold text-indigo-950">Update Student Remarks on Report Card</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input value={remarkTeacher} onChange={(e) => setRemarkTeacher(e.target.value)} placeholder="Teacher Remarks" className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
            <input value={remarkPrincipal} onChange={(e) => setRemarkPrincipal(e.target.value)} placeholder="Principal Remarks" className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                store.updateStudentRemarks(editingRemarkId, remarkTeacher, remarkPrincipal);
                setEditingRemarkId(null);
                onToast('Saved teacher & principal remarks.');
              }}
              className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-xl"
            >
              Save Remarks
            </button>
            <button onClick={() => setEditingRemarkId(null)} className="px-4 py-1.5 bg-white border border-slate-200 text-xs font-bold rounded-xl">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
