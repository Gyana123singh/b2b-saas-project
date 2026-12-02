'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Grid3X3,
  PlusCircle,
  Settings,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useExaminationStore } from '@/store/examination-store';
import { useSeatingPlannerStore } from '@/store/seating-planner-store';
import { computeRoomPhysicalCapacity } from '@businessos/shared';
import { ExamSetupSchedulePanel } from '@/components/examination/ExamSetupSchedulePanel';
import { RoomsSeatingInvigilationPanel } from '@/components/examination/RoomsSeatingInvigilationPanel';
import { MarksResultSheetPanel } from '@/components/examination/MarksResultSheetPanel';
import { ReportCardsAnalyticsSettingsPanel } from '@/components/examination/ReportCardsAnalyticsSettingsPanel';
import { SeatingPlannerHub } from '@/components/examination/seating/SeatingPlannerHub';

type ExamTab =
  | 'TYPES'
  | 'CREATE'
  | 'TIMETABLE'
  | 'SEATING_PLANNER'
  | 'ROOMS'
  | 'SEATING'
  | 'INVIGILATION'
  | 'ATTENDANCE'
  | 'MARKS'
  | 'CLASS_RESULT'
  | 'REPORT_CARDS'
  | 'ANALYTICS'
  | 'SETTINGS';

export default function ExaminationsPage() {
  const store = useExaminationStore();
  const seatingStore = useSeatingPlannerStore();
  const [activeTab, setActiveTab] = useState<ExamTab>('SEATING_PLANNER');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [toast, setToast] = useState<{ msg: string; isErr?: boolean } | null>(null);

  const showToast = (msg: string, isErr = false) => {
    setToast({ msg, isErr });
    setTimeout(() => setToast(null), 5000);
  };

  const filteredExams = useMemo(() => {
    return store.examinations.filter((e) => (statusFilter === 'ALL' ? true : e.status === statusFilter));
  }, [store.examinations, statusFilter]);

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
      { label: 'Total Examinations', value: store.examinations.length, tab: 'TYPES' as ExamTab, tone: 'text-slate-900' },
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
    { id: 'TYPES', label: 'Exam Types', icon: Sparkles },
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-indigo-600">
            Academic Management • Residential College ERP
          </span>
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

      {/* 13 Interactive Clickable KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {kpis.slice(0, 7).map((k) => (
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
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {kpis.slice(7).map((k) => (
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

      {/* Submodule Pill Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-wrap gap-1.5 print:hidden">
        {navTabs.map((t) => {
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
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
        {(activeTab === 'TYPES' || activeTab === 'CREATE' || activeTab === 'TIMETABLE') && (
          <ExamSetupSchedulePanel subView={activeTab} onToast={showToast} />
        )}
        {activeTab === 'SEATING_PLANNER' && <SeatingPlannerHub onToast={showToast} />}
        {(activeTab === 'ROOMS' || activeTab === 'SEATING' || activeTab === 'INVIGILATION' || activeTab === 'ATTENDANCE') && (
          <RoomsSeatingInvigilationPanel subView={activeTab} onToast={showToast} />
        )}
        {(activeTab === 'MARKS' || activeTab === 'CLASS_RESULT') && (
          <MarksResultSheetPanel subView={activeTab} onToast={showToast} />
        )}
        {(activeTab === 'REPORT_CARDS' || activeTab === 'ANALYTICS' || activeTab === 'SETTINGS') && (
          <ReportCardsAnalyticsSettingsPanel subView={activeTab} onToast={showToast} />
        )}
      </div>
    </div>
  );
}
