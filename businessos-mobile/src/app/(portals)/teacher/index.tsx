import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IStudentRecord } from '@/mocks/education';
import { HomeworkAssignmentSchema } from '@/schemas/validation';
import { useAuthStore } from '@/stores/auth.store';
import { useEducationStore } from '@/stores/education.store';
import { useMobileTimetableStore } from '@/stores/timetable.store';
import { useExaminationMobileStore } from '@/stores/examination.store';
import { useUiStore } from '@/stores/ui.store';
import { filterVisibleTimetablesForViewer, formatTimeDisplay } from '@/utils/timetable-engine';
import { Spacing, Typography } from '@/theme/tokens';

type HwForm = z.infer<typeof HomeworkAssignmentSchema>;

export default function TeacherPortalScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const students = useEducationStore((s) => s.students);
  const homeworks = useEducationStore((s) => s.homeworks);
  const publishHomework = useEducationStore((s) => s.publishHomework);
  const showToast = useUiStore((s) => s.showToast);

  const ttTimetables = useMobileTimetableStore((s) => s.timetables);
  const ttSubstitutes = useMobileTimetableStore((s) => s.substitutes);
  const ttVisibility = useMobileTimetableStore((s) => s.visibilitySettings);
  const ttGeneral = useMobileTimetableStore((s) => s.generalSettings);
  const ttReminders = useMobileTimetableStore((s) => s.reminderGlobal);
  const ttOverrides = useMobileTimetableStore((s) => s.teacherOverrides);
  const setTeacherOverride = useMobileTimetableStore((s) => s.setTeacherOverride);

  const [tab, setTab] = useState<'CLASSROOM' | 'TIMETABLE' | 'PLANNER' | 'AI' | 'DUTIES'>('CLASSROOM');
  const [ttDay, setTtDay] = useState('MON');
  const [selectedStudent, setSelectedStudent] = useState<IStudentRecord | null>(null);
  const [hwOpen, setHwOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState<'OUTLINE' | 'QUIZ' | 'RUBRIC'>('OUTLINE');

  const isClassTeacher = activeRoleId === 'EDU_CLASS_TEACHER';

  const { control, handleSubmit, reset } = useForm<HwForm>({
    resolver: zodResolver(HomeworkAssignmentSchema),
    defaultValues: { title: '', classLabel: 'Grade 10 - Section A', maxMarks: '25', dueDate: '2026-12-03', instructions: '' },
  });

  const onPublishHw = handleSubmit((vals) => {
    publishHomework({
      title: vals.title,
      classLabel: vals.classLabel,
      maxMarks: Number(vals.maxMarks),
      dueDate: vals.dueDate,
      instructions: vals.instructions,
    });
    showToast('Homework Published', `${vals.title} posted to Student & Parent Portals.`, 'success');
    reset();
    setHwOpen(false);
  });

  const aiSampleOutput =
    aiTopic === 'OUTLINE'
      ? '45-Min Physics Micro-Lesson: Faraday Induction\n1. Hook (5m): Coil + magnet smartphone compass deflection\n2. Direct Concept (15m): Magnetic flux formula & Lenz opposition rule\n3. Lab Pairs (15m): Compare 50-turn vs 200-turn EMF peaks\n4. Exit Ticket (10m): 3 real-world generator prompts.'
      : aiTopic === 'QUIZ'
        ? '5-Question Formative Check (Grade 10 Physics):\nQ1. Define SI unit of magnetic flux (Weber).\nQ2. What reverses induced current direction?\nQ3. Calculate EMF when flux changes 0.8 Wb in 0.2s.\nQ4. Contrast step-up vs step-down transformer turns.\nQ5. Practical safety rule in DC solenoid labs.'
        : 'Lab Report Rubric (20 Marks):\n• Hypothesis & Apparatus Diagram (4 pts)\n• Accuracy of Coil Data Table (6 pts)\n• Flux vs Time Graph Plot (5 pts)\n• Error Analysis & Real-World Link (5 pts).';

  return (
    <ScreenShell
      title={isClassTeacher ? 'Class Teacher Workspace' : 'Teacher Portal'}
      subtitle={isClassTeacher ? 'Grade 10-A Homeroom & Pastoral Lead' : '22-Module Faculty Classroom Cockpit'}
      showBack
      rightSlot={
        <PrimaryButton label="Attendance" leftIcon="CalendarCheck" compact onPress={() => router.push('/(tenant)/education/attendance' as never)} />
      }
    >
      <SimulatedBanner text="Unified Educator Cockpit — Seating Map, Homework, AI Co-Pilot & Duties" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Assigned Class" value="Grade 10-A" trend={`${students.filter((s) => s.todayStatus === 'P').length}/${students.length} present`} trendTone="success" icon="Users" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Homework Tasks" value={`${homeworks.length}`} trend="29/38 submitted" trendTone="info" icon="BookOpen" />
        </View>
      </View>

      <SegmentedControl
        options={[
          { key: 'CLASSROOM', label: 'Seating' },
          { key: 'TIMETABLE', label: 'Timetable' },
          { key: 'PLANNER', label: 'Homework' },
          { key: 'AI', label: 'AI Prep' },
          { key: 'DUTIES', label: 'Duties' },
        ]}
        value={tab}
        onChange={(v) => setTab(v as typeof tab)}
      />

      {tab === 'TIMETABLE' && (() => {
        const teacherId = 'tch-1';
        const visibleRes = filterVisibleTimetablesForViewer({
          timetables: ttTimetables,
          visibility: ttVisibility,
          substitutes: ttSubstitutes,
          viewer: { role: 'TEACHER', teacherId },
        });
        const periods = visibleRes.allowed ? visibleRes.periods.filter((p) => p.day === ttDay) : [];
        const prefs = ttOverrides[teacherId] || {
          teacherId,
          enabled: ttReminders.remindersEnabled,
          intervalsBeforeMin: ttReminders.intervalsBeforeMin,
          channels: ['IN_APP', 'MOBILE_PUSH'] as ('IN_APP' | 'MOBILE_PUSH')[],
          dailyScheduleEnabled: true,
          weeklyScheduleEnabled: true,
          weekendNotifications: true,
          holidayNotifications: false,
          managedByAdmin: !ttVisibility.allowTeachersCustomizeReminders,
        };
        const nextPeriod = periods[0];

        return (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 6, borderLeftWidth: 4, borderLeftColor: colors.primary }}>
              <View style={styles.rowBetween}>
                <StatusBadge label={`VISIBILITY: ${ttVisibility.mode}`} tone="info" showIcon={false} />
                <StatusBadge label={nextPeriod ? 'Starts in 15m' : 'Free Slot'} tone={nextPeriod ? 'warning' : 'success'} showIcon={false} />
              </View>
              <Text style={[Typography.h3, { color: colors.text }]}>
                {nextPeriod ? `${nextPeriod.subjectName} — ${nextPeriod.className} ${nextPeriod.sectionId}` : `No Scheduled Class on ${ttDay}`}
              </Text>
              {nextPeriod && (
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {formatTimeDisplay(nextPeriod.startTime, ttGeneral.timeFormat)} – {formatTimeDisplay(nextPeriod.endTime, ttGeneral.timeFormat)}
                  {ttVisibility.allowTeachersViewRoomsAndLabs ? ` • ${nextPeriod.roomName}` : ''}
                </Text>
              )}
            </DataCard>

            <SegmentedControl
              options={[
                { key: 'MON', label: 'Mon' },
                { key: 'TUE', label: 'Tue' },
                { key: 'WED', label: 'Wed' },
                { key: 'THU', label: 'Thu' },
                { key: 'FRI', label: 'Fri' },
                { key: 'SAT', label: 'Sat' },
              ]}
              value={ttDay}
              onChange={setTtDay}
            />

            {periods.map((p, idx) => (
              <DataCard key={`${p.timetableId}-${p.rowId}-${idx}`} style={{ gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{p.subjectName}</Text>
                  <StatusBadge label={p.isSubstitute ? 'SUBSTITUTE' : p.periodLabel} tone={p.isSubstitute ? 'warning' : 'primary'} showIcon={false} />
                </View>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {formatTimeDisplay(p.startTime, ttGeneral.timeFormat)} – {formatTimeDisplay(p.endTime, ttGeneral.timeFormat)} • {p.className} {p.sectionId}
                  {ttVisibility.allowTeachersViewRoomsAndLabs ? ` • ${p.roomName}` : ''}
                </Text>
              </DataCard>
            ))}

            <DataCard style={{ gap: 8 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text }]}>My Class Reminder Alerts</Text>
                <StatusBadge label={ttVisibility.allowTeachersCustomizeReminders ? 'EDITABLE' : 'ADMIN LOCKED'} tone={ttVisibility.allowTeachersCustomizeReminders ? 'success' : 'neutral'} showIcon={false} />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                Active Intervals: {(prefs.intervalsBeforeMin || []).join('m, ')}m before • Push Alerts: {prefs.enabled ? 'ON' : 'OFF'}
              </Text>
              {ttVisibility.allowTeachersCustomizeReminders && (
                <SecondaryButton
                  label={prefs.enabled ? 'Pause My Optional Reminders' : 'Enable My Class Reminders'}
                  compact
                  onPress={() => {
                    setTeacherOverride(teacherId, { enabled: !prefs.enabled });
                    showToast('Saved', `Personal class reminders ${!prefs.enabled ? 'enabled' : 'paused'}.`, 'success');
                  }}
                />
              )}
            </DataCard>
          </View>
        );
      })()}

      {tab === 'CLASSROOM' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>Classroom Seating Chart</Text>
              <StatusBadge label="TAP DESK FOR 360°" tone="primary" />
            </View>
            <View style={styles.seatGrid}>
              {students.map((stu) => {
                const statusColor =
                  stu.todayStatus === 'P' ? colors.success : stu.todayStatus === 'A' ? colors.danger : colors.warning;
                return (
                  <TouchableOpacity
                    key={stu.id}
                    onPress={() => setSelectedStudent(stu)}
                    style={[styles.deskTile, { backgroundColor: colors.surfaceSubtle, borderColor: statusColor }]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[Typography.micro, { color: colors.textMuted }]}>{stu.rollNo}</Text>
                      <StatusBadge label={stu.todayStatus} tone={stu.todayStatus === 'P' ? 'success' : stu.todayStatus === 'A' ? 'danger' : 'warning'} showIcon={false} />
                    </View>
                    <Text style={[Typography.bodyMedium, { color: colors.text }]} numberOfLines={1}>
                      {stu.name}
                    </Text>
                    <Text style={[Typography.caption, { color: colors.textMuted }]}>GPA {stu.gpa.toFixed(1)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </DataCard>

          <SecondaryButton
            label="Enter Term Marks in Report Card Builder"
            leftIcon="FileSpreadsheet"
            onPress={() => router.push('/(tenant)/education/report-card-builder' as never)}
          />
        </View>
      )}

      {tab === 'PLANNER' && (
        <View style={{ gap: Spacing.md }}>
          <PrimaryButton label="Publish New Homework Assignment" leftIcon="Plus" onPress={() => setHwOpen(true)} />
          {homeworks.map((hw) => (
            <DataCard key={hw.id} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text, flex: 1 }]}>{hw.title}</Text>
                <StatusBadge label={`${hw.maxMarks} PTS`} tone="info" />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {hw.classLabel} • Due {hw.dueDate} • {hw.submittedCount}/{hw.totalStudents} Submitted
              </Text>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>{hw.instructions}</Text>
            </DataCard>
          ))}
        </View>
      )}

      {tab === 'AI' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>AI Teaching Assistant (Simulated Local Co-Pilot)</Text>
            <SegmentedControl
              options={[
                { key: 'OUTLINE', label: 'Lesson Plan' },
                { key: 'QUIZ', label: '5-Q Quiz' },
                { key: 'RUBRIC', label: 'Lab Rubric' },
              ]}
              value={aiTopic}
              onChange={(v) => setAiTopic(v as 'OUTLINE' | 'QUIZ' | 'RUBRIC')}
            />
            <View style={[styles.aiBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <Text style={[Typography.body, { color: colors.text }]}>{aiSampleOutput}</Text>
            </View>
            <SecondaryButton
              label="Copy Draft to Weekly Syllabus (Simulated)"
              leftIcon="Check"
              onPress={() => showToast('Draft Saved', 'Saved AI prep draft to Lesson Planner.', 'success')}
            />
          </DataCard>
        </View>
      )}

      {tab === 'DUTIES' && (
        <View style={{ gap: Spacing.md }}>
          <TeacherExamDutiesSection router={router} colors={colors} />
          <DataCard style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>Substitution & Exam Duties</Text>
              <StatusBadge label="TODAY" tone="warning" />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              • 11:30 AM — Exam Hall A Invigilation (PHY-101 Mid-Term){'\n'}
              • 02:15 PM — Grade 8-B Substitution (Lab Coverage)
            </Text>
          </DataCard>
          <DataCard style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>Faculty CPD & Leave Balance</Text>
              <StatusBadge label="18 CPD HRS" tone="success" />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Casual Leave: 6 days remaining • Medical Leave: 10 days
            </Text>
            <SecondaryButton
              label="Submit Simulated Leave Request"
              compact
              onPress={() => showToast('Leave Submitted', 'Routed to Principal Approval Inbox (simulated).', 'success')}
            />
          </DataCard>
        </View>
      )}

      <BottomSheet
        visible={Boolean(selectedStudent)}
        title={selectedStudent?.name ?? 'Student 360'}
        subtitle={selectedStudent ? `${selectedStudent.rollNo} • ${selectedStudent.batch}` : undefined}
        onClose={() => setSelectedStudent(null)}
      >
        {selectedStudent ? (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 4 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>Academic Standing</Text>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>
                GPA: {selectedStudent.gpa.toFixed(2)} • Attendance: {selectedStudent.attendancePct}% • Strength: {selectedStudent.learningStrength}
              </Text>
            </DataCard>
            <DataCard style={{ gap: 4 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>Teacher Observations</Text>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>{selectedStudent.notes}</Text>
            </DataCard>
            <PrimaryButton
              label="Call / Notify Guardian (Simulated)"
              leftIcon="MessageSquare"
              onPress={() => {
                showToast('Guardian Notified', `Sent progress note to ${selectedStudent.guardianName}.`, 'info');
                setSelectedStudent(null);
              }}
            />
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet visible={hwOpen} title="Publish Assignment" subtitle="Validated with Zod HomeworkAssignmentSchema" onClose={() => setHwOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="title" label="Assignment Title" />
          <FormField control={control} name="classLabel" label="Target Class / Batch" />
          <FormField control={control} name="maxMarks" label="Max Marks" keyboardType="numeric" />
          <FormField control={control} name="dueDate" label="Due Date" />
          <FormField control={control} name="instructions" label="Instructions" multiline />
          <PrimaryButton label="Publish Homework" onPress={onPublishHw} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

function TeacherExamDutiesSection({ router, colors }: { router: ReturnType<typeof useRouter>; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  const duties = useExaminationMobileStore((s) => s.invigilators);
  const exams = useExaminationMobileStore((s) => s.examinations);
  return (
    <DataCard style={{ gap: Spacing.xs }}>
      <View style={styles.rowBetween}>
        <Text style={[Typography.h3, { color: colors.text }]}>Exam Invigilation & Marks ({duties.length})</Text>
        <StatusBadge label="VERIFIED" tone="info" />
      </View>
      {duties.map((d) => (
        <Text key={d.id} style={[Typography.caption, { color: colors.textSecondary }]}>
          • {d.examDate} ({d.dutyStartTime}–{d.dutyEndTime}) — Room {d.roomNumber} ({d.subjectName})
        </Text>
      ))}
      <PrimaryButton
        label={`Open Marks Sheet (${exams[0]?.code || 'HY'})`}
        compact
        onPress={() => router.push('/(tenant)/education/examinations' as never)}
      />
    </DataCard>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  seatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  deskTile: { width: '48%', padding: 10, borderRadius: 12, borderWidth: 1.5, gap: 4 },
  aiBox: { padding: 12, borderRadius: 12, borderWidth: 1 },
});
