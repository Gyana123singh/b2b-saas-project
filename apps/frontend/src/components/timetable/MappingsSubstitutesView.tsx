'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Download,
  History,
  Printer,
  RotateCcw,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { cellKey, validateTimetableGridConflicts } from '@businessos/shared';
import { useTimetableStore } from '@/store/timetable-store';

interface Props {
  initialSection?: 'MAPPINGS' | 'SUBSTITUTES' | 'CONFLICTS' | 'VERSIONS' | 'REPORTS';
}

export default function MappingsSubstitutesView({ initialSection = 'MAPPINGS' }: Props) {
  const {
    classes,
    subjects,
    teachers,
    rooms,
    mappings,
    timetables,
    versions,
    substitutes,
    activeTimetableId,
    generalSettings,
    addTeacherMapping,
    toggleTeacherMapping,
    assignSubstitute,
    cancelSubstitute,
    restoreVersion,
    overrideCellConflict,
  } = useTimetableStore();

  const [section, setSection] = useState(initialSection);
  const [banner, setBanner] = useState<string | null>(null);

  // Mapping form
  const [mapTeacherId, setMapTeacherId] = useState(teachers[0]?.id || 'tch-1');
  const [mapSubjectId, setMapSubjectId] = useState(subjects[0]?.id || 'sub-phy');
  const [mapStream, setMapStream] = useState('SCIENCE');
  const [mapClassId, setMapClassId] = useState(classes[0]?.id || 'cls-xi-sci');
  const [mapRoomId, setMapRoomId] = useState(rooms[0]?.id || 'rm-101');
  const [mapIsPractical, setMapIsPractical] = useState(false);
  const [mapMaxPeriods, setMapMaxPeriods] = useState(18);

  // Substitute form
  const [subTtId, setSubTtId] = useState(timetables[0]?.id || 'tt-xi-sci-a');
  const [subDate, setSubDate] = useState('2026-11-28');
  const [subCellKey, setSubCellKey] = useState('');
  const [subTeacherId, setSubTeacherId] = useState(teachers[6]?.id || 'tch-7');
  const [subReason, setSubReason] = useState('Original faculty on approved academic duty');

  const activeTt = timetables.find((t) => t.id === activeTimetableId) || timetables[0];
  const subTt = timetables.find((t) => t.id === subTtId) || timetables[0];

  const allConflicts = useMemo(() => {
    return timetables.flatMap((t) =>
      validateTimetableGridConflicts({
        timetable: t,
        otherTimetables: timetables,
        teachers,
        mappings,
        requireTeacherSubjectMapping: generalSettings.requireTeacherSubjectMapping,
        allowOverlappingPeriods: generalSettings.allowOverlappingPeriods,
      }).conflicts.map((c) => ({ ...c, ttName: t.name })),
    );
  }, [timetables, teachers, mappings, generalSettings]);

  const ttVersions = versions.filter((v) => v.timetableId === activeTt?.id);

  // Workload analytics per teacher across published timetables
  const workloadStats = useMemo(() => {
    const published = timetables.filter((t) => t.status === 'PUBLISHED');
    return teachers.map((t) => {
      let periods = 0;
      const classSet = new Set<string>();
      published.forEach((tt) => {
        Object.values(tt.cells).forEach((c) => {
          if (c.teacherId === t.id && c.assignmentStatus !== 'CANCELLED') {
            periods++;
            classSet.add(`${tt.className} ${tt.sectionId}`);
          }
        });
      });
      return {
        ...t,
        assignedPeriods: periods,
        classesCovered: Array.from(classSet),
      };
    });
  }, [timetables, teachers]);

  const handleExportReportCsv = () => {
    const rows = [
      ['Teacher', 'Department', 'Assigned Weekly Periods', 'Max Periods', 'Classes Covered'],
      ...workloadStats.map((w) => [
        w.name,
        w.department,
        String(w.assignedPeriods),
        String(w.maxWeeklyPeriods),
        w.classesCovered.join(' | '),
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timetable-workload-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setBanner('Workload & Schedule Excel/CSV report downloaded cleanly.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 bg-surface-subtle p-1 rounded-xl border border-line w-fit">
        {[
          { id: 'MAPPINGS', label: `Teacher-Subject Mappings (${mappings.length})` },
          { id: 'SUBSTITUTES', label: `Substitutes (${substitutes.length})` },
          { id: 'CONFLICTS', label: `Conflict Monitor (${allConflicts.length})` },
          { id: 'VERSIONS', label: `Version History (${versions.length})` },
          { id: 'REPORTS', label: 'Workload & Export Reports' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSection(t.id as typeof section)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              section === t.id ? 'bg-surface-card text-ink-primary shadow-sm border border-line' : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {banner && (
        <div className="px-4 py-2.5 rounded-xl border bg-emerald-50 border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} className="underline">Dismiss</button>
        </div>
      )}

      {/* TEACHER-SUBJECT MAPPINGS */}
      {section === 'MAPPINGS' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-primary" /> Configure Teacher-Subject-Stream Eligibility Mapping
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-2.5">
              <select value={mapTeacherId} onChange={(e) => setMapTeacherId(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle">
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <select value={mapSubjectId} onChange={(e) => setMapSubjectId(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle">
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </select>
              <select value={mapStream} onChange={(e) => setMapStream(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle">
                <option value="SCIENCE">SCIENCE</option>
                <option value="COMMERCE">COMMERCE</option>
                <option value="ARTS">ARTS</option>
                <option value="ALL">ALL STREAMS</option>
              </select>
              <select value={mapClassId} onChange={(e) => setMapClassId(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle">
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
                <option value="ALL">All Eligible Classes</option>
              </select>
              <select value={mapRoomId} onChange={(e) => setMapRoomId(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle">
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <button
                onClick={() => {
                  addTeacherMapping({
                    teacherId: mapTeacherId,
                    subjectId: mapSubjectId,
                    academicYear: '2026-27',
                    stream: mapStream,
                    classId: mapClassId,
                    isPractical: mapIsPractical,
                    roomId: mapRoomId,
                    maxWeeklyPeriods: mapMaxPeriods,
                    active: true,
                  });
                  setBanner('Teacher-subject eligibility mapping added cleanly.');
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                + Add Mapping
              </button>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
              <input type="checkbox" checked={mapIsPractical} onChange={(e) => setMapIsPractical(e.target.checked)} />
              Practical / Laboratory Subject Mapping
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {mappings.map((m) => {
              const t = teachers.find((x) => x.id === m.teacherId);
              const sub = subjects.find((x) => x.id === m.subjectId);
              const cls = classes.find((x) => x.id === m.classId);
              return (
                <div key={m.id} className="bg-surface-card border border-line rounded-2xl p-4 flex items-start justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-ink-primary">{t?.name || m.teacherId}</div>
                    <div className="text-primary font-semibold">{sub?.name || m.subjectId} {m.isPractical ? '(Practical)' : ''}</div>
                    <div className="text-[11px] text-ink-muted mt-0.5">
                      {m.stream} • {cls?.name || m.classId} • Max {m.maxWeeklyPeriods} periods/wk
                    </div>
                  </div>
                  <button
                    onClick={() => toggleTeacherMapping(m.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      m.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {m.active ? 'ACTIVE' : 'INACTIVE'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBSTITUTE TEACHERS */}
      {section === 'SUBSTITUTES' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider inline-flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-primary" /> Assign Substitute Teacher (Auto-Updates Teacher Portal & Reminders)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              <select value={subTtId} onChange={(e) => setSubTtId(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle">
                {timetables.filter((x) => x.status === 'PUBLISHED').map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <input type="date" value={subDate} onChange={(e) => setSubDate(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle" />
              <select value={subCellKey} onChange={(e) => setSubCellKey(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle">
                <option value="">Select Period Slot...</option>
                {Object.entries(subTt?.cells || {}).map(([k, c]) => (
                  <option key={k} value={k}>
                    {c.day} {c.startTime} — {c.subjectName} ({c.teacherName})
                  </option>
                ))}
              </select>
              <select value={subTeacherId} onChange={(e) => setSubTeacherId(e.target.value)} className="px-2.5 py-2 text-xs rounded-xl border border-line bg-surface-subtle">
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>Substitute: {t.name}</option>
                ))}
              </select>
              <button
                onClick={() => {
                  const slot = subTt?.cells[subCellKey || Object.keys(subTt?.cells || {})[0]];
                  const subTch = teachers.find((x) => x.id === subTeacherId);
                  if (!subTt || !slot || !subTch) return;
                  assignSubstitute({
                    timetableId: subTt.id,
                    date: subDate,
                    dayKey: slot.day,
                    rowId: slot.rowId,
                    columnId: slot.columnId,
                    startTime: slot.startTime,
                    endTime: slot.endTime,
                    classId: subTt.classId,
                    className: subTt.className,
                    sectionId: subTt.sectionId,
                    subjectId: slot.subjectId || 'sub-gen',
                    subjectName: slot.subjectName || 'Session',
                    roomId: slot.roomId,
                    roomName: slot.roomName,
                    originalTeacherId: slot.teacherId || 'tch-1',
                    originalTeacherName: slot.teacherName || 'Original Faculty',
                    substituteTeacherId: subTch.id,
                    substituteTeacherName: subTch.name,
                    reason: subReason,
                  });
                  setBanner(`Substitute assigned: ${subTch.name} covers ${slot.subjectName}; original reminders cancelled.`);
                }}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold"
              >
                Assign Substitute
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {substitutes.map((s) => (
              <div key={s.id} className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-ink-primary">
                    {s.date} ({s.dayKey} {s.startTime}-{s.endTime}) • {s.className} {s.sectionId} • {s.subjectName}
                  </div>
                  <div className="text-ink-muted mt-0.5">
                    Original: <strong>{s.originalTeacherName}</strong> → Substitute: <strong className="text-emerald-700">{s.substituteTeacherName}</strong> • {s.reason}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    s.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {s.status}
                  </span>
                  {s.status === 'APPROVED' && (
                    <button onClick={() => cancelSubstitute(s.id)} className="text-red-600 underline text-[11px] font-semibold">
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONFLICT MONITOR */}
      {section === 'CONFLICTS' && (
        <div className="space-y-3">
          {allConflicts.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-sm font-bold">
              Zero conflicts across all academic timetables!
            </div>
          ) : (
            allConflicts.map((c) => (
              <div key={c.id} className="bg-surface-card border border-red-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    <span className="font-bold text-ink-primary">{c.kind.replace(/_/g, ' ')} • {c.ttName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      c.severity === 'ERROR' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {c.severity}
                    </span>
                  </div>
                  <div className="text-ink-secondary mt-1">{c.message}</div>
                </div>
                {c.cellKey && (
                  <button
                    onClick={() => {
                      overrideCellConflict(c.timetableId, c.cellKey!, 'Authorized Academic Coordinator override');
                      setBanner(`Overrode conflict on ${c.ttName} with audit log.`);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-line bg-surface-subtle font-semibold hover:bg-surface-card"
                  >
                    Audit & Override
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* VERSION HISTORY */}
      {section === 'VERSIONS' && (
        <div className="space-y-3">
          <div className="text-xs text-ink-secondary font-semibold">
            Showing immutable publication snapshots for: <strong>{activeTt?.name}</strong>
          </div>
          {ttVersions.map((v) => (
            <div key={v.id} className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-primary" />
                  <span className="font-extrabold text-ink-primary">Version v{v.version} ({v.statusAtSnapshot})</span>
                  <span className="text-ink-muted font-mono">{v.publishedAt}</span>
                </div>
                <div className="text-ink-secondary mt-1">{v.changeSummary} • Published by {v.publishedBy}</div>
                <div className="text-[11px] text-ink-muted mt-0.5">
                  Snapshot grid: {v.rows.length} rows × {v.columns.length} columns ({Object.keys(v.cells).length} assigned periods)
                </div>
              </div>
              <button
                onClick={() => {
                  const r = restoreVersion(v.timetableId, v.version);
                  if (r.ok) setBanner(`Restored v${v.version} as a new published version cleanly.`);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore as New Publication
              </button>
            </div>
          ))}
        </div>
      )}

      {/* REPORTS & EXPORT */}
      {section === 'REPORTS' && (
        <div className="space-y-4">
          <div className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-ink-primary">Weekly Teacher Workload & Timetable Reports</h4>
              <p className="text-xs text-ink-muted">Derived directly from authoritative published class timetables</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleExportReportCsv} className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export Excel / CSV
              </button>
              <button onClick={() => window.print()} className="px-3.5 py-1.5 rounded-xl border border-line bg-surface-subtle text-xs font-bold inline-flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Print / PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {workloadStats.map((w) => (
              <div key={w.id} className="bg-surface-card border border-line rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink-primary">{w.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">
                    {w.assignedPeriods}/{w.maxWeeklyPeriods} periods
                  </span>
                </div>
                <div className="text-ink-muted">{w.department} • {w.specialization}</div>
                <div className="text-[11px] text-ink-secondary">
                  Classes: {w.classesCovered.length > 0 ? w.classesCovered.join(', ') : 'None published yet'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
