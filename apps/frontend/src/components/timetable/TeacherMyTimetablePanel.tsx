'use client';

import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Grid,
  List,
  Lock,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import {
  filterVisibleTimetablesForViewer,
  formatTimeDisplay,
  parseTimeToMinutes,
  type ReminderChannel,
} from '@businessos/shared';
import { useTimetableStore } from '@/store/timetable-store';

export default function TeacherMyTimetablePanel() {
  const {
    timetables,
    teachers,
    substitutes,
    visibilitySettings,
    generalSettings,
    reminderGlobal,
    teacherReminderOverrides,
    deliveryLogs,
    setTeacherReminderOverride,
  } = useTimetableStore();

  const [teacherId, setTeacherId] = useState(teachers[0]?.id || 'tch-1');
  const [viewMode, setViewMode] = useState<'WEEKLY' | 'DAILY' | 'LIST' | 'CALENDAR' | 'REMINDERS'>('WEEKLY');
  const [selectedDay, setSelectedDay] = useState('MON');
  const [inspectTeacherId, setInspectTeacherId] = useState('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Enforce Administrator Visibility Policy identically to Backend API
  const visibilityResult = useMemo(
    () =>
      filterVisibleTimetablesForViewer({
        timetables,
        visibility: visibilitySettings,
        substitutes,
        viewer: {
          role: 'TEACHER',
          teacherId,
          requestedTeacherId: inspectTeacherId || undefined,
        },
      }),
    [timetables, visibilitySettings, substitutes, teacherId, inspectTeacherId],
  );

  const myPeriods = visibilityResult.allowed ? visibilityResult.periods : [];
  const todayPeriods = useMemo(
    () => myPeriods.filter((p) => p.day === selectedDay).sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)),
    [myPeriods, selectedDay],
  );

  const upcomingNext = todayPeriods[0];
  const mySubDuties = substitutes.filter((s) => (s.substituteTeacherId === teacherId || s.originalTeacherId === teacherId) && s.status === 'APPROVED');
  const myReminderLogs = deliveryLogs.filter((l) => l.teacherId === teacherId);

  const myPrefs = teacherReminderOverrides[teacherId] || {
    teacherId,
    enabled: reminderGlobal.remindersEnabled,
    intervalsBeforeMin: reminderGlobal.intervalsBeforeMin,
    channels: ['IN_APP', 'MOBILE_PUSH'] as ReminderChannel[],
    dailyScheduleEnabled: reminderGlobal.notifyDailyTimetable,
    weeklyScheduleEnabled: reminderGlobal.notifyWeeklyTimetable,
    quietHoursStart: reminderGlobal.quietHoursStart,
    quietHoursEnd: reminderGlobal.quietHoursEnd,
    weekendNotifications: true,
    holidayNotifications: false,
    managedByAdmin: !visibilitySettings.allowTeachersCustomizeReminders,
  };

  const canCustomizeReminders = visibilitySettings.allowTeachersCustomizeReminders;

  const handleDownloadCsv = () => {
    if (!visibilitySettings.allowTeachersDownload) return;
    const rows = [
      ['Day', 'Start', 'End', 'Subject', 'Class', 'Section', 'Room'],
      ...myPeriods.map((p) => [p.day, p.startTime, p.endTime, p.subjectName, p.className, p.sectionId, p.roomName]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-timetable-${teacherId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header Controls & Visibility Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">My Derived Timetable & Class Reminders</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Automatically populated from published class schedules • Visibility Mode:{' '}
            <strong className="text-primary">{visibilitySettings.mode.replace(/_/g, ' ')}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Simulate Faculty Login"
            value={teacherId}
            onChange={(e) => {
              setTeacherId(e.target.value);
              setInspectTeacherId('');
            }}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-bold"
          >
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          {visibilitySettings.mode === 'COMPLETE_COLLEGE' ? (
            <select
              value={inspectTeacherId}
              onChange={(e) => setInspectTeacherId(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-line bg-surface-subtle font-semibold"
            >
              <option value="">My Periods Only ({myPeriods.length})</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>Browse Faculty: {t.name}</option>
              ))}
            </select>
          ) : (
            <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold inline-flex items-center gap-1">
              <Lock className="w-3 h-3" /> Restricted Policy
            </span>
          )}

          {visibilitySettings.allowTeachersDownload && (
            <button onClick={handleDownloadCsv} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle text-xs font-bold inline-flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          )}
          {visibilitySettings.allowTeachersPrint && (
            <button onClick={() => window.print()} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle text-xs font-bold inline-flex items-center gap-1">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          )}
        </div>
      </div>

      {/* Upcoming Class Live Countdown Widget */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 inline-flex items-center gap-1.5">
            <BellRing className="w-3.5 h-3.5" /> Next Upcoming Class • {selectedDay} ({generalSettings.institutionTimezone})
          </div>
          {upcomingNext ? (
            <>
              <div className="text-lg font-extrabold">
                {upcomingNext.subjectName} — {upcomingNext.className} Section {upcomingNext.sectionId}
              </div>
              <div className="text-xs text-slate-300">
                {formatTimeDisplay(upcomingNext.startTime, generalSettings.timeFormat, generalSettings.customHourFormat)} – {formatTimeDisplay(upcomingNext.endTime, generalSettings.timeFormat, generalSettings.customHourFormat)}
                {visibilitySettings.allowTeachersViewRoomsAndLabs ? ` • ${upcomingNext.roomName}` : ''}
              </div>
            </>
          ) : (
            <div className="text-sm font-semibold text-slate-300">No periods scheduled for {selectedDay}.</div>
          )}
        </div>
        <div className="text-right">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold">
            {upcomingNext ? 'Reminder: Starts in 15 mins' : 'Free Day'}
          </span>
          <div className="text-[11px] text-slate-400 mt-1">
            Intervals: {(myPrefs.intervalsBeforeMin || []).join('m, ')}m before
          </div>
        </div>
      </div>

      {/* View Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 bg-surface-subtle p-1 rounded-xl border border-line">
          {[
            { id: 'WEEKLY', label: 'Weekly Grid', icon: Grid },
            { id: 'DAILY', label: 'Daily View', icon: Clock },
            { id: 'LIST', label: 'List View', icon: List },
            { id: 'CALENDAR', label: 'Calendar Strip', icon: Calendar },
            { id: 'REMINDERS', label: 'Reminder Settings', icon: BellRing },
          ].map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                onClick={() => setViewMode(v.id as typeof viewMode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                  viewMode === v.id ? 'bg-surface-card text-ink-primary shadow-sm border border-line' : 'text-ink-secondary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {v.label}
              </button>
            );
          })}
        </div>

        <div className="flex gap-1">
          {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDay(d)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                selectedDay === d ? 'bg-primary text-white border-primary' : 'bg-surface-card text-ink-secondary border-line'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {savedBanner && (
        <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {savedBanner}
        </div>
      )}

      {/* WEEKLY / DAILY / LIST / CALENDAR VIEWS */}
      {viewMode !== 'REMINDERS' && (
        <div className="space-y-4">
          {visibilitySettings.allowTeachersViewSubstitutes && mySubDuties.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2 text-xs">
              <div className="font-bold text-amber-900">Substitute Assignments Involving You ({mySubDuties.length})</div>
              {mySubDuties.map((s) => (
                <div key={s.id} className="text-amber-800">
                  • <strong>{s.date} ({s.dayKey} {s.startTime})</strong>: {s.subjectName} for {s.className} {s.sectionId} ({s.originalTeacherName} → <strong>{s.substituteTeacherName}</strong>)
                </div>
              ))}
            </div>
          )}

          {viewMode === 'WEEKLY' && (
            <div className="bg-surface-card border border-line rounded-2xl p-4 overflow-x-auto">
              <table className="w-full text-xs border-collapse min-w-[650px]">
                <thead>
                  <tr className="border-b border-line text-ink-muted uppercase text-[10px]">
                    <th className="p-2.5 text-left">Time Slot</th>
                    {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                      <th key={d} className="p-2.5 text-left">{d}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {Array.from(new Set(myPeriods.map((p) => `${p.startTime}-${p.endTime}`)))
                    .sort()
                    .map((slot) => (
                      <tr key={slot}>
                        <td className="p-2.5 font-mono font-bold text-ink-primary">{slot}</td>
                        {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day) => {
                          const hit = myPeriods.find((p) => p.day === day && `${p.startTime}-${p.endTime}` === slot);
                          return (
                            <td key={day} className="p-2.5">
                              {hit ? (
                                <div className="p-2 rounded-xl border border-line bg-surface-subtle">
                                  <div className="font-bold text-ink-primary">{hit.subjectName}</div>
                                  <div className="text-[11px] text-primary font-semibold">{hit.className} {hit.sectionId}</div>
                                  {visibilitySettings.allowTeachersViewRoomsAndLabs && (
                                    <div className="text-[10px] text-ink-muted">{hit.roomName}</div>
                                  )}
                                  {hit.isSubstitute && <span className="text-[9px] font-bold px-1.5 rounded bg-amber-100 text-amber-800">SUB</span>}
                                  {visibilitySettings.allowTeachersViewChanges && hit.changedSinceLastVersion && (
                                    <span className="ml-1 text-[9px] font-bold px-1.5 rounded bg-indigo-100 text-indigo-800">UPDATED</span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[11px] text-ink-muted">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {(viewMode === 'DAILY' || viewMode === 'LIST' || viewMode === 'CALENDAR') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(viewMode === 'DAILY' ? todayPeriods : myPeriods).map((p, idx) => (
                <div key={`${p.timetableId}-${p.rowId}-${p.columnId}-${idx}`} className="bg-surface-card border border-line rounded-2xl p-4 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-primary">{p.day} • {formatTimeDisplay(p.startTime, generalSettings.timeFormat, generalSettings.customHourFormat)} – {formatTimeDisplay(p.endTime, generalSettings.timeFormat, generalSettings.customHourFormat)}</div>
                    <div className="text-sm font-extrabold text-ink-primary mt-0.5">{p.subjectName}</div>
                    <div className="text-ink-secondary">
                      {p.className} Sec {p.sectionId}
                      {visibilitySettings.allowTeachersViewRoomsAndLabs ? ` • ${p.roomName}` : ''}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                    {p.isSubstitute ? 'SUBSTITUTE' : p.periodType.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TEACHER PERSONAL REMINDER PREFERENCES */}
      {viewMode === 'REMINDERS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-surface-card border border-line rounded-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-ink-primary">My Reminder Notification Preferences</h3>
              {!canCustomizeReminders && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Read-Only (Admin Policy)
                </span>
              )}
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-surface-subtle border border-line font-bold">
              <span>Receive Pre-Class Timetable Reminders</span>
              <input
                type="checkbox"
                disabled={!canCustomizeReminders}
                checked={myPrefs.enabled}
                onChange={(e) => {
                  setTeacherReminderOverride(teacherId, { enabled: e.target.checked });
                  setSavedBanner('Updated personal reminder preferences.');
                }}
              />
            </label>

            <div>
              <div className="font-bold text-ink-muted mb-1.5">Preferred Pre-Class Alerts:</div>
              <div className="flex flex-wrap gap-1.5">
                {[30, 15, 10, 5].map((m) => {
                  const active = myPrefs.intervalsBeforeMin.includes(m);
                  return (
                    <button
                      key={m}
                      disabled={!canCustomizeReminders}
                      onClick={() => {
                        const next = active
                          ? myPrefs.intervalsBeforeMin.filter((x) => x !== m)
                          : [...myPrefs.intervalsBeforeMin, m];
                        setTeacherReminderOverride(teacherId, { intervalsBeforeMin: next });
                        setSavedBanner('Saved interval preferences.');
                      }}
                      className={`px-3 py-1 rounded-full font-bold border disabled:opacity-50 ${
                        active ? 'bg-primary text-white border-primary' : 'bg-surface-subtle text-ink-secondary border-line'
                      }`}
                    >
                      {m}m before
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="font-bold text-ink-muted mb-1.5">Channels:</div>
              <div className="flex flex-wrap gap-1.5">
                {(['IN_APP', 'MOBILE_PUSH', 'EMAIL', 'WHATSAPP'] as ReminderChannel[]).map((ch) => {
                  const active = myPrefs.channels.includes(ch);
                  return (
                    <button
                      key={ch}
                      disabled={!canCustomizeReminders}
                      onClick={() => {
                        const next = active ? myPrefs.channels.filter((x) => x !== ch) : [...myPrefs.channels, ch];
                        setTeacherReminderOverride(teacherId, { channels: next });
                        setSavedBanner('Updated notification channels.');
                      }}
                      className={`px-3 py-1 rounded-xl font-bold border disabled:opacity-50 ${
                        active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-surface-subtle text-ink-muted border-line'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-extrabold text-ink-primary">My Recent Class Reminders & Schedule Alerts ({myReminderLogs.length})</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {myReminderLogs.slice(0, 8).map((r) => (
                <div key={r.id} className="p-2.5 rounded-xl bg-surface-subtle border border-line">
                  <div className="flex items-center justify-between font-bold text-ink-primary">
                    <span>{r.reminderType}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-line">{r.status}</span>
                  </div>
                  <div className="text-ink-secondary mt-0.5">{r.renderedMessage}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
