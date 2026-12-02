import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, SelectField } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IAgencyTask } from '@/mocks/verticals';
import { ProjectTaskSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

type TaskForm = z.infer<typeof ProjectTaskSchema>;

export default function AgencyTasksScreen() {
  const { colors } = useAppTheme();
  const tasks = useVerticalsStore((s) => s.tasks);
  const addAgencyTask = useVerticalsStore((s) => s.addAgencyTask);
  const cycleTaskStage = useVerticalsStore((s) => s.cycleTaskStage);
  const showToast = useUiStore((s) => s.showToast);

  const [stage, setStage] = useState<'ALL' | IAgencyTask['stage']>('ALL');
  const [open, setOpen] = useState(false);

  const filtered = useMemo(
    () => (stage === 'ALL' ? tasks : tasks.filter((t) => t.stage === stage)),
    [tasks, stage],
  );

  const { control, handleSubmit, reset } = useForm<TaskForm>({
    resolver: zodResolver(ProjectTaskSchema),
    defaultValues: { title: '', project: 'Q4 Design System', priority: 'HIGH', assignee: 'Sarah Connor', dueDate: 'Dec 02' },
  });

  const onSave = handleSubmit((vals) => {
    addAgencyTask(vals);
    showToast('Task Added', `${vals.title} added to sprint backlog.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Task Execution Board"
      subtitle="Sprint Deliverables & Stage Progression"
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Add Task" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Tap Any Card Action to Move Through To-Do -> In Progress -> Review -> Done" />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All' },
          { key: 'TODO', label: 'To-Do' },
          { key: 'IN_PROGRESS', label: 'Doing' },
          { key: 'DONE', label: 'Done' },
        ]}
        value={stage}
        onChange={(v) => setStage(v as 'ALL' | IAgencyTask['stage'])}
      />

      {filtered.map((task) => (
        <DataCard key={task.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{task.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {task.project} • {task.assignee} • Due {task.dueDate}
              </Text>
            </View>
            <StatusBadge
              label={task.stage.replace('_', ' ')}
              tone={task.stage === 'DONE' ? 'success' : task.stage === 'IN_PROGRESS' ? 'primary' : 'warning'}
            />
          </View>
          <View style={styles.rowBetween}>
            <StatusBadge
              label={task.priority}
              tone={task.priority === 'URGENT' ? 'danger' : task.priority === 'HIGH' ? 'warning' : 'neutral'}
              showIcon={false}
            />
            <PrimaryButton
              label="Cycle Stage"
              compact
              onPress={() => {
                cycleTaskStage(task.id);
                showToast('Task Stage Cycled', task.title, 'info');
              }}
            />
          </View>
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Create Delivery Task" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="title" label="Task Title" />
          <FormField control={control} name="project" label="Sprint / Project Name" />
          <SelectField
            control={control}
            name="priority"
            label="Priority"
            options={['URGENT', 'HIGH', 'MEDIUM', 'LOW'].map((p) => ({ label: p, value: p }))}
          />
          <FormField control={control} name="assignee" label="Assigned Creative / Engineer" />
          <FormField control={control} name="dueDate" label="Due Date" />
          <PrimaryButton label="Save Task" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
