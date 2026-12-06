'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileSpreadsheet,
  FileText,
  Grid3X3,
  Pencil,
  PlusCircle,
  Settings,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useExaminationStore } from '@/store/examination-store';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';
import { useAuthStore } from '@/store/auth-store';
import { SEED_CLASSES } from '@/store/timetable-seed';
import { resolveExamRolePolicy, type ExamTabId } from '@/lib/exam-role-access';
import { computeRoomPhysicalCapacity } from '@businessos/shared';
import { ExamSetupSchedulePanel } from '@/components/examination/ExamSetupSchedulePanel';
import { RoomsSeatingInvigilationPanel } from '@/components/examination/RoomsSeatingInvigilationPanel';
import { MarksResultSheetPanel } from '@/components/examination/MarksResultSheetPanel';
import { ReportCardsAnalyticsSettingsPanel } from '@/components/examination/ReportCardsAnalyticsSettingsPanel';
import { SeatingPlannerHub } from '@/components/examination/seating/SeatingPlannerHub';

type ExamTab = ExamTabId;

export default function ExaminationsPage() {
  const store = useExaminationStore();
  const seatingStore = useSeatingPlannerStore();
  const { activeMembership, previewRoleId } = useAuthStore();
  const examPolicy = useMemo(
    () =>
      resolveExamRolePolicy({
        baseRole: activeMembership?.role,
        previewRoleId,
        roleTitle: activeMembership?.title,
      }),
    [activeMembership?.role, activeMembership?.title, previewRoleId]
  );
  const [activeTab, setActiveTab] = useState<ExamTab>('EXAMS');
  const [selectedDetailExamId, setSelectedDetailExamId] = useState<string | null>(null);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editYear, setEditYear] = useState('');
  const [editTerm, setEditTerm] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editPublishDate, setEditPublishDate] = useState('');
  const [editStatus, setEditStatus] = useState<'DRAFT' | 'SCHEDULED' | 'EVALUATION' | 'PUBLISHED'>('DRAFT');
  const [editInstructions, setEditInstructions] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [streamFilter, setStreamFilter] = useState<string>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [toast, setToast] = useState<{ msg: string; isErr?: boolean } | null>(null);

  const showToast = (msg: string, isErr = false) => {
    setToast({ msg, isErr });
    setTimeout(() => setToast(null), 5000);
  };

  const roleVisibleExams = useMemo(() => {
    return store.examinations.filter((e) =>
      examPolicy.canViewUnpublishedResults
        ? true
        : e.status === 'PUBLISHED' || e.resultStatus === 'PUBLISHED' || e.timetableStatus === 'PUBLISHED'
    );
  }, [store.examinations, examPolicy.canViewUnpublishedResults]);

  const yearOptions = useMemo(
    () => Array.from(new Set(roleVisibleExams.map((e) => e.academicYear).filter(Boolean))).sort().reverse(),
    [roleVisibleExams]
  );

  const examsAfterYear = useMemo(
    () => roleVisibleExams.filter((e) => (yearFilter === 'ALL' ? true : e.academicYear === yearFilter)),
    [roleVisibleExams, yearFilter]
  );

  const typeOptions = useMemo(
    () => Array.from(new Set(examsAfterYear.map((e) => e.examTypeName).filter(Boolean))).sort(),
    [examsAfterYear]
  );

  const examsAfterType = useMemo(
    () => examsAfterYear.filter((e) => (typeFilter === 'ALL' ? true : e.examTypeName === typeFilter)),
    [examsAfterYear, typeFilter]
  );

  const streamOptions = useMemo(
    () => Array.from(new Set(examsAfterType.flatMap((e) => e.applicableStreams || []))).sort(),
    [examsAfterType]
  );

  const examsAfterStream = useMemo(
    () =>
      examsAfterType.filter((e) =>
        streamFilter === 'ALL' ? true : (e.applicableStreams || []).includes(streamFilter)
      ),
    [examsAfterType, streamFilter]
  );

  const classOptions = useMemo(() => {
    const ids = Array.from(new Set(examsAfterStream.flatMap((e) => e.applicableClassIds || [])));
    return ids.map((id) => ({
      id,
      name: SEED_CLASSES.find((c) => c.id === id)?.name || id,
    }));
  }, [examsAfterStream]);

  const filteredExams = useMemo(() => {
    return examsAfterStream
      .filter((e) =>
        classFilter === 'ALL' ? true : (e.applicableClassIds || []).includes(classFilter)
      )
      .filter((e) => (statusFilter === 'ALL' ? true : e.status === statusFilter));
  }, [examsAfterStream, classFilter, statusFilter]);

  const activeExam = useMemo(
    () => store.examinations.find((e) => e.id === store.activeExamId) || store.examinations[0],
    [store.examinations, store.activeExamId]
  );

  // 13 KPI Computations (matching comprehensive Examination Command spec)
  const kpis = useMemo(() => {
    const examId = activeExam?.id;
    const examSeats = store.seatingAllocations.filter((a) => a.examId === examId);
    const examMarks = store.marksEntries.filter((m) => m.examId === examId);
    const examResults = store.results.filter((r) => r.examId === examId);
    const examDuties = store.invigilatorAssignments.filter((d) => d.examId === examId);
    const activeRooms = seatingStore.rooms.filter((r) => r.status === 'ACTIVE');
    const totalSeatsCap = activeRooms.reduce((a, b) => a + computeRoomPhysicalCapacity(b).activeSeats, 0);
    const physSeated = seatingStore.allocations.filter((a) => a.seatingPlanId === seatingStore.activePlanId).length;
    const passed = examResults.filter((r) => r.overallResult === 'PASS').length;
    const passRate = examResults.length ? ((passed / examResults.length) * 100).toFixed(0) : '0';

    return [
      { label: 'Total Examinations', value: filteredExams.length, tab: 'EXAMS' as ExamTab, tone: 'text-slate-900' },
      { label: 'Papers Scheduled', value: activeExam?.subjects.length || 0, tab: 'TIMETABLE' as ExamTab, tone: 'text-indigo-700' },
      { label: 'Physical Exam Rooms', value: activeRooms.length, tab: 'SEATING_PLANNER' as ExamTab, tone: 'text-slate-900' },
      { label: 'Active Table Seats', value: totalSeatsCap, tab: 'SEATING_PLANNER' as ExamTab, tone: 'text-slate-900' },
      { label: 'Physical Seated Students', value: physSeated || examSeats.length, tab: 'SEATING_PLANNER' as ExamTab, tone: 'text-emerald-700' },
      { label: 'Invigilation Duties', value: examDuties.length, tab: 'INVIGILATION' as ExamTab, tone: 'text-indigo-700' },
      { label: 'Approved Marks Rows', value: examMarks.filter((m) => m.approvalStatus === 'APPROVED' || m.approvalStatus === 'LOCKED').length, tab: 'MARKS' as ExamTab, tone: 'text-emerald-700' },
      { label: 'Pending Approvals', value: examMarks.filter((m) => m.approvalStatus !== 'APPROVED' && m.approvalStatus !== 'LOCKED').length, tab: 'MARKS' as ExamTab, tone: 'text-amber-600' },
      { label: 'Correction Logs', value: store.correctionLogs.filter((l) => l.examId === examId).length, tab: 'MARKS' as ExamTab, tone: 'text-slate-700' },
      { label: 'Calculated Results', value: examResults.length, tab: 'CLASS_RESULT' as ExamTab, tone: 'text-indigo-700' },
      { label: 'Class Pass Rate', value: `${passRate}%`, tab: 'ANALYTICS' as ExamTab, tone: 'text-emerald-700' },
      { label: 'Published Cards', value: store.generatedReportCards.filter((c) => c.examId === examId).length, tab: 'REPORT_CARDS' as ExamTab, tone: 'text-indigo-700' },
      { label: 'Grading Scales', value: store.gradingSchemes.filter((g) => g.active).length, tab: 'SETTINGS' as ExamTab, tone: 'text-slate-700' },
    ];
  }, [activeExam, store]);

  const navTabs: { id: ExamTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'EXAMS', label: 'Examinations', icon: BookOpen },
    { id: 'CREATE', label: '5-Step Create Exam', icon: PlusCircle },
    { id: 'TIMETABLE', label: 'Exam Timetable', icon: Calendar },
    { id: 'SEATING_PLANNER', label: 'Seating Planner (Rooms, Tables & Slips)', icon: Grid3X3 },
    { id: 'INVIGILATION', label: 'Invigilators', icon: UserCheck },
    { id: 'ATTENDANCE', label: 'Hall Attendance', icon: ClipboardCheck },
    { id: 'MARKS', label: 'Marks Entry (Excel)', icon: FileSpreadsheet },
    { id: 'CLASS_RESULT', label: 'Class Result Sheet', icon: Award },
    { id: 'REPORT_CARDS', label: 'Report Cards', icon: FileText },
    { id: 'ANALYTICS', label: 'Analytics', icon: BarChart3 },
    { id: 'SETTINGS', label: 'Grading & Settings', icon: Settings },
  ];

  const visibleNavTabs = useMemo(
    () => navTabs.filter((t) => examPolicy.allowedTabs.includes(t.id)),
    [examPolicy.allowedTabs]
  );

  const visibleKpis = useMemo(
    () => kpis.filter((k) => examPolicy.allowedTabs.includes(k.tab)),
    [kpis, examPolicy.allowedTabs]
  );

  useEffect(() => {
    if (!examPolicy.allowedTabs.includes(activeTab)) {
      setActiveTab(examPolicy.allowedTabs[0] || 'TIMETABLE');
    }
  }, [examPolicy.allowedTabs, activeTab]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-indigo-600">
              Academic Management • Residential College ERP
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              Role Scope: {examPolicy.roleLabel} ({visibleNavTabs.length} Tabs)
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-0.5">
            Examination Management, Seating, Marks & Report Card Command
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure exam cycles, auto-seat halls, prevent invigilator clashes, enter component marks, publish locked results & printable report cards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
          >
            <option value="ALL">All Exam Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="EVALUATION">Evaluation</option>
            <option value="PUBLISHED">Published</option>
          </select>

          <select
            value={activeExam?.id || ''}
            onChange={(e) => store.setActiveExamId(e.target.value)}
            className="px-3 py-2 text-xs font-bold bg-indigo-50 text-indigo-900 border border-indigo-200 rounded-xl"
          >
            {filteredExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} [{ex.status}]
              </option>
            ))}
          </select>

          <Link
            href="/results"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl"
          >
            Published Result Registry
          </Link>
        </div>
      </div>

      {toast && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            toast.isErr
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Interactive Clickable KPI Tiles (Filtered by Active Role) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 print:hidden">
        {visibleKpis.slice(0, 7).map((k) => (
          <button
            key={k.label}
            onClick={() => setActiveTab(k.tab)}
            className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-3 text-left transition"
          >
            <div className="text-[10px] font-bold uppercase text-slate-500 truncate">{k.label}</div>
            <div className={`text-lg font-black mt-0.5 ${k.tone}`}>{k.value}</div>
          </button>
        ))}
      </div>
      {visibleKpis.length > 7 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 print:hidden">
          {visibleKpis.slice(7).map((k) => (
            <button
              key={k.label}
              onClick={() => setActiveTab(k.tab)}
              className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-3 text-left transition"
            >
              <div className="text-[10px] font-bold uppercase text-slate-500 truncate">{k.label}</div>
              <div className={`text-lg font-black mt-0.5 ${k.tone}`}>{k.value}</div>
            </button>
          ))}
        </div>
      )}

      {/* Submodule Pill Switcher (Role-Based Visibility) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-wrap gap-1.5 print:hidden">
        {visibleNavTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                active ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Submodule Workspace */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs print:border-0 print:p-0 print:shadow-none">
        {activeTab === 'EXAMS' && (() => {
          const detailExam = selectedDetailExamId
            ? store.examinations.find((e) => e.id === selectedDetailExamId)
            : null;

          if (detailExam) {
            const examDuties = store.invigilatorAssignments.filter((d) => d.examId === detailExam.id);
            const examSeats = store.seatingAllocations.filter((a) => a.examId === detailExam.id);
            const examResults = store.results.filter((r) => r.examId === detailExam.id);
            const examCards = store.generatedReportCards.filter((c) => c.examId === detailExam.id);

            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedDetailExamId(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>All Examinations</span>
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-black text-slate-900">{detailExam.name}</h2>
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 text-[11px] font-mono font-bold">
                          {detailExam.code}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            detailExam.status === 'PUBLISHED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : detailExam.status === 'SCHEDULED'
                                ? 'bg-blue-100 text-blue-700'
                                : detailExam.status === 'EVALUATION'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {detailExam.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {detailExam.examTypeName} • {detailExam.academicYear} ({detailExam.termOrSemester}) • Timetable: {detailExam.timetableStatus} • Results: {detailExam.resultStatus}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {examPolicy.allowedTabs.includes('TIMETABLE') && (
                      <button
                        type="button"
                        onClick={() => {
                          store.setActiveExamId(detailExam.id);
                          setActiveTab('TIMETABLE');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold"
                      >
                        Exam Timetable
                      </button>
                    )}
                    {examPolicy.allowedTabs.includes('MARKS') && (
                      <button
                        type="button"
                        onClick={() => {
                          store.setActiveExamId(detailExam.id);
                          setActiveTab('MARKS');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
                      >
                        Marks Entry
                      </button>
                    )}
                    {examPolicy.allowedTabs.includes('CLASS_RESULT') && (
                      <button
                        type="button"
                        onClick={() => {
                          store.setActiveExamId(detailExam.id);
                          setActiveTab('CLASS_RESULT');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                      >
                        Class Result Sheet
                      </button>
                    )}
                    {examPolicy.allowedTabs.includes('REPORT_CARDS') && (
                      <button
                        type="button"
                        onClick={() => {
                          store.setActiveExamId(detailExam.id);
                          setActiveTab('REPORT_CARDS');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold"
                      >
                        Report Cards ({examCards.length})
                      </button>
                    )}
                  </div>
                </div>

                {/* Key Metadata Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Schedule Window</div>
                    <div className="font-bold text-slate-900 mt-1">
                      {detailExam.startDate} → {detailExam.endDate}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Publish: {detailExam.resultPublishDate || 'TBA'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Streams &amp; Classes</div>
                    <div className="font-bold text-slate-900 mt-1">
                      {detailExam.applicableStreams.join(', ')}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {detailExam.applicableClassIds.join(', ')} (Sec {detailExam.applicableSections.join(', ')})
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Candidates &amp; Seating</div>
                    <div className="font-bold text-slate-900 mt-1">
                      {detailExam.eligibleStudentIds.length} Eligible Students
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {examSeats.length} Seated • {examDuties.length} Invigilator Duties
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Evaluation &amp; Results</div>
                    <div className="font-bold text-slate-900 mt-1">
                      {detailExam.subjects.length} Scheduled Papers
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {examResults.length} Calculated • {examCards.length} Report Cards
                    </div>
                  </div>
                </div>

                {detailExam.instructions && (
                  <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950">
                    <span className="font-bold">Instructions: </span>
                    {detailExam.instructions}
                  </div>
                )}

                {/* Subject Papers Table */}
                {/* Cascading Filters: Year -> Type -> Stream -> Class */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    1. Academic Year
                  </label>
                  <select
                    value={yearFilter}
                    onChange={(e) => {
                      setYearFilter(e.target.value);
                      setTypeFilter('ALL');
                      setStreamFilter('ALL');
                      setClassFilter('ALL');
                    }}
                    className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="ALL">All Years ({yearOptions.length})</option>
                    {yearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    2. Exam Type
                  </label>
                  <select
                    value={typeFilter}
                    onChange={(e) => {
                      setTypeFilter(e.target.value);
                      setStreamFilter('ALL');
                      setClassFilter('ALL');
                    }}
                    className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="ALL">All Exam Types ({typeOptions.length})</option>
                    {typeOptions.map((tp) => (
                      <option key={tp} value={tp}>
                        {tp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    3. Stream
                  </label>
                  <select
                    value={streamFilter}
                    onChange={(e) => {
                      setStreamFilter(e.target.value);
                      setClassFilter('ALL');
                    }}
                    className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="ALL">All Streams ({streamOptions.length})</option>
                    {streamOptions.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    4. Class
                  </label>
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="ALL">All Classes ({classOptions.length})</option>
                    {classOptions.map((cl) => (
                      <option key={cl.id} value={cl.id}>
                        {cl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setYearFilter('ALL');
                      setTypeFilter('ALL');
                      setStreamFilter('ALL');
                      setClassFilter('ALL');
                      setStatusFilter('ALL');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-x-auto">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800 flex items-center justify-between">
                    <span>Subject Papers &amp; Schedule ({detailExam.subjects.length})</span>
                    <span className="text-[11px] text-slate-500">Timetable: {detailExam.timetableStatus}</span>
                  </div>
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50/60 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
                      <tr>
                        <th className="px-4 py-2.5">Subject</th>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Time</th>
                        <th className="px-4 py-2.5">Hall / Room</th>
                        <th className="px-4 py-2.5">Evaluator</th>
                        <th className="px-4 py-2.5">Max / Pass Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailExam.subjects.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-bold text-slate-900">
                            {sub.subjectName}{' '}
                            <span className="font-mono text-slate-400">({sub.subjectCode})</span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">{sub.examDate}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-700">
                            {sub.startTime}–{sub.endTime}
                          </td>
                          <td className="px-4 py-2.5 font-bold text-indigo-700">
                            {sub.roomName || 'TBA'}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">{sub.teacherName || 'TBA'}</td>
                          <td className="px-4 py-2.5 font-bold text-slate-800">
                            {sub.maxMarks} / {sub.passingMarks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Invigilation Duties & Grading Policy Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
                      Invigilation Duties ({examDuties.length})
                    </div>
                    {examDuties.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500">No invigilation duties assigned yet.</div>
                    ) : (
                      <div className="divide-y divide-slate-100 text-xs">
                        {examDuties.map((d) => (
                          <div key={d.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                            <div>
                              <div className="font-bold text-slate-900">
                                {d.subjectName} • Room {d.roomNumber}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {d.examDate} ({d.dutyStartTime}–{d.dutyEndTime})
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-semibold text-indigo-700">{d.mainInvigilatorName}</div>
                              {d.assistantInvigilatorName && (
                                <div className="text-[10px] text-slate-400">+ {d.assistantInvigilatorName}</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="border border-slate-200 rounded-2xl p-4 space-y-2 text-xs bg-slate-50/50">
                    <div className="font-bold text-slate-800">Grading, Policy &amp; Audit Details</div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500 block">Category</span>
                        <span className="font-bold text-slate-900">{detailExam.category}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Grading Scheme</span>
                        <span className="font-bold text-slate-900">
                          {store.gradingSchemes.find((g) => g.id === detailExam.gradingSchemeId)?.name ||
                            detailExam.gradingSchemeId}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Calculation Policy</span>
                        <span className="font-bold text-slate-900">
                          {store.calculationPolicies.find((p) => p.id === detailExam.calculationPolicyId)?.name ||
                            detailExam.calculationPolicyId}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Published / Evaluated</span>
                        <span className="font-bold text-slate-900">
                          {examResults.length} Results • {examCards.length} Cards
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    Created &amp; Published Examinations ({filteredExams.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click on any Examination Name below to view its full schedule, streams, papers, seating, and results.
                  </p>
                </div>
                {examPolicy.allowedTabs.includes('CREATE') && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('CREATE')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Create New Examination</span>
                  </button>
                )}
              </div>

              {/* Cascading Filters: Year -> Type -> Stream -> Class */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    1. Academic Year
                  </label>
                  <select
                    value={yearFilter}
                    onChange={(e) => {
                      setYearFilter(e.target.value);
                      setTypeFilter('ALL');
                      setStreamFilter('ALL');
                      setClassFilter('ALL');
                    }}
                    className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="ALL">All Years ({yearOptions.length})</option>
                    {yearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    2. Exam Type
                  </label>
                  <select
                    value={typeFilter}
                    onChange={(e) => {
                      setTypeFilter(e.target.value);
                      setStreamFilter('ALL');
                      setClassFilter('ALL');
                    }}
                    className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="ALL">All Exam Types ({typeOptions.length})</option>
                    {typeOptions.map((tp) => (
                      <option key={tp} value={tp}>
                        {tp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    3. Stream
                  </label>
                  <select
                    value={streamFilter}
                    onChange={(e) => {
                      setStreamFilter(e.target.value);
                      setClassFilter('ALL');
                    }}
                    className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="ALL">All Streams ({streamOptions.length})</option>
                    {streamOptions.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    4. Class
                  </label>
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="ALL">All Classes ({classOptions.length})</option>
                    {classOptions.map((cl) => (
                      <option key={cl.id} value={cl.id}>
                        {cl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setYearFilter('ALL');
                      setTypeFilter('ALL');
                      setStreamFilter('ALL');
                      setClassFilter('ALL');
                      setStatusFilter('ALL');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-bold">
                    <tr>
                      <th className="px-4 py-3">Examination Name *</th>
                      <th className="px-4 py-3">Type &amp; Term</th>
                      <th className="px-4 py-3">Dates</th>
                      <th className="px-4 py-3">Streams &amp; Classes</th>
                      <th className="px-4 py-3">Papers / Students</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExams.map((ex) => (
                      <tr key={ex.id} className="hover:bg-indigo-50/40 transition">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              store.setActiveExamId(ex.id);
                              setSelectedDetailExamId(ex.id);
                            }}
                            className="text-left group"
                          >
                            <div className="font-bold text-indigo-700 group-hover:underline">
                              {ex.name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">{ex.code}</div>
                          </button>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          <div className="font-semibold">{ex.examTypeName}</div>
                          <div className="text-slate-400">
                            {ex.academicYear} • {ex.termOrSemester}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          <div className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>
                              {ex.startDate} → {ex.endDate}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          <div className="font-semibold">{ex.applicableStreams.join(', ')}</div>
                          <div className="text-[11px] text-slate-400">
                            {ex.applicableClassIds.length} class(es) • Sec {ex.applicableSections.join(', ')}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          <div className="font-bold">{ex.subjects.length} Papers</div>
                          <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            <span>{ex.eligibleStudentIds.length} Students</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              ex.status === 'PUBLISHED'
                                ? 'bg-emerald-100 text-emerald-700'
                                : ex.status === 'SCHEDULED'
                                  ? 'bg-blue-100 text-blue-700'
                                  : ex.status === 'EVALUATION'
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {ex.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                store.setActiveExamId(ex.id);
                                setSelectedDetailExamId(ex.id);
                              }}
                              title="View Full Examination Details"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            {examPolicy.canManageTimetable && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingExamId(ex.id);
                                    setEditName(ex.name);
                                    setEditCode(ex.code);
                                    setEditYear(ex.academicYear);
                                    setEditTerm(ex.termOrSemester);
                                    setEditStartDate(ex.startDate);
                                    setEditEndDate(ex.endDate);
                                    setEditPublishDate(ex.resultPublishDate || '');
                                    setEditStatus(ex.status as any);
                                    setEditInstructions(ex.instructions || '');
                                  }}
                                  title="Edit Examination"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                {confirmDeleteId === ex.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        store.deleteExamination(ex.id);
                                        if (selectedDetailExamId === ex.id) setSelectedDetailExamId(null);
                                        setConfirmDeleteId(null);
                                        showToast(`Deleted examination "${ex.name}".`);
                                      }}
                                      className="px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(ex.id)}
                                    title="Delete Examination"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {editingExamId && (
                <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                  <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <h3 className="text-base font-black text-slate-900">Edit Examination</h3>
                      <button
                        type="button"
                        onClick={() => setEditingExamId(null)}
                        className="p-1 text-slate-400 hover:text-slate-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="sm:col-span-2">
                        <label className="font-bold text-slate-700 block mb-1">Examination Name *</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Exam Code *</label>
                        <input
                          type="text"
                          value={editCode}
                          onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Status</label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as any)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          <option value="DRAFT">DRAFT</option>
                          <option value="SCHEDULED">SCHEDULED</option>
                          <option value="EVALUATION">EVALUATION</option>
                          <option value="PUBLISHED">PUBLISHED</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Academic Year</label>
                        <input
                          type="text"
                          value={editYear}
                          onChange={(e) => setEditYear(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Term / Semester</label>
                        <input
                          type="text"
                          value={editTerm}
                          onChange={(e) => setEditTerm(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Start Date</label>
                        <input
                          type="date"
                          value={editStartDate}
                          onChange={(e) => setEditStartDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">End Date</label>
                        <input
                          type="date"
                          value={editEndDate}
                          onChange={(e) => setEditEndDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="font-bold text-slate-700 block mb-1">Target Result Publish Date</label>
                        <input
                          type="date"
                          value={editPublishDate}
                          onChange={(e) => setEditPublishDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="font-bold text-slate-700 block mb-1">Instructions</label>
                        <textarea
                          rows={2}
                          value={editInstructions}
                          onChange={(e) => setEditInstructions(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setEditingExamId(null)}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editName.trim() || !editCode.trim()) {
                            showToast('Name and Code are required.', true);
                            return;
                          }
                          const res = store.updateExamination(editingExamId, {
                            name: editName.trim(),
                            code: editCode.trim().toUpperCase(),
                            academicYear: editYear,
                            termOrSemester: editTerm,
                            startDate: editStartDate,
                            endDate: editEndDate,
                            resultPublishDate: editPublishDate,
                            status: editStatus,
                            instructions: editInstructions,
                          });
                          if (!res.ok) {
                            showToast(res.error || 'Failed to update examination.', true);
                            return;
                          }
                          setEditingExamId(null);
                          showToast(`Updated examination "${editName.trim()}".`);
                        }}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {(activeTab === 'CREATE' || activeTab === 'TIMETABLE') && (
          <ExamSetupSchedulePanel
            subView={activeTab}
            onToast={showToast}
            canManageTimetable={examPolicy.canManageTimetable}
          />
        )}
        {activeTab === 'SEATING_PLANNER' && <SeatingPlannerHub onToast={showToast} />}
        {(activeTab === 'ROOMS' || activeTab === 'SEATING' || activeTab === 'INVIGILATION' || activeTab === 'ATTENDANCE') && (
          <RoomsSeatingInvigilationPanel
            subView={activeTab}
            onToast={showToast}
            canManageInvigilators={examPolicy.canManageInvigilators}
          />
        )}
        {(activeTab === 'MARKS' || activeTab === 'CLASS_RESULT') && (
          <MarksResultSheetPanel
            subView={activeTab}
            onToast={showToast}
            canApproveAndLockMarks={examPolicy.canApproveAndLockMarks}
            canPublishResults={examPolicy.canPublishResults}
          />
        )}
        {(activeTab === 'REPORT_CARDS' || activeTab === 'ANALYTICS' || activeTab === 'SETTINGS') && (
          <ReportCardsAnalyticsSettingsPanel subView={activeTab} onToast={showToast} />
        )}
      </div>
    </div>
  );
}
