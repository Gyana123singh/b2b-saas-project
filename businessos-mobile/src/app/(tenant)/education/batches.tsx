import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const BatchSchema = z.object({
  name: z.string().trim().min(3, 'Batch name required'),
  courseTitle: z.string().trim().min(3, 'Course stream required'),
  schedule: z.string().trim().min(3, 'Schedule required'),
  capacity: z.string().trim().refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Valid capacity required'),
  mentor: z.string().trim().min(2, 'Class mentor required'),
  room: z.string().trim().min(2, 'Classroom required'),
});

type BatchForm = z.infer<typeof BatchSchema>;

export default function EducationBatchesScreen() {
  const { colors } = useAppTheme();
  const batches = useEducationStore((s) => s.batches);
  const addBatch = useEducationStore((s) => s.addBatch);
  const showToast = useUiStore((s) => s.showToast);
  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<BatchForm>({
    resolver: zodResolver(BatchSchema),
    defaultValues: { name: '', courseTitle: '', schedule: 'Mon–Fri • 09:00 AM', capacity: '40', mentor: '', room: '' },
  });

  const onSave = handleSubmit((vals) => {
    addBatch({
      name: vals.name,
      courseTitle: vals.courseTitle,
      schedule: vals.schedule,
      capacity: Number(vals.capacity),
      mentor: vals.mentor,
      room: vals.room,
    });
    showToast('Batch Created', `${vals.name} added to timetable.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Batches & Sections"
      subtitle={`${batches.length} Academic Cohorts`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="New Batch" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Section Utilization, Class Mentors & Room Allocations" />

      {batches.map((b) => {
        const pct = Math.min(100, Math.round((b.enrolled / b.capacity) * 100));
        return (
          <DataCard key={b.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{b.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {b.courseTitle} • {b.room}
                </Text>
              </View>
              <StatusBadge label={b.status} tone="success" />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Mentor: {b.mentor} • {b.schedule}
            </Text>
            <ProgressIndicator progress={pct} label={`Seat Occupancy (${b.enrolled}/${b.capacity})`} />
          </DataCard>
        );
      })}

      <BottomSheet visible={open} title="Create Class Section / Batch" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Batch Name" placeholder="Grade 11 - Section C" />
          <FormField control={control} name="courseTitle" label="Stream / Curriculum" />
          <FormField control={control} name="schedule" label="Timing" />
          <FormField control={control} name="capacity" label="Max Capacity" keyboardType="numeric" />
          <FormField control={control} name="mentor" label="Class Teacher / Mentor" />
          <FormField control={control} name="room" label="Room Number" />
          <PrimaryButton label="Create Batch" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
