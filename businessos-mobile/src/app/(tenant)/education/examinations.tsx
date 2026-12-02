import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useExaminationMobileStore } from '@/stores/examination.store';
import { useUiStore } from '@/stores/ui.store';
import type { SeatingStrategy } from '@/utils/examination-engine';
import { Radii, Spacing, Typography } from '@/theme/tokens';

type MobileExamTab = 'SCHEDULE' | 'SEATING' | 'DUTIES' | 'MARKS' | 'RESULTS';

const QuickExamSchema = z.object({
  title: z.string().trim().min(3, 'Examination title required'),
  code: z.string().trim().min(2, 'Unique code required'),
  startDate: z.string().trim().min(4, 'Start date required'),
});

type QuickExamForm = z.infer<typeof QuickExamSchema>;

export default function EducationExaminationsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const store = useExaminationMobileStore();
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState<MobileExamTab>('SCHEDULE');
  const [openCreate, setOpenCreate] = useState(false);
  const [strategy, setStrategy] = useState<SeatingStrategy>('ROLL_SEQUENTIAL');
  const [selectedSubIdx, setSelectedSubIdx] = useState(0);

  const { control, handleSubmit, reset } = useForm<QuickExamForm>({
    resolver: zodResolver(QuickExamSchema),
    defaultValues: { title: '', code: 'PB1-2026', startDate: '2026-12-08' },
  });

  const activeExam = useMemo(
    () => store.examinations.find((e) => e.id === store.activeExamId) || store.examinations[0],
    [store.examinations, store.activeExamId]
  );

  const examSeats = store.seatingAllocations.filter((a) => a.examId === activeExam?.id);
  const examDuties = store.invigilators.filter((d) => d.examId === activeExam?.id);
  const examResults = store.results.filter((r) => r.examId === activeExam?.id);
  const activeSubject = activeExam?.subjects[selectedSubIdx] || activeExam?.subjects[0];

  const onSaveExam = handleSubmit((vals) => {
    store.createExamination({
      name: vals.title,
      code: vals.code,
      category: 'HALF_YEARLY',
      startDate: vals.startDate,
      endDate: vals.startDate,
    });
    showToast('Examination Created', `${vals.title} added to active schedules.`, 'success');
    reset();
    setOpenCreate(false);
  });

  return (
    <ScreenShell
      title="Examination Command"
      subtitle={`${store.examinations.length} Exams • ${examSeats.length} Seated`}
      showBack
      rightSlot={
        <PrimaryButton
          label="Seating Planner"
          compact
          onPress={() => router.push('/(tenant)/education/seating-planner' as never)}
        />
      }
    >
      <SimulatedBanner text="Unified Timetable, Auto-Seating, Invigilation, Component Marks & Locked Results" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
        {(['SCHEDULE', 'SEATING', 'DUTIES', 'MARKS', 'RESULTS'] as MobileExamTab[]).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tabPill,
              {
                backgroundColor: tab === t ? colors.primary : colors.surface,
                borderColor: tab === t ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={[Typography.micro, { color: tab === t ? '#fff' : colors.text }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {tab === 'SCHEDULE' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.xs }}>
            <Text style={[Typography.h3, { color: colors.text }]}>{activeExam?.name}</Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              Code {activeExam?.code} • Status {activeExam?.status} • Result {activeExam?.resultStatus}
            </Text>
          </DataCard>
          {(activeExam?.subjects || []).map((paper) => (
            <DataCard key={paper.id} style={{ gap: Spacing.xs }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                  {paper.subjectName} ({paper.subjectCode})
                </Text>
                <StatusBadge label={paper.roomName || 'H-101'} tone="info" />
              </View>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                {paper.examDate} • {paper.startTime}–{paper.endTime} • Max {paper.maxMarks} (
                {paper.components.map((c) => `${c.key} ${c.maxMarks}`).join(' + ')})
              </Text>
            </DataCard>
          ))}
        </View>
      )}

      {tab === 'SEATING' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>Auto-Seating Strategy</Text>
            <View style={styles.chipWrap}>
              {(['ROLL_SEQUENTIAL', 'CLASS_WISE', 'MIXED_CLASS'] as SeatingStrategy[]).map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStrategy(st)}
                  style={[
                    styles.smallChip,
                    { backgroundColor: strategy === st ? colors.primary : colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[Typography.micro, { color: strategy === st ? '#fff' : colors.text }]}>
                    {st.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <PrimaryButton
              label="Regenerate Room Seating"
              onPress={() => {
                if (!activeExam) return;
                const r = store.generateSeating(activeExam.id, strategy, 1);
                showToast('Seating Generated', `${r.allocated} candidates seated (${r.unallocated} unallocated).`, 'success');
              }}
            />
          </DataCard>
          {examSeats.map((a) => (
            <DataCard key={a.id} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{a.studentName}</Text>
                <StatusBadge label={`${a.roomNumber} • ${a.seatLabel}`} tone="success" />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {a.rollNo} • {a.className} ({a.sectionId})
              </Text>
            </DataCard>
          ))}
        </View>
      )}

      {tab === 'DUTIES' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.text, flex: 1 }]}>
              Allow Subject Teacher Invigilate Own Paper
            </Text>
            <Switch
              value={store.settings.allowSubjectTeacherInvigilateOwnSubject}
              onValueChange={(v) => store.updateSettings({ allowSubjectTeacherInvigilateOwnSubject: v })}
            />
          </DataCard>
          <PrimaryButton
            label="Test Own-Subject Policy Guard"
            onPress={() => {
              if (!activeExam) return;
              const res = store.assignInvigilator({
                examId: activeExam.id,
                examDate: '2026-10-12',
                session: 'MORNING',
                subjectId: 'sub-phy',
                subjectName: 'Physics',
                roomId: 'exrm-1',
                roomNumber: 'H-101',
                mainInvigilatorId: 'tch-1',
                mainInvigilatorName: 'Dr. Marcus Sterling',
                reportingTime: '08:40',
                dutyStartTime: '09:00',
                dutyEndTime: '12:00',
                status: 'ASSIGNED',
              });
              showToast(res.ok ? 'Duty Assigned' : 'Policy Blocked', res.ok ? 'Duty added' : res.error || 'Blocked', res.ok ? 'success' : 'error');
            }}
          />
          {examDuties.map((d) => (
            <DataCard key={d.id} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{d.mainInvigilatorName}</Text>
                <StatusBadge label={`Room ${d.roomNumber}`} tone="info" />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {d.subjectName} • {d.examDate} ({d.dutyStartTime}–{d.dutyEndTime})
              </Text>
            </DataCard>
          ))}
        </View>
      )}

      {tab === 'MARKS' && activeSubject && (
        <View style={{ gap: Spacing.md }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
            {(activeExam?.subjects || []).map((s, idx) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => setSelectedSubIdx(idx)}
                style={[
                  styles.smallChip,
                  { backgroundColor: selectedSubIdx === idx ? colors.primary : colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[Typography.micro, { color: selectedSubIdx === idx ? '#fff' : colors.text }]}>{s.subjectCode}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <PrimaryButton
            label={`Approve All ${activeSubject.subjectCode} Marks`}
            onPress={() => {
              if (!activeExam) return;
              store.approveSubjectMarks(activeExam.id, activeSubject.subjectId, 'APPROVED');
              showToast('Marks Approved', `${activeSubject.subjectName} entries verified.`, 'success');
            }}
          />
          {store.candidates.map((stu) => {
            const entry = store.marksEntries.find(
              (m) => m.examId === activeExam?.id && m.subjectId === activeSubject.subjectId && m.studentId === stu.id
            );
            return (
              <DataCard key={stu.id} style={{ gap: Spacing.xs }}>
                <View style={styles.rowBetween}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                    {stu.name} ({stu.rollNo})
                  </Text>
                  <StatusBadge label={`${entry?.obtainedTotal ?? 0}/${activeSubject.maxMarks}`} tone="success" />
                </View>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Approval: {entry?.approvalStatus || 'DRAFT'} •{' '}
                  {activeSubject.components.map((c) => `${c.key}: ${entry?.componentMarks?.[c.key] ?? 0}`).join(' | ')}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    if (!activeExam) return;
                    const comps: Record<string, number> = {};
                    activeSubject.components.forEach((c) => {
                      comps[c.key] = Math.round(c.maxMarks * 0.85);
                    });
                    const res = store.upsertMark({
                      actorRole: 'ADMIN',
                      actorId: 'ADMIN',
                      actorName: 'Principal Office',
                      examId: activeExam.id,
                      subjectConfigId: activeSubject.id,
                      studentId: stu.id,
                      componentMarks: comps,
                      status: 'ENTERED',
                      reason: 'Mobile marks verification update',
                    });
                    showToast(
                      res.ok ? 'Saved' : 'Error',
                      res.ok ? `Recorded 85% across components for ${stu.name}.` : res.error || '',
                      res.ok ? 'success' : 'error'
                    );
                  }}
                >
                  <Text style={[Typography.micro, { color: colors.primary }]}>Quick Fill 85% Marks →</Text>
                </TouchableOpacity>
              </DataCard>
            );
          })}
        </View>
      )}

      {tab === 'RESULTS' && (
        <View style={{ gap: Spacing.md }}>
          <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Calculate Sheet"
                onPress={() => {
                  if (!activeExam) return;
                  const n = store.calculateAndPublish(activeExam.id, false);
                  showToast('Calculated', `Computed class results for ${n} students.`, 'success');
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Publish Results"
                onPress={() => {
                  if (!activeExam) return;
                  const n = store.calculateAndPublish(activeExam.id, true);
                  showToast('Published!', `${n} results & report cards published with frozen grading snapshot.`, 'success');
                }}
              />
            </View>
          </View>
          {examResults.map((r) => (
            <DataCard key={r.id} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{r.studentName}</Text>
                <StatusBadge label={`${r.overallPercentage.toFixed(1)}% (${r.overallGrade})`} tone={r.overallResult === 'PASS' ? 'success' : 'danger'} />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {r.rollNo} • {r.totalObtained}/{r.totalMax} • {r.overallResult} ({r.approvalStatus})
              </Text>
            </DataCard>
          ))}
        </View>
      )}

      <FloatingActionButton label="Create Exam" icon="Plus" onPress={() => setOpenCreate(true)} />
      <BottomSheet visible={openCreate} onClose={() => setOpenCreate(false)} title="Create Examination">
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="title" label="Examination Title" placeholder="Pre-Board Examination 2026" />
          <FormField control={control} name="code" label="Examination Code" placeholder="PB1-2026" />
          <FormField control={control} name="startDate" label="Start Date" placeholder="2026-12-08" />
          <PrimaryButton label="Create & Generate Schedule" onPress={onSaveExam} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  tabRow: { flexDirection: 'row', gap: Spacing.xs, paddingVertical: 4 },
  tabPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radii.full, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  smallChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radii.full, borderWidth: 1 },
});
