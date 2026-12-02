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

const CourseSchema = z.object({
  code: z.string().trim().min(3, 'Course code required').max(15),
  title: z.string().trim().min(3, 'Course title required'),
  department: z.string().trim().min(2, 'Department required'),
  credits: z.string().trim().refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Credits > 0'),
  duration: z.string().trim().min(2, 'Duration required'),
  leadInstructor: z.string().trim().min(2, 'Lead instructor required'),
});

type CourseForm = z.infer<typeof CourseSchema>;

export default function EducationCoursesScreen() {
  const { colors } = useAppTheme();
  const courses = useEducationStore((s) => s.courses);
  const addCourse = useEducationStore((s) => s.addCourse);
  const showToast = useUiStore((s) => s.showToast);
  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<CourseForm>({
    resolver: zodResolver(CourseSchema),
    defaultValues: { code: '', title: '', department: '', credits: '4', duration: '36 Weeks', leadInstructor: '' },
  });

  const onAdd = handleSubmit((vals) => {
    addCourse({
      code: vals.code.toUpperCase(),
      title: vals.title,
      department: vals.department,
      credits: Number(vals.credits),
      duration: vals.duration,
      leadInstructor: vals.leadInstructor,
    });
    showToast('Course Published', `${vals.code.toUpperCase()} • ${vals.title}`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Courses & Curriculum"
      subtitle={`${courses.length} Active Academic Subjects`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Add Course" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Syllabus Progress, Credits & Lead Faculty Directory" />

      {courses.map((c) => (
        <DataCard key={c.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{c.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {c.code} • {c.department} • {c.duration}
              </Text>
            </View>
            <StatusBadge label={`${c.credits} CREDITS`} tone="info" />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Lead: {c.leadInstructor} • {c.enrolledCount} Enrolled • {c.activeBatches} Batches
          </Text>
          <ProgressIndicator progress={c.progressPct} label={`Syllabus Completed (${c.progressPct}%)`} />
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Add Curriculum Course" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="code" label="Subject Code" placeholder="e.g. CHM-201" autoCapitalize="characters" />
          <FormField control={control} name="title" label="Course Title" placeholder="Organic Chemistry & Labs" />
          <FormField control={control} name="department" label="Department" placeholder="Sciences" />
          <FormField control={control} name="credits" label="Credits" keyboardType="numeric" />
          <FormField control={control} name="duration" label="Duration" />
          <FormField control={control} name="leadInstructor" label="Lead Instructor" />
          <PrimaryButton label="Publish Course" onPress={onAdd} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
