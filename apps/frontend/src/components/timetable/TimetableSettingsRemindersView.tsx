'use client';

import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Eye,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  ALLOWED_REMINDER_VARIABLES,
  type ReminderChannel,
  type TimetableVisibilityMode,
} from '@businessos/shared';
import { useTimetableStore } from '@/store/timetable-store';

interface Props {
  initialSection?: 'VISIBILITY' | 'REMINDERS' | 'TEMPLATES' | 'DELIVERY_HISTORY';
}

const DEFAULT_INTERVAL_CHOICES = [60, 45, 30, 15, 10, 5, 0];
const CHANNELS: ReminderChannel[] = ['IN_APP', 'MOBILE_PUSH', 'EMAIL', 'SMS', 'WHATSAPP'];

export default function TimetableSettingsRemindersView({ initialSection = 'VISIBILITY' }: Props) {
  const {
    classes,
    teachers,
    generalSettings,
    visibilitySettings,
    reminderGlobal,
    teacherReminderOverrides,
    templates,
    deliveryLogs,
    updateGeneralSettings,
    updateVisibilitySettings,
    updateReminderGlobal,
    resetReminderDefaults,
    setTeacherReminderOverride,
    updateTemplate,
    sendTestReminder,
    recomputeReminderSchedule,
    processDueRemindersNow,
    retryFailedDelivery,
  } = useTimetableStore();

  const [section, setSection] = useState(initialSection);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [customIntervalInput, setCustomIntervalInput] = useState('20');
  const [selectedTeacherId, setSelectedTeacherId] = useState(teachers[0]?.id || 'tch-1');

  // Delivery filters
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterChannel, setFilterChannel] = useState('ALL');
  const [filterTeacher, setFilterTeacher] = useState('ALL');

  const toggleInterval = (mins: number) => {
    const exists = reminderGlobal.intervalsBeforeMin.includes(mins);
    const next = exists
      ? reminderGlobal.intervalsBeforeMin.filter((x) => x !== mins)
      : [...reminderGlobal.intervalsBeforeMin, mins].sort((a, b) => b - a);
    updateReminderGlobal({ intervalsBeforeMin: next });
  };

  const addCustomInterval = () => {
    const val = Number(customIntervalInput);
    if (!Number.isFinite(val) || val < 1 || val > 240) return;
    const next = Array.from(new Set([...reminderGlobal.customIntervalsMin, val])).sort((a, b) => b - a);
    updateReminderGlobal({ customIntervalsMin: next });
    setBanner({ type: 'ok', text: `Added custom reminder interval: ${val} minutes before class.` });
  };

  const filteredLogs = useMemo(
    () =>
      deliveryLogs.filter((l) => {
        if (filterStatus !== 'ALL' && l.status !== filterStatus) return false;
        if (filterChannel !== 'ALL' && l.channel !== filterChannel) return false;
        if (filterTeacher !== 'ALL' && l.teacherId !== filterTeacher) return false;
        return true;
      }),
    [deliveryLogs, filterStatus, filterChannel, filterTeacher],
  );

  const deliveredCount = deliveryLogs.filter((l) => l.status === 'DELIVERED' || l.status === 'ACCEPTED_BY_PROVIDER').length;
  const failedCount = deliveryLogs.filter((l) => l.status === 'FAILED').length;
  const pendingCount = deliveryLogs.filter((l) => l.status === 'SCHEDULED' || l.status === 'QUEUED').length;

  const teacherOverride = teacherReminderOverrides[selectedTeacherId] || {
    teacherId: selectedTeacherId,
    enabled: true,
    intervalsBeforeMin: reminderGlobal.intervalsBeforeMin,
    channels: ['IN_APP', 'MOBILE_PUSH'] as ReminderChannel[],
    dailyScheduleEnabled: true,
    weeklyScheduleEnabled: true,
    weekendNotifications: true,
    holidayNotifications: false,
    managedByAdmin: true,
  };

  const authorizedClassesForTeacher = visibilitySettings.authorizedClassesByTeacher[selectedTeacherId] || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-surface-subtle p-1 rounded-xl border border-line">
          {[
            { id: 'VISIBILITY', label: 'Visibility & General Settings' },
            { id: 'REMINDERS', label: 'Teacher Reminders & Channels' },
            { id: 'TEMPLATES', label: `Templates (${templates.length})` },
            { id: 'DELIVERY_HISTORY', label: `Delivery History (${deliveryLogs.length})` },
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

        <button
          onClick={() => {
            resetReminderDefaults();
            setBanner({ type: 'ok', text: 'Reminder settings & templates reset to institution defaults.' });
          }}
          className="px-3 py-1.5 rounded-xl border border-line bg-surface-card text-xs font-semibold inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
        </button>
      </div>

      {banner && (
        <div className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
          banner.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="underline ml-2">Dismiss</button>
        </div>
      )}

      {/* A. ADMIN TIMETABLE VISIBILITY & GENERAL SETTINGS */}
      {section === 'VISIBILITY' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-surface-card border border-line rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              <h4 className="text-sm font-extrabold text-ink-primary">Admin-Controlled Teacher Timetable Visibility</h4>
            </div>
            <p className="text-xs text-ink-muted">
              Enforced on backend API endpoints (`GET /api/v1/timetable/visible`) as well as Web & Mobile teacher portals.
            </p>

            <div className="space-y-2.5">
              {[
                {
                  mode: 'OWN_ONLY' as TimetableVisibilityMode,
                  title: 'Mode A: Own Timetable Only (Strict Privacy)',
                  desc: 'Teachers only see periods assigned to their own teacher ID. Cannot browse other teachers or complete college timetables.',
                },
                {
                  mode: 'COMPLETE_COLLEGE' as TimetableVisibilityMode,
                  title: 'Mode B: Complete College Timetable',
                  desc: 'Teachers can inspect all published class timetables, subjects, and colleague schedules (read-only).',
                },
                {
                  mode: 'OWN_PLUS_AUTHORIZED_CLASSES' as TimetableVisibilityMode,
                  title: 'Mode C: Own Timetable + Specifically Authorized Classes',
                  desc: 'Teachers see their own schedule plus explicitly authorized class/department timetables.',
                },
              ].map((opt) => (
                <label
                  key={opt.mode}
                  className={`block p-3.5 rounded-xl border cursor-pointer transition-all ${
                    visibilitySettings.mode === opt.mode
                      ? 'bg-indigo-50/70 border-primary'
                      : 'bg-surface-subtle border-line hover:bg-surface-card'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={visibilitySettings.mode === opt.mode}
                      onChange={() => {
                        updateVisibilitySettings({ mode: opt.mode });
                        setBanner({ type: 'ok', text: `Timetable visibility policy updated to ${opt.mode}.` });
                      }}
                    />
                    <span className="text-xs font-bold text-ink-primary">{opt.title}</span>
                  </div>
                  <p className="text-[11px] text-ink-secondary mt-1 ml-5">{opt.desc}</p>
                </label>
              ))}
            </div>

            {visibilitySettings.mode === 'OWN_PLUS_AUTHORIZED_CLASSES' && (
              <div className="p-3.5 rounded-xl bg-surface-subtle border border-line space-y-2 text-xs">
                <div className="font-bold text-ink-primary">Authorize Extra Classes for Specific Teacher:</div>
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white font-semibold"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.department})</option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-2 pt-1">
                  {classes.map((cls) => {
                    const checked = authorizedClassesForTeacher.includes(cls.id);
                    return (
                      <label key={cls.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-line bg-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const nextCls = checked
                              ? authorizedClassesForTeacher.filter((x) => x !== cls.id)
                              : [...authorizedClassesForTeacher, cls.id];
                            updateVisibilitySettings({
                              authorizedClassesByTeacher: {
                                ...visibilitySettings.authorizedClassesByTeacher,
                                [selectedTeacherId]: nextCls,
                              },
                            });
                          }}
                        />
                        <span>{cls.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-line text-xs">
              {[
                { key: 'allowTeachersViewMobile', label: 'View Timetable on Mobile' },
                { key: 'allowTeachersDownload', label: 'Download Timetable CSV/PDF' },
                { key: 'allowTeachersPrint', label: 'Print Timetable' },
                { key: 'allowTeachersViewChanges', label: 'Show Change Highlights' },
                { key: 'allowTeachersViewSubstitutes', label: 'View Substitute Duties' },
                { key: 'allowTeachersViewRoomsAndLabs', label: 'Show Classroom & Lab Allocations' },
                { key: 'allowTeachersViewPreviousVersions', label: 'View Previous Versions' },
                { key: 'allowTeachersCustomizeReminders', label: 'Allow Teachers Customize Reminders' },
              ].map((tog) => (
                <label key={tog.key} className="flex items-center gap-2 p-2 rounded-lg bg-surface-subtle cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean((visibilitySettings as unknown as Record<string, boolean>)[tog.key])}
                    onChange={(e) => updateVisibilitySettings({ [tog.key]: e.target.checked } as any)}
                  />
                  <span className="font-medium text-ink-primary">{tog.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-primary" />
              <h4 className="text-sm font-extrabold text-ink-primary">General, Period & Publication Governance</h4>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Institution Timezone</label>
                <input
                  value={generalSettings.institutionTimezone}
                  onChange={(e) => updateGeneralSettings({ institutionTimezone: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Default Time Format</label>
                <select
                  value={generalSettings.timeFormat}
                  onChange={(e) => updateGeneralSettings({ timeFormat: e.target.value as '12H' | '24H' | 'CUSTOM' })}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-bold"
                >
                  <option value="12H">12-Hour (09:00 AM)</option>
                  <option value="24H">24-Hour (09:00)</option>
                  <option value="CUSTOM">Custom Hour Format</option>
                </select>
              </div>
              {generalSettings.timeFormat === 'CUSTOM' && (
                <div className="col-span-2">
                  <label className="text-[11px] font-bold text-ink-muted block mb-1">Custom Hour Pattern (Tokens: {'{HH}'}, {'{H}'}, {'{hh}'}, {'{mm}'}, {'{AM}'})</label>
                  <input
                    value={generalSettings.customHourFormat || '{HH}:{mm} hrs'}
                    onChange={(e) => updateGeneralSettings({ customHourFormat: e.target.value })}
                    placeholder="e.g. {HH}:{mm} hrs or Hr {hh}:{mm} {AM}"
                    className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-mono"
                  />
                </div>
              )}
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Default Period Duration (min)</label>
                <input
                  type="number"
                  value={generalSettings.defaultPeriodDurationMin}
                  onChange={(e) => updateGeneralSettings({ defaultPeriodDurationMin: Number(e.target.value) || 45 })}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Max Weekly Periods / Teacher</label>
                <input
                  type="number"
                  value={generalSettings.defaultMaxWeeklyPeriodsPerTeacher}
                  onChange={(e) => updateGeneralSettings({ defaultMaxWeeklyPeriodsPerTeacher: Number(e.target.value) || 24 })}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle font-bold"
                />
              </div>
            </div>

            <div className="space-y-2 text-xs pt-2 border-t border-line">
              {[
                { key: 'requireTeacherSubjectMapping', label: 'Require active Teacher-Subject mapping in editor' },
                { key: 'requirePrincipalApprovalToPublish', label: 'Require Principal approval before publishing timetable' },
                { key: 'notifyTeachersOnPublish', label: 'Notify affected teachers immediately on publication' },
                { key: 'notifyStudentsOnPublish', label: 'Notify enrolled students when class schedule publishes' },
                { key: 'allowOverlappingPeriods', label: 'Allow overlapping period exceptions (special electives)' },
              ].map((g) => (
                <label key={g.key} className="flex items-center gap-2 p-2.5 rounded-xl bg-surface-subtle cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean((generalSettings as unknown as Record<string, boolean>)[g.key])}
                    onChange={(e) => updateGeneralSettings({ [g.key]: e.target.checked } as any)}
                  />
                  <span className="font-medium text-ink-primary">{g.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* B. TEACHER REMINDERS, CHANNELS, QUIET HOURS & OVERRIDES */}
      {section === 'REMINDERS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-surface-card border border-line rounded-2xl p-5 space-y-4">
            <h4 className="text-sm font-extrabold text-ink-primary inline-flex items-center gap-1.5">
              <BellRing className="w-4 h-4 text-primary" /> Global Reminder Schedule & Intervals
            </h4>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { key: 'remindersEnabled', label: 'Enable Teacher Reminders' },
                { key: 'allowMultipleReminders', label: 'Multiple Simultaneous Intervals' },
                { key: 'notifyClassStart', label: 'At Class Start Notification' },
                { key: 'notifyClassEnd', label: 'At Class End & Next Period' },
                { key: 'notifyDailyTimetable', label: 'Morning Daily Timetable' },
                { key: 'notifyTimetableChanges', label: 'Timetable Revision Alerts' },
                { key: 'notifySubstitutes', label: 'Substitute Assignment Alerts' },
                { key: 'notifyBreakTransitions', label: 'Break Ending Transitions' },
              ].map((t) => (
                <label key={t.key} className="flex items-center gap-2 p-2 rounded-lg bg-surface-subtle cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean((reminderGlobal as unknown as Record<string, boolean>)[t.key])}
                    onChange={(e) => updateReminderGlobal({ [t.key]: e.target.checked } as any)}
                  />
                  <span className="font-semibold text-ink-primary">{t.label}</span>
                </label>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-line">
              <div className="text-xs font-bold text-ink-primary">Pre-Class Reminder Intervals (Minutes Before):</div>
              <div className="flex flex-wrap gap-2">
                {DEFAULT_INTERVAL_CHOICES.map((m) => {
                  const active = reminderGlobal.intervalsBeforeMin.includes(m);
                  return (
                    <button
                      key={m}
                      onClick={() => toggleInterval(m)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        active ? 'bg-slate-900 text-white border-slate-900' : 'bg-surface-subtle text-ink-secondary border-line'
                      }`}
                    >
                      {m === 0 ? 'At Class Start' : `${m}m before`}
                    </button>
                  );
                })}
                {reminderGlobal.customIntervalsMin.map((m) => (
                  <span key={`cust-${m}`} className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-600 text-white">
                    {m}m (Custom)
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  value={customIntervalInput}
                  onChange={(e) => setCustomIntervalInput(e.target.value)}
                  className="w-24 px-2.5 py-1 text-xs rounded-lg border border-line bg-surface-subtle font-bold"
                  placeholder="Min"
                />
                <button onClick={addCustomInterval} className="px-3 py-1 rounded-lg bg-primary text-white text-xs font-bold">
                  + Add Custom Interval
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-line">
              <div className="text-xs font-bold text-ink-primary">Notification Channels:</div>
              <div className="flex flex-wrap gap-2">
                {CHANNELS.map((ch) => {
                  const on = reminderGlobal.enabledChannels[ch];
                  return (
                    <button
                      key={ch}
                      onClick={() =>
                        updateReminderGlobal({
                          enabledChannels: { ...reminderGlobal.enabledChannels, [ch]: !on },
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                        on ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-surface-subtle text-ink-muted border-line'
                      }`}
                    >
                      {ch.replace(/_/g, ' ')}: {on ? 'ON' : 'OFF'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-line text-xs">
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Daily Morning Schedule</label>
                <input type="time" value={reminderGlobal.dailySummaryTime} onChange={(e) => updateReminderGlobal({ dailySummaryTime: e.target.value })} className="w-full px-2.5 py-1 rounded-lg border border-line bg-surface-subtle font-mono" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1">Quiet Hours Window</label>
                <div className="flex items-center gap-1">
                  <input type="time" value={reminderGlobal.quietHoursStart} onChange={(e) => updateReminderGlobal({ quietHoursStart: e.target.value })} className="w-full px-1.5 py-1 rounded-lg border border-line bg-surface-subtle font-mono text-[11px]" />
                  <span>–</span>
                  <input type="time" value={reminderGlobal.quietHoursEnd} onChange={(e) => updateReminderGlobal({ quietHoursEnd: e.target.value })} className="w-full px-1.5 py-1 rounded-lg border border-line bg-surface-subtle font-mono text-[11px]" />
                </div>
              </div>
            </div>
          </div>

          {/* Individual Teacher Overrides */}
          <div className="bg-surface-card border border-line rounded-2xl p-5 space-y-4">
            <h4 className="text-sm font-extrabold text-ink-primary">Per-Teacher Reminder Overrides & Exceptions</h4>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle font-bold"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.department})</option>
              ))}
            </select>

            <div className="p-4 rounded-xl bg-surface-subtle border border-line space-y-3 text-xs">
              <label className="flex items-center justify-between font-bold text-ink-primary cursor-pointer">
                <span>Enable Reminders for this Faculty Member</span>
                <input
                  type="checkbox"
                  checked={teacherOverride.enabled}
                  onChange={(e) => setTeacherReminderOverride(selectedTeacherId, { enabled: e.target.checked })}
                />
              </label>

              <div>
                <div className="font-bold text-ink-muted mb-1">Override Pre-Class Intervals:</div>
                <div className="flex flex-wrap gap-1.5">
                  {[30, 15, 10, 5].map((m) => {
                    const active = teacherOverride.intervalsBeforeMin.includes(m);
                    return (
                      <button
                        key={m}
                        onClick={() => {
                          const next = active
                            ? teacherOverride.intervalsBeforeMin.filter((x) => x !== m)
                            : [...teacherOverride.intervalsBeforeMin, m];
                          setTeacherReminderOverride(selectedTeacherId, { intervalsBeforeMin: next });
                        }}
                        className={`px-2.5 py-1 rounded-full font-bold ${
                          active ? 'bg-indigo-600 text-white' : 'bg-white border border-line text-ink-secondary'
                        }`}
                      >
                        {m}m
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={teacherOverride.weekendNotifications}
                    onChange={(e) => setTeacherReminderOverride(selectedTeacherId, { weekendNotifications: e.target.checked })}
                  />
                  <span>Weekend Notifications</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={teacherOverride.holidayNotifications}
                    onChange={(e) => setTeacherReminderOverride(selectedTeacherId, { holidayNotifications: e.target.checked })}
                  />
                  <span>Allow Holiday Reminders</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* C. NOTIFICATION TEMPLATES */}
      {section === 'TEMPLATES' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            <strong>Supported Variables:</strong> {ALLOWED_REMINDER_VARIABLES.map((v) => `{{${v}}}`).join(', ')}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((tpl) => (
              <div key={tpl.id} className="bg-surface-card border border-line rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-ink-primary">{tpl.name} ({tpl.key})</span>
                  <button
                    onClick={() => updateTemplate(tpl.id, { enabled: !tpl.enabled })}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      tpl.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tpl.enabled ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>
                <textarea
                  value={tpl.body}
                  rows={3}
                  onChange={(e) => {
                    const res = updateTemplate(tpl.id, { body: e.target.value });
                    if (!res.ok) setBanner({ type: 'err', text: res.error || 'Invalid variable' });
                  }}
                  className="w-full p-2.5 rounded-xl border border-line bg-surface-subtle font-mono text-[11px]"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-ink-muted">Channels: {tpl.channels.join(', ')}</span>
                  <button
                    onClick={() => {
                      sendTestReminder(tpl.key, selectedTeacherId, 'IN_APP');
                      setBanner({ type: 'ok', text: `Sent live test notification using template "${tpl.name}".` });
                    }}
                    className="px-3 py-1 rounded-lg bg-slate-900 text-white font-bold inline-flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Test Send
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* D. DELIVERY HISTORY & ANALYTICS */}
      {section === 'DELIVERY_HISTORY' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-surface-card border border-line rounded-2xl p-4">
              <div className="text-[11px] font-bold text-ink-muted uppercase">Total Dispatched / Queued</div>
              <div className="text-2xl font-extrabold text-ink-primary mt-1">{deliveryLogs.length}</div>
            </div>
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-emerald-700 uppercase">Delivered / Accepted</div>
              <div className="text-2xl font-extrabold text-emerald-800 mt-1">{deliveredCount}</div>
            </div>
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-amber-800 uppercase">Scheduled Pending</div>
              <div className="text-2xl font-extrabold text-amber-900 mt-1">{pendingCount}</div>
            </div>
            <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-red-700 uppercase">Failed (Retryable)</div>
              <div className="text-2xl font-extrabold text-red-800 mt-1">{failedCount}</div>
            </div>
          </div>

          <div className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle">
                <option value="ALL">All Teachers</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <select value={filterChannel} onChange={(e) => setFilterChannel(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle">
                <option value="ALL">All Channels</option>
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-line bg-surface-subtle">
                <option value="ALL">All Statuses</option>
                {['SCHEDULED', 'DELIVERED', 'ACCEPTED_BY_PROVIDER', 'FAILED', 'CANCELLED'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const n = recomputeReminderSchedule('2026-11-30', 'MON');
                  setBanner({ type: 'ok', text: `Scheduled ${n} reminder job(s) from published timetables.` });
                }}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface-subtle font-bold"
              >
                Recompute Jobs
              </button>
              <button
                onClick={() => {
                  const n = processDueRemindersNow();
                  setBanner({ type: 'ok', text: `Background worker processed ${n} scheduled reminder(s).` });
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Run Worker Tick
              </button>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
            {filteredLogs.map((l) => (
              <div key={l.id} className="bg-surface-card border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-1 flex-1 min-w-[260px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-ink-primary">{l.teacherName}</span>
                    <span className="text-ink-muted">• {l.subjectName} ({l.className} {l.sectionId})</span>
                    <span className="px-2 py-0.5 rounded bg-surface-subtle border border-line font-mono text-[10px]">{l.channel}</span>
                  </div>
                  <div className="text-ink-secondary">{l.renderedMessage}</div>
                  <div className="text-[11px] text-ink-muted">
                    {l.reminderType} • Scheduled: {l.scheduledForIso} • Retries: {l.retryCount}
                    {l.failureReason && <span className="text-red-600 ml-2">Error: {l.failureReason}</span>}
                    {l.providerResponse && <span className="text-emerald-700 ml-2">{l.providerResponse}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    l.status === 'DELIVERED' || l.status === 'ACCEPTED_BY_PROVIDER'
                      ? 'bg-emerald-50 text-emerald-700'
                      : l.status === 'FAILED'
                      ? 'bg-red-100 text-red-700'
                      : l.status === 'CANCELLED'
                      ? 'bg-slate-100 text-slate-500'
                      : 'bg-amber-50 text-amber-800'
                  }`}>
                    {l.status}
                  </span>
                  {l.status === 'FAILED' && (
                    <button
                      onClick={() => retryFailedDelivery(l.id)}
                      className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
