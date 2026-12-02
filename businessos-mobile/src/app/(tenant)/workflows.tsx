import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { WorkflowRuleSchema } from '@/schemas/validation';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { WorkflowActionType, WorkflowTriggerType } from '@/types/domain';

type WorkflowForm = z.infer<typeof WorkflowRuleSchema>;

export default function TenantWorkflowsScreen() {
  const { colors } = useAppTheme();
  const workflows = usePlatformStore((s) => s.workflows);
  const toggleWorkflow = usePlatformStore((s) => s.toggleWorkflow);
  const addWorkflow = usePlatformStore((s) => s.addWorkflow);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<WorkflowForm>({
    resolver: zodResolver(WorkflowRuleSchema),
    defaultValues: {
      name: '',
      trigger: WorkflowTriggerType.RECORD_CREATED,
      condition: '',
      action: WorkflowActionType.SEND_NOTIFICATION,
    },
  });

  const onSave = handleSubmit((vals) => {
    addWorkflow(vals);
    showToast('Workflow Activated', `${vals.name} is now listening for events.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Automation Workflows"
      subtitle="Event-Driven Triggers, Conditions & Actions"
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="New Rule" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Simulated No-Code Event Engine — Toggle Automations & Create Custom Rules" />

      {workflows.map((wf) => (
        <DataCard key={wf.id} style={{ gap: Spacing.sm }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{wf.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {wf.executions} runs • Last executed: {wf.lastRun}
              </Text>
            </View>
            <Switch
              value={wf.enabled}
              onValueChange={() => {
                toggleWorkflow(wf.id);
                showToast('Automation Updated', `${wf.name} ${wf.enabled ? 'paused' : 'enabled'}.`);
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <View style={[styles.flowBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
            <StatusBadge label={`WHEN: ${wf.trigger.replace(/_/g, ' ')}`} tone="info" showIcon={false} />
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>IF: {wf.condition}</Text>
            <StatusBadge label={`THEN: ${wf.action.replace(/_/g, ' ')}`} tone="success" showIcon={false} />
          </View>
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Create Workflow Automation" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Automation Title" placeholder="e.g. Escalate VIP Leads" />
          <SelectField
            control={control}
            name="trigger"
            label="Event Trigger"
            options={Object.values(WorkflowTriggerType).map((t) => ({ label: t.replace(/_/g, ' '), value: t }))}
          />
          <FormField control={control} name="condition" label="Condition Expression" placeholder="e.g. Value >= 10000" />
          <SelectField
            control={control}
            name="action"
            label="Target Action"
            options={Object.values(WorkflowActionType).map((a) => ({ label: a.replace(/_/g, ' '), value: a }))}
          />
          <PrimaryButton label="Save & Enable Rule" leftIcon="Check" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  flowBox: { borderWidth: 1, borderRadius: 12, padding: 10, gap: 6, alignItems: 'flex-start' },
});
