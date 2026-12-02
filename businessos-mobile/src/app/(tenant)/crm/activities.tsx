import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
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
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const ActivitySchema = z.object({
  type: z.enum(['CALL', 'MEETING', 'EMAIL', 'NOTE', 'STATUS_CHANGE']),
  subject: z.string().trim().min(3, 'Subject required'),
  entity: z.string().trim().min(2, 'Account / record required'),
  actor: z.string().trim().min(2, 'Operator name required'),
  summary: z.string().trim().min(4, 'Summary required'),
});

type ActivityForm = z.infer<typeof ActivitySchema>;

export default function CrmActivitiesScreen() {
  const { colors } = useAppTheme();
  const activities = usePlatformStore((s) => s.activities);
  const logActivity = usePlatformStore((s) => s.logActivity);
  const showToast = useUiStore((s) => s.showToast);

  const [bucket, setBucket] = useState<'ALL' | 'TODAY' | 'YESTERDAY' | 'THIS_WEEK'>('ALL');
  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<ActivityForm>({
    resolver: zodResolver(ActivitySchema),
    defaultValues: { type: 'CALL', subject: '', entity: '', actor: 'Active Operator', summary: '' },
  });

  const filtered = useMemo(() => {
    if (bucket === 'ALL') return activities;
    return activities.filter((a) => a.bucket === bucket);
  }, [activities, bucket]);

  const onSave = handleSubmit((vals) => {
    logActivity(vals);
    showToast('Activity Logged', `${vals.type}: ${vals.subject}`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="CRM Activities Log"
      subtitle="Calls, Emails, Meetings & Account Milestones"
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Log Activity" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Unified Customer Interaction Feed" />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All' },
          { key: 'TODAY', label: 'Today' },
          { key: 'YESTERDAY', label: 'Yesterday' },
          { key: 'THIS_WEEK', label: 'Week' },
        ]}
        value={bucket}
        onChange={(v) => setBucket(v as 'ALL' | 'TODAY' | 'YESTERDAY' | 'THIS_WEEK')}
      />

      {filtered.map((act) => (
        <DataCard key={act.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <Text style={[Typography.bodyMedium, { color: colors.text, flex: 1 }]}>{act.subject}</Text>
            <StatusBadge label={act.type.replace('_', ' ')} tone="info" />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{act.summary}</Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            {act.entity} • By {act.actor} • {act.timestamp}
          </Text>
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Log CRM Activity" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <SelectField
            control={control}
            name="type"
            label="Activity Type"
            options={[
              { label: 'CALL', value: 'CALL' },
              { label: 'MEETING', value: 'MEETING' },
              { label: 'EMAIL', value: 'EMAIL' },
              { label: 'NOTE', value: 'NOTE' },
            ]}
          />
          <FormField control={control} name="subject" label="Subject" />
          <FormField control={control} name="entity" label="Client / Entity" />
          <FormField control={control} name="actor" label="Logged By" />
          <FormField control={control} name="summary" label="Outcome Notes" multiline />
          <PrimaryButton label="Save Activity" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}
