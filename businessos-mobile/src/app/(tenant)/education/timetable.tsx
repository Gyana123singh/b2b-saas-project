import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useMobileTimetableStore } from '@/stores/timetable.store';
import { useUiStore } from '@/stores/ui.store';
import {
  cellKey,
  formatTimeDisplay,
  type ITimetableCellAssignment,
  type TimetableVisibilityMode,
  validateTimetableGridConflicts,
} from '@/utils/timetable-engine';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function EducationTimetableScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const {
    classes,
    subjects,
    teachers,
    rooms,
    mappings,
    timetables,
    versions,
    activeTimetableId,
    generalSettings,
    visibilitySettings,
    reminderGlobal,
    deliveryLogs,
    setActiveTimetable,
    createTimetable,
    addPeriodRow,
    deletePeriodRow,
    addDayColumn,
    updateCell,
    copyDayTimetable,
    publishTimetable,
    restoreVersion,
    updateGeneralSettings,
    updateVisibilitySettings,
    updateReminderGlobal,
    sendTestReminder,
    retryFailedReminder,
  } = useMobileTimetableStore();

  const [tab, setTab] = useState<'SCHEDULE' | 'CREATE' | 'MAPPINGS' | 'REMINDERS'>('SCHEDULE');
  const [selectedDay, setSelectedDay] = useState('MON');

  // Cell BottomSheet Editor State
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editStartTime, setEditStartTime] = useState('09:00');
  const [editEndTime, setEditEndTime] = useState('09:45');
  const [editSubjectId, setEditSubjectId] = useState('');
  const [editTeacherId, setEditTeacherId] = useState('');
  const [editRoomId, setEditRoomId] = useState('');

  // Quick Add Row / Column State
  const [newPeriodLabel, setNewPeriodLabel] = useState('Period 5');
  const [newStart, setNewStart] = useState('12:30');
  const [newEnd, setNewEnd] = useState('13:15');
  const [newDayName, setNewDayName] = useState('');

  // Create Timetable Form
  const [createName, setCreateName] = useState('');
  const [createClassId, setCreateClassId] = useState(classes[0]?.id ?? 'cls-xi-sci');
  const [createSection, setCreateSection] = useState('B');
  const [createDuration, setCreateDuration] = useState('45');

  const tt = useMemo(
    () => timetables.find((t) => t.id === activeTimetableId) ?? timetables[0],
    [timetables, activeTimetableId],
  );

  const conflictReport = useMemo(() => {
    if (!tt) return { conflicts: [], unassignedCount: 0, isPublishReady: true };
    return validateTimetableGridConflicts({
      timetable: tt,
      otherTimetables: timetables,
      teachers,
      mappings,
      requireTeacherSubjectMapping: generalSettings.requireTeacherSubjectMapping,
    });
  }, [tt, timetables, teachers, mappings, generalSettings.requireTeacherSubjectMapping]);

  const eligibleSubjects = useMemo(
    () =>
      tt
        ? subjects.filter(
            (s) => s.streams.includes(tt.stream) && (s.eligibleClasses.length === 0 || s.eligibleClasses.includes(tt.classId)),
          )
        : subjects,
    [subjects, tt],
  );

  const eligibleTeachers = useMemo(() => {
    if (!tt || !editSubjectId) return [];
    const allowedIds = new Set(
      mappings
        .filter(
          (m) =>
            m.active &&
            m.subjectId === editSubjectId &&
            (m.stream === tt.stream || m.stream === 'ALL') &&
            (m.classId === tt.classId || m.classId === 'ALL'),
        )
        .map((m) => m.teacherId),
    );
    return teachers.filter((t) => allowedIds.has(t.id));
  }, [tt, editSubjectId, mappings, teachers]);

  const openCellEditor = (rowId: string, existing?: ITimetableCellAssignment) => {
    const row = tt?.rows.find((r) => r.id === rowId);
    setEditingRowId(rowId);
    setEditStartTime(existing?.startTime || row?.startTime || '09:00');
    setEditEndTime(existing?.endTime || row?.endTime || '09:45');
    setEditSubjectId(existing?.subjectId || '');
    setEditTeacherId(existing?.teacherId || '');
    setEditRoomId(existing?.roomId || tt?.defaultRoomId || 'rm-101');
  };

  const handleSaveCell = () => {
    if (!tt || !editingRowId) return;
    if (editStartTime >= editEndTime) {
      showToast('Invalid Time', 'Start time must be before end time.', 'error');
      return;
    }
    const sub = subjects.find((s) => s.id === editSubjectId);
    const tch = teachers.find((t) => t.id === editTeacherId);
    const rm = rooms.find((r) => r.id === editRoomId);

    updateCell(tt.id, editingRowId, selectedDay, {
      startTime: editStartTime,
      endTime: editEndTime,
      subjectId: sub?.id,
      subjectName: sub?.name,
      teacherId: tch?.id,
      teacherName: tch?.name,
      roomId: rm?.id,
      roomName: rm?.name,
    });
    setEditingRowId(null);
    showToast('Cell Saved', `${selectedDay} period updated cleanly.`, 'success');
  };

  const handlePublish = () => {
    if (!tt) return;
    const res = publishTimetable(tt.id, 'Published from Mobile Timetable Console');
    if (!res.ok) {
      showToast('Publish Blocked', res.error || 'Unresolved conflicts detected.', 'error');
      return;
    }
    showToast('Timetable Published', `${tt.name} v${tt.version + (tt.status === 'PUBLISHED' ? 1 : 0)} live for Teachers & Students.`, 'success');
  };

  return (
    <ScreenShell
      title="Dynamic Timetable Command"
      subtitle={`Excel Grid, Conflicts, Visibility (${visibilitySettings.mode}) & Reminders`}
      showBack
      rightSlot={
        <PrimaryButton label="Publish" leftIcon="Send" compact onPress={handlePublish} />
      }
    >
      <SimulatedBanner text="Tap any period row to edit start/end time, filtered Subject & eligible Teacher" />

      {/* Top KPIs */}
      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Timetables" value={String(timetables.length)} trend={`${timetables.filter((t) => t.status === 'PUBLISHED').length} published`} trendTone="success" icon="CalendarCheck" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Conflicts" value={String(conflictReport.conflicts.length)} trend={conflictReport.isPublishReady ? 'Publish Ready' : 'Action needed'} trendTone={conflictReport.conflicts.length > 0 ? 'danger' : 'success'} icon="AlertTriangle" />
        </View>
      </View>

      <SegmentedControl
        options={[
          { key: 'SCHEDULE', label: 'Editor' },
          { key: 'CREATE', label: 'Create' },
          { key: 'MAPPINGS', label: 'Mappings' },
          { key: 'REMINDERS', label: 'Settings' },
        ]}
        value={tab}
        onChange={(v) => setTab(v as typeof tab)}
      />

      {/* TAB 1: MOBILE RESPONSIVE DYNAMIC SCHEDULE EDITOR */}
      {tab === 'SCHEDULE' && tt && (
        <View style={{ gap: Spacing.md }}>
          {/* Active Timetable Selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {timetables.map((item) => {
              const active = item.id === tt.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setActiveTimetable(item.id)}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? colors.primary : colors.surfaceSubtle, borderColor: active ? colors.primary : colors.border },
                  ]}
                >
                  <Text style={[Typography.caption, { color: active ? '#FFF' : colors.text, fontWeight: '700' }]}>
                    {item.className} {item.sectionId} ({item.status})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Working Day Selector Columns */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {tt.columns.map((c) => {
              const active = selectedDay === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setSelectedDay(c.id)}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? colors.text : colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[Typography.caption, { color: active ? colors.background : colors.text, fontWeight: '700' }]}>
                    {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Hour Format & Custom Hour Selector */}
          <View style={{ gap: 8 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {(['12H', '24H', 'CUSTOM'] as const).map((fmt) => {
                const active = generalSettings.timeFormat === fmt;
                return (
                  <TouchableOpacity
                    key={fmt}
                    onPress={() => updateGeneralSettings({ timeFormat: fmt })}
                    style={[
                      styles.chip,
                      { backgroundColor: active ? colors.primary : colors.surfaceSubtle, borderColor: active ? colors.primary : colors.border },
                    ]}
                  >
                    <Text style={[Typography.caption, { color: active ? '#FFF' : colors.text, fontWeight: '700' }]}>
                      {fmt === 'CUSTOM' ? 'Custom Hour' : fmt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            {generalSettings.timeFormat === 'CUSTOM' && (
              <TextInput
                value={generalSettings.customHourFormat || '{HH}:{mm} hrs'}
                onChangeText={(val) => updateGeneralSettings({ customHourFormat: val })}
                placeholder="Custom Hour Pattern e.g. {HH}:{mm} hrs"
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
              />
            )}
          </View>

          {/* Period Rows Cards (Tap to Edit Cell) */}
          {tt.rows.map((row) => {
            const cell = tt.cells[cellKey(row.id, selectedDay)];
            const isBreak = row.rowType === 'BREAK' || row.rowType === 'LUNCH' || row.rowType === 'ASSEMBLY';
            const rowConflicts = conflictReport.conflicts.filter((c) => c.rowId === row.id && (!c.columnId || c.columnId === selectedDay));

            return (
              <DataCard key={row.id} onPress={() => openCellEditor(row.id, cell)} style={{ gap: 6 }}>
                <View style={styles.rowBetween}>
                  <StatusBadge label={row.label} tone={isBreak ? 'warning' : 'primary'} showIcon={false} />
                  <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
                    {formatTimeDisplay(cell?.startTime || row.startTime, generalSettings.timeFormat, generalSettings.customHourFormat)} – {formatTimeDisplay(cell?.endTime || row.endTime, generalSettings.timeFormat, generalSettings.customHourFormat)}
                  </Text>
                </View>

                {isBreak && !cell?.subjectName ? (
                  <Text style={[Typography.bodyMedium, { color: colors.warning }]}>{row.label} (Non-Teaching)</Text>
                ) : (
                  <>
                    <Text style={[Typography.h3, { color: colors.text }]}>{cell?.subjectName || 'Tap to Assign Subject'}</Text>
                    <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                      {cell?.teacherName || 'No teacher assigned'} • {cell?.roomName || 'Room TBD'}
                    </Text>
                  </>
                )}

                {rowConflicts.length > 0 && (
                  <Text style={[Typography.caption, { color: colors.danger, fontWeight: '700' }]}>
                    ⚠ {rowConflicts[0].message}
                  </Text>
                )}
              </DataCard>
            );
          })}

          {/* Dynamic Row & Column Structure Controls */}
          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Customize Structure & Quick Copy</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={newPeriodLabel}
                onChangeText={setNewPeriodLabel}
                placeholder="Period Name"
                style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
              />
              <TextInput
                value={newStart}
                onChangeText={setNewStart}
                placeholder="HH:mm"
                style={[styles.input, { width: 72, color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
              />
              <TextInput
                value={newEnd}
                onChangeText={setNewEnd}
                placeholder="HH:mm"
                style={[styles.input, { width: 72, color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="+ Add Period Row"
                  compact
                  onPress={() => {
                    addPeriodRow(tt.id, newPeriodLabel || 'Extra Period', 'TEACHING_PERIOD', newStart, newEnd);
                    showToast('Row Added', `${newPeriodLabel} appended to grid.`, 'success');
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SecondaryButton
                  label="Copy Day → TUE"
                  compact
                  onPress={() => {
                    copyDayTimetable(tt.id, selectedDay, 'TUE');
                    showToast('Day Copied', `Copied ${selectedDay} periods into TUE.`, 'success');
                  }}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <TextInput
                value={newDayName}
                onChangeText={setNewDayName}
                placeholder="Add Custom Day Column (e.g. Sunday)"
                style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
              />
              <SecondaryButton
                label="+ Col"
                compact
                onPress={() => {
                  if (!newDayName.trim()) return;
                  addDayColumn(tt.id, newDayName.trim());
                  setNewDayName('');
                  showToast('Column Added', 'New day/session column added.', 'success');
                }}
              />
            </View>
          </DataCard>
        </View>
      )}

      {/* TAB 2: CREATE NEW TIMETABLE CONFIGURATION */}
      {tab === 'CREATE' && (
        <DataCard style={{ gap: Spacing.md }}>
          <Text style={[Typography.h3, { color: colors.text }]}>Create Class / Stream / Exam Timetable</Text>
          <TextInput
            value={createName}
            onChangeText={setCreateName}
            placeholder="Timetable Name (e.g. Class XI Science Sec B)"
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}
          />
          <Text style={[Typography.caption, { color: colors.textMuted }]}>Select Target Class:</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {classes.map((c) => (
              <TouchableOpacity
                key={c.id}
                onPress={() => setCreateClassId(c.id)}
                style={[styles.chip, { backgroundColor: createClassId === c.id ? colors.primary : colors.surfaceSubtle, borderColor: colors.border }]}
              >
                <Text style={[Typography.caption, { color: createClassId === c.id ? '#FFF' : colors.text, fontWeight: '700' }]}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={createSection} onChangeText={setCreateSection} placeholder="Section" style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]} />
            <TextInput value={createDuration} onChangeText={setCreateDuration} placeholder="Min" keyboardType="numeric" style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]} />
          </View>
          <PrimaryButton
            label="Generate Mobile Timetable Grid"
            onPress={() => {
              const cls = classes.find((c) => c.id === createClassId);
              createTimetable({
                name: createName.trim() || `${cls?.name} Sec ${createSection}`,
                stream: cls?.stream || 'SCIENCE',
                classId: createClassId,
                sectionId: createSection || 'A',
                timetableType: 'REGULAR',
                preset: 'MON_SAT',
                durationMin: Number(createDuration) || 45,
              });
              setCreateName('');
              setTab('SCHEDULE');
              showToast('Created', 'Editable timetable ready.', 'success');
            }}
          />
        </DataCard>
      )}

      {/* TAB 3: TEACHER-SUBJECT MAPPINGS, SUBSTITUTES & VERSIONS */}
      {tab === 'MAPPINGS' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Active Teacher-Subject Mappings ({mappings.length})</Text>
            {mappings.map((m) => {
              const t = teachers.find((x) => x.id === m.teacherId);
              const s = subjects.find((x) => x.id === m.subjectId);
              return (
                <View key={m.id} style={[styles.subRow, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{t?.name} → {s?.name}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>Stream {m.stream} • Max {m.maxWeeklyPeriods} p/wk</Text>
                </View>
              );
            })}
          </DataCard>

          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Version History & Instant Restore</Text>
            {versions.map((v) => (
              <View key={v.id} style={[styles.rowBetween, { paddingVertical: 6 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>v{v.version} • {v.publishedAt}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>{v.changeSummary}</Text>
                </View>
                <SecondaryButton
                  label="Restore"
                  compact
                  onPress={() => {
                    restoreVersion(v.timetableId, v.version);
                    showToast('Restored', `Timetable restored from v${v.version}.`, 'success');
                  }}
                />
              </View>
            ))}
          </DataCard>
        </View>
      )}

      {/* TAB 4: VISIBILITY POLICY & TEACHER REMINDERS + DELIVERY HISTORY */}
      {tab === 'REMINDERS' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Teacher Timetable Visibility Policy</Text>
            {(['OWN_ONLY', 'COMPLETE_COLLEGE', 'OWN_PLUS_AUTHORIZED_CLASSES'] as TimetableVisibilityMode[]).map((mode) => {
              const active = visibilitySettings.mode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  onPress={() => {
                    updateVisibilitySettings({ mode });
                    showToast('Policy Saved', `Teacher visibility mode set to ${mode}.`, 'success');
                  }}
                  style={[styles.subRow, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.surfaceElevated : colors.surfaceSubtle }]}
                >
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{mode.replace(/_/g, ' ')}</Text>
                  <Text style={[Typography.caption, { color: colors.primary }]}>{active ? 'ACTIVE POLICY' : 'Tap to Enable'}</Text>
                </TouchableOpacity>
              );
            })}
          </DataCard>

          <DataCard style={{ gap: Spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>Teacher Reminder Automation</Text>
              <StatusBadge label={reminderGlobal.remindersEnabled ? 'ACTIVE' : 'PAUSED'} tone={reminderGlobal.remindersEnabled ? 'success' : 'neutral'} />
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Intervals: {reminderGlobal.intervalsBeforeMin.join('m, ')}m before • Quiet Hours: {reminderGlobal.quietHoursStart}–{reminderGlobal.quietHoursEnd}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label={reminderGlobal.remindersEnabled ? 'Pause Reminders' : 'Enable Reminders'}
                  compact
                  onPress={() => updateReminderGlobal({ remindersEnabled: !reminderGlobal.remindersEnabled })}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SecondaryButton
                  label="Send Test Push"
                  compact
                  onPress={() => {
                    sendTestReminder('tch-1');
                    showToast('Test Dispatched', 'Mobile push test recorded in delivery history.', 'success');
                  }}
                />
              </View>
            </View>
          </DataCard>

          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Reminder Delivery History ({deliveryLogs.length})</Text>
            {deliveryLogs.slice(0, 8).map((log) => (
              <View key={log.id} style={[styles.subRow, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
                <View style={styles.rowBetween}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{log.teacherName} • {log.channel}</Text>
                  <StatusBadge label={log.status} tone={log.status === 'DELIVERED' || log.status === 'ACCEPTED_BY_PROVIDER' ? 'success' : log.status === 'FAILED' ? 'danger' : 'warning'} showIcon={false} />
                </View>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>{log.renderedMessage}</Text>
                {log.status === 'FAILED' && (
                  <View style={{ marginTop: 6, alignItems: 'flex-start' }}>
                    <PrimaryButton label="Retry Failed Delivery" compact onPress={() => retryFailedReminder(log.id)} />
                  </View>
                )}
              </View>
            ))}
          </DataCard>
        </View>
      )}

      {/* BOTTOM SHEET CELL EDITOR */}
      <BottomSheet
        visible={Boolean(editingRowId)}
        onClose={() => setEditingRowId(null)}
        title={`Edit ${selectedDay} Slot`}
      >
        <View style={{ gap: Spacing.md }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.caption, { color: colors.textMuted, marginBottom: 4 }]}>Start (HH:mm)</Text>
              <TextInput value={editStartTime} onChangeText={setEditStartTime} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.caption, { color: colors.textMuted, marginBottom: 4 }]}>End (HH:mm)</Text>
              <TextInput value={editEndTime} onChangeText={setEditEndTime} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]} />
            </View>
          </View>

          <View>
            <Text style={[Typography.caption, { color: colors.textMuted, marginBottom: 4 }]}>Subject ({tt?.stream}):</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {eligibleSubjects.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => {
                    setEditSubjectId(s.id);
                    setEditTeacherId('');
                  }}
                  style={[styles.chip, { backgroundColor: editSubjectId === s.id ? colors.primary : colors.surfaceSubtle, borderColor: colors.border }]}
                >
                  <Text style={[Typography.caption, { color: editSubjectId === s.id ? '#FFF' : colors.text, fontWeight: '700' }]}>{s.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View>
            <Text style={[Typography.caption, { color: colors.textMuted, marginBottom: 4 }]}>
              Eligible Teacher (Mapped to Subject):
            </Text>
            {editSubjectId && eligibleTeachers.length === 0 ? (
              <Text style={[Typography.caption, { color: colors.warning }]}>No active teacher mapped for this subject.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {eligibleTeachers.map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => setEditTeacherId(t.id)}
                    style={[styles.chip, { backgroundColor: editTeacherId === t.id ? colors.primary : colors.surfaceSubtle, borderColor: colors.border }]}
                  >
                    <Text style={[Typography.caption, { color: editTeacherId === t.id ? '#FFF' : colors.text, fontWeight: '700' }]}>{t.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          <View>
            <Text style={[Typography.caption, { color: colors.textMuted, marginBottom: 4 }]}>Room / Lab:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {rooms.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  onPress={() => setEditRoomId(r.id)}
                  style={[styles.chip, { backgroundColor: editRoomId === r.id ? colors.text : colors.surfaceSubtle, borderColor: colors.border }]}
                >
                  <Text style={[Typography.caption, { color: editRoomId === r.id ? colors.background : colors.text, fontWeight: '700' }]}>{r.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <PrimaryButton label="Save Cell Assignment" onPress={handleSaveCell} />
            </View>
            {tt && tt.rows.length > 1 && editingRowId && (
              <SecondaryButton
                label="Delete Row"
                onPress={() => {
                  deletePeriodRow(tt.id, editingRowId);
                  setEditingRowId(null);
                  showToast('Row Removed', 'Period row deleted.', 'info');
                }}
              />
            )}
          </View>
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13 },
  subRow: { padding: Spacing.sm, borderRadius: Radii.md, borderWidth: 1, gap: 2 },
});
