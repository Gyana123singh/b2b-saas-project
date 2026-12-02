'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BellRing,
  Calendar,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  History,
  Layers,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  filterVisibleTimetablesForViewer,
  type TimetableStatus,
  type TimetableType,
  validateTimetableGridConflicts,
  type WorkingDaysPreset,
} from '@businessos/shared';
import ExcelTimetableEditor from '@/components/timetable/ExcelTimetableEditor';
import MappingsSubstitutesView from '@/components/timetable/MappingsSubstitutesView';
import TimetableSettingsRemindersView from '@/components/timetable/TimetableSettingsRemindersView';
import { useTimetableStore } from '@/store/timetable-store';

type MainTab =
  | 'DASHBOARD'
  | 'CREATE'
  | 'EDITOR'
  | 'VIEWS'
  | 'ASSIGNMENTS'
  | 'CONFLICTS'
  | 'PUBLICATION'
  | 'REPORTS'
  | 'SETTINGS';

export default function TimetableManagementPage() {
  const {
    classes,
    subjects,
    teachers,
    rooms,
    mappings,
    timetables,
    substitutes,
    visibilitySettings,
    generalSettings,
    auditLogs,
    deliveryLogs,
    setActiveTimetable,
    createTimetable,
    submitForReview,
    approveTimetable,
    publishTimetable,
  } = useTimetableStore();

  const [tab, setTab] = useState<MainTab>('DASHBOARD');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Dashboard filters
  const [fYear, setFYear] = useState('ALL');
  const [fStream, setFStream] = useState('ALL');
  const [fClassId, setFClassId] = useState('ALL');
  const [fTeacherId, setFTeacherId] = useState('ALL');
  const [fStatus, setFStatus] = useState('ALL');

  // View Visibility Simulator (Admin vs Teacher vs Student)
  const [simViewerRole, setSimViewerRole] = useState<'ADMIN' | 'TEACHER' | 'STUDENT'>('ADMIN');
  const [simTeacherId, setSimTeacherId] = useState(teachers[0]?.id || 'tch-1');
  const [simReqTeacherId, setSimReqTeacherId] = useState('');
  const [simClassId, setSimClassId] = useState(classes[0]?.id || 'cls-xi-sci');

  // Create Timetable Form
  const [newName, setNewName] = useState('');
  const [newYear, setNewYear] = useState('2026-27');
  const [newSession, setNewSession] = useState('2026-27');
  const [newStream, setNewStream] = useState('SCIENCE');
  const [newClassId, setNewClassId] = useState(classes[0]?.id || 'cls-xi-sci');
  const [newSection, setNewSection] = useState('B');
  const [newSemester, setNewSemester] = useState('Term 1');
  const [newType, setNewType] = useState<TimetableType>('REGULAR');
  const [newDaysPreset, setNewDaysPreset] = useState<WorkingDaysPreset>('MON_SAT');
  const [newCustomDays, setNewCustomDays] = useState('Monday,Wednesday,Friday');
  const [newStart, setNewStart] = useState('2026-12-01');
  const [newEnd, setNewEnd] = useState('2027-04-30');
  const [newDuration, setNewDuration] = useState(45);
  const [newRoomId, setNewRoomId] = useState(rooms[0]?.id || 'rm-101');

  const filteredTimetables = useMemo(
    () =>
      timetables.filter((t) => {
        if (fYear !== 'ALL' && t.academicYear !== fYear) return false;
        if (fStream !== 'ALL' && t.stream !== fStream) return false;
        if (fClassId !== 'ALL' && t.classId !== fClassId) return false;
        if (fStatus !== 'ALL' && t.status !== fStatus) return false;
        if (fTeacherId !== 'ALL' && !Object.values(t.cells).some((c) => c.teacherId === fTeacherId)) return false;
        return true;
      }),
    [timetables, fYear, fStream, fClassId, fTeacherId, fStatus],
  );

  // Aggregate KPI metrics
  const kpiStats = useMemo(() => {
    const publishedCount = timetables.filter((t) => t.status === 'PUBLISHED').length;
    const draftCount = timetables.filter((t) => t.status === 'DRAFT').length;
    const awaitingApproval = timetables.filter((t) => t.status === 'UNDER_REVIEW').length;
    const classesCovered = new Set(timetables.map((t) => `${t.classId}-${t.sectionId}`)).size;
    const assignedTeachersSet = new Set<string>();
    let unassignedPeriods = 0;
    let teacherConflicts = 0;
    let roomConflicts = 0;

    timetables.forEach((tt) => {
      Object.values(tt.cells).forEach((c) => {
        if (c.teacherId) assignedTeachersSet.add(c.teacherId);
      });
      const val = validateTimetableGridConflicts({
        timetable: tt,
        otherTimetables: timetables,
        teachers,
        mappings,
        requireTeacherSubjectMapping: generalSettings.requireTeacherSubjectMapping,
      });
      unassignedPeriods += val.unassignedCount;
      teacherConflicts += val.conflicts.filter((c) => c.kind === 'TEACHER_CONFLICT').length;
      roomConflicts += val.conflicts.filter((c) => c.kind === 'ROOM_CONFLICT').length;
    });

    return {
      total: timetables.length,
      publishedCount,
      draftCount,
      awaitingApproval,
      classesCovered,
      assignedTeachers: assignedTeachersSet.size,
      unassignedPeriods,
      teacherConflicts,
      roomConflicts,
    };
  }, [timetables, teachers, mappings, generalSettings.requireTeacherSubjectMapping]);

  const simulatedVisibilityView = useMemo(() => {
    return filterVisibleTimetablesForViewer({
      timetables,
      visibility: visibilitySettings,
      substitutes,
      viewer: {
        role: simViewerRole,
        teacherId: simTeacherId,
        studentClassId: simClassId,
        studentSectionId: 'A',
        requestedTeacherId: simReqTeacherId || undefined,
      },
    });
  }, [timetables, visibilitySettings, substitutes, simViewerRole, simTeacherId, simReqTeacherId, simClassId]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classes.find((c) => c.id === newClassId);
    const title = newName.trim() || `${cls?.name || newClassId} — Section ${newSection} (${newType})`;
    const res = createTimetable({
      name: title,
      academicYear: newYear,
      admissionSession: newSession,
      stream: newStream,
      classId: newClassId,
      sectionId: newSection,
      semester: newSemester,
      timetableType: newType,
      workingDaysPreset: newDaysPreset,
      customDays: newDaysPreset === 'CUSTOM' ? newCustomDays.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
      effectiveStartDate: newStart,
      effectiveEndDate: newEnd,
      defaultPeriodDurationMin: Number(newDuration) || 45,
      defaultRoomId: newRoomId,
    });
    if (!res.ok) {
      setBanner({ type: 'err', text: res.error || 'Failed to create timetable' });
      return;
    }
    setNewName('');
    setBanner({ type: 'ok', text: `Generated editable Excel timetable "${title}".` });
    setTab('EDITOR');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header & Top Navigation Tabs */}
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-ink-primary">
                  Academic Management → Dynamic Timetable & Teacher Reminders
                </h1>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Visibility: {visibilitySettings.mode.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-1">
                Excel-style grid composer, teacher-subject mapping, conflict guard, version snapshots, visibility isolation & scheduled reminders.
              </p>
            </div>
          </div>

          <button
            onClick={() => setTab('CREATE')}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Create Timetable
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-line">
          {[
            { id: 'DASHBOARD', label: 'Dashboard' },
            { id: 'CREATE', label: 'Create Timetable' },
            { id: 'EDITOR', label: 'Excel Grid Editor' },
            { id: 'VIEWS', label: 'Teacher & Class Views' },
            { id: 'ASSIGNMENTS', label: 'Mappings & Substitutes' },
            { id: 'CONFLICTS', label: 'Conflicts & History' },
            { id: 'PUBLICATION', label: 'Approval & Publication' },
            { id: 'REPORTS', label: 'Reports & Workload' },
            { id: 'SETTINGS', label: 'Visibility & Reminder Settings' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as MainTab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                tab === t.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-surface-subtle text-ink-secondary border-line hover:text-ink-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {banner && (
          <div className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            banner.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            <span>{banner.text}</span>
            <button onClick={() => setBanner(null)} className="underline ml-2">Dismiss</button>
          </div>
        )}
      </div>

      {/* 1. TIMETABLE DASHBOARD */}
      {tab === 'DASHBOARD' && (
        <div className="space-y-5">
          {/* 9 Dashboard KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Total Timetables', value: kpiStats.total, tone: 'slate', onClick: () => setTab('DASHBOARD') },
              { label: 'Published Timetables', value: kpiStats.publishedCount, tone: 'emerald', onClick: () => setTab('VIEWS') },
              { label: 'Draft Timetables', value: kpiStats.draftCount, tone: 'amber', onClick: () => setTab('EDITOR') },
              { label: 'Classes Covered', value: kpiStats.classesCovered, tone: 'indigo', onClick: () => setTab('VIEWS') },
              { label: 'Assigned Teachers', value: kpiStats.assignedTeachers, tone: 'emerald', onClick: () => setTab('ASSIGNMENTS') },
              { label: 'Unassigned Periods', value: kpiStats.unassignedPeriods, tone: 'amber', onClick: () => setTab('EDITOR') },
              { label: 'Teacher Conflicts', value: kpiStats.teacherConflicts, tone: kpiStats.teacherConflicts > 0 ? 'red' : 'emerald', onClick: () => setTab('CONFLICTS') },
              { label: 'Classroom Conflicts', value: kpiStats.roomConflicts, tone: kpiStats.roomConflicts > 0 ? 'red' : 'emerald', onClick: () => setTab('CONFLICTS') },
              { label: 'Awaiting Approval', value: kpiStats.awaitingApproval, tone: 'indigo', onClick: () => setTab('PUBLICATION') },
            ].map((k) => (
              <button
                key={k.label}
                onClick={k.onClick}
                className={`text-left rounded-2xl p-4 border shadow-card ${
                  k.tone === 'emerald'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                    : k.tone === 'red'
                    ? 'bg-red-50/80 border-red-200 text-red-800'
                    : k.tone === 'amber'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-800'
                    : k.tone === 'indigo'
                    ? 'bg-indigo-50/70 border-indigo-200 text-indigo-800'
                    : 'bg-surface-card border-line text-ink-primary'
                }`}
              >
                <div className="text-[11px] font-bold uppercase opacity-80">{k.label}</div>
                <div className="text-2xl font-extrabold mt-1">{k.value}</div>
              </button>
            ))}
          </div>

          {/* Filters */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <select value={fYear} onChange={(e) => setFYear(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold">
              <option value="ALL">All Academic Years</option>
              <option value="2026-27">2026-27</option>
              <option value="2025-26">2025-26</option>
            </select>
            <select value={fStream} onChange={(e) => setFStream(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold">
              <option value="ALL">All Streams</option>
              <option value="SCIENCE">Science</option>
              <option value="COMMERCE">Commerce</option>
              <option value="ARTS">Arts</option>
            </select>
            <select value={fClassId} onChange={(e) => setFClassId(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold">
              <option value="ALL">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select value={fTeacherId} onChange={(e) => setFTeacherId(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold">
              <option value="ALL">All Teachers</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-semibold">
              <option value="ALL">All Statuses</option>
              {(['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED'] as TimetableStatus[]).map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-3">
              {filteredTimetables.map((tt) => (
                <div key={tt.id} className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-ink-primary">{tt.name}</span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        tt.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                      }`}>
                        {tt.status} • v{tt.version}
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {tt.stream} • {tt.className} Sec {tt.sectionId} • {tt.rows.length} periods × {tt.columns.length} days • {Object.keys(tt.cells).length} assigned
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTimetable(tt.id);
                      setTab('EDITOR');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                  >
                    Open Excel Editor →
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-extrabold text-ink-primary uppercase tracking-wider">Recent Activity & Reminder Pulse</h3>
              <div className="text-xs p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900">
                <strong>{deliveryLogs.filter((l) => l.status === 'SCHEDULED').length}</strong> teacher class reminders queued •{' '}
                <strong>{deliveryLogs.filter((l) => l.status === 'DELIVERED').length}</strong> delivered.
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                {auditLogs.slice(0, 6).map((a) => (
                  <div key={a.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                    <div className="font-bold text-ink-primary">{a.module} • {a.action}</div>
                    <div className="text-ink-secondary">{a.details}</div>
                    <div className="text-[10px] text-ink-muted mt-0.5">{a.actor} • {a.timestamp}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. CREATE TIMETABLE */}
      {tab === 'CREATE' && (
        <form onSubmit={handleCreateSubmit} className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-4 max-w-4xl">
          <h2 className="text-base font-extrabold text-ink-primary">Create Dynamic Timetable Configuration</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="md:col-span-2">
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Timetable Name</label>
              <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Class XI Science Sec B — Regular Term 1" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Timetable Type</label>
              <select value={newType} onChange={(e) => setNewType(e.target.value as TimetableType)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold">
                <option value="REGULAR">Regular Class Timetable</option>
                <option value="EXAMINATION">Examination Timetable</option>
                <option value="PRACTICAL_LAB">Practical / Laboratory</option>
                <option value="SPECIAL">Special Class</option>
                <option value="REVISION">Revision Timetable</option>
                <option value="WEEKEND">Weekend Timetable</option>
                <option value="CUSTOM">Custom Timetable</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Academic Year</label>
              <input value={newYear} onChange={(e) => setNewYear(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Stream</label>
              <select value={newStream} onChange={(e) => setNewStream(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold">
                <option value="SCIENCE">SCIENCE</option>
                <option value="COMMERCE">COMMERCE</option>
                <option value="ARTS">ARTS</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Class</label>
              <select value={newClassId} onChange={(e) => setNewClassId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold">
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Section</label>
              <input value={newSection} onChange={(e) => setNewSection(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Working Days Preset</label>
              <select value={newDaysPreset} onChange={(e) => setNewDaysPreset(e.target.value as WorkingDaysPreset)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold">
                <option value="MON_FRI">Monday – Friday</option>
                <option value="MON_SAT">Monday – Saturday</option>
                <option value="MON_SUN">Monday – Sunday</option>
                <option value="CUSTOM">Custom Working Days</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Default Period Duration (min)</label>
              <input type="number" value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold" />
            </div>
            {newDaysPreset === 'CUSTOM' && (
              <div className="md:col-span-3">
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Custom Columns (comma-separated)</label>
                <input value={newCustomDays} onChange={(e) => setNewCustomDays(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
              </div>
            )}
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Effective Start Date</label>
              <input type="date" value={newStart} onChange={(e) => setNewStart(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Effective End Date</label>
              <input type="date" value={newEnd} onChange={(e) => setNewEnd(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1">Default Classroom / Lab</label>
              <select value={newRoomId} onChange={(e) => setNewRoomId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle font-semibold">
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold">
            Generate Dynamic Grid & Launch Editor
          </button>
        </form>
      )}

      {/* 3. EXCEL GRID EDITOR */}
      {tab === 'EDITOR' && <ExcelTimetableEditor />}

      {/* 4. TEACHER & CLASS VIEWS WITH LIVE VISIBILITY ENFORCEMENT */}
      {tab === 'VIEWS' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-extrabold text-ink-primary inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-primary" /> Visibility Policy Simulator (Mode: {visibilitySettings.mode}):
            </span>
            <select value={simViewerRole} onChange={(e) => setSimViewerRole(e.target.value as typeof simViewerRole)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-bold">
              <option value="ADMIN">Viewing as Admin</option>
              <option value="TEACHER">Viewing as Teacher</option>
              <option value="STUDENT">Viewing as Student</option>
            </select>
            {simViewerRole === 'TEACHER' && (
              <>
                <select value={simTeacherId} onChange={(e) => setSimTeacherId(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-bold">
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>Logged in: {t.name}</option>
                  ))}
                </select>
                <select value={simReqTeacherId} onChange={(e) => setSimReqTeacherId(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle">
                  <option value="">Query param: My Timetable</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>Attempt Querying: {t.name}</option>
                  ))}
                </select>
              </>
            )}
          </div>

          {!simulatedVisibilityView.allowed ? (
            <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-bold">
              HTTP 403 FORBIDDEN — {simulatedVisibilityView.error}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {simulatedVisibilityView.periods.map((p, idx) => (
                <div key={`${p.timetableId}-${p.rowId}-${p.columnId}-${idx}`} className="bg-surface-card border border-line rounded-2xl p-4 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-primary">{p.day} • {p.startTime}–{p.endTime}</span>
                    {p.isSubstitute && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">SUBSTITUTE</span>}
                  </div>
                  <div className="text-sm font-bold text-ink-primary">{p.subjectName}</div>
                  <div className="text-ink-secondary">{p.className} Sec {p.sectionId} • {p.roomName}</div>
                  <div className="text-ink-muted">Faculty: {p.teacherName}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. MAPPINGS & SUBSTITUTES */}
      {tab === 'ASSIGNMENTS' && <MappingsSubstitutesView initialSection="MAPPINGS" />}

      {/* 6. CONFLICTS & VERSION HISTORY */}
      {tab === 'CONFLICTS' && <MappingsSubstitutesView initialSection="CONFLICTS" />}

      {/* 7. PUBLICATION QUEUE */}
      {tab === 'PUBLICATION' && (
        <div className="space-y-3">
          {timetables.map((tt) => (
            <div key={tt.id} className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-ink-primary">{tt.name} (v{tt.version})</div>
                <div className="text-ink-muted">
                  Status: <strong>{tt.status}</strong> • Reviewed by: {tt.reviewedBy || '-'} • Approved by: {tt.approvedBy || '-'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {tt.status === 'DRAFT' && (
                  <button onClick={() => submitForReview(tt.id)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold">
                    Submit Review
                  </button>
                )}
                {(tt.status === 'UNDER_REVIEW' || tt.status === 'DRAFT') && (
                  <button onClick={() => approveTimetable(tt.id)} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold">
                    Principal Approve
                  </button>
                )}
                <button
                  onClick={() => {
                    const r = publishTimetable(tt.id, 'Published via Publication Workflow Console');
                    setBanner(r.ok ? { type: 'ok', text: `${tt.name} published.` } : { type: 'err', text: r.error || 'Error' });
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" /> Publish Now
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 8. REPORTS */}
      {tab === 'REPORTS' && <MappingsSubstitutesView initialSection="REPORTS" />}

      {/* 9. SETTINGS & TEACHER REMINDERS */}
      {tab === 'SETTINGS' && <TimetableSettingsRemindersView />}
    </div>
  );
}
