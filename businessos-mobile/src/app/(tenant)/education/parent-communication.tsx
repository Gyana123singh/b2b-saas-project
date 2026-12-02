import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const CircularSchema = z.object({
  title: z.string().trim().min(4, 'Circular subject required'),
  audience: z.string().min(1, 'Select audience'),
  body: z.string().trim().min(10, 'Message body required'),
});

type CircularForm = z.infer<typeof CircularSchema>;

export default function EducationParentCommunicationScreen() {
  const { colors } = useAppTheme();
  const circulars = useEducationStore((s) => s.circulars);
  const broadcastCircular = useEducationStore((s) => s.broadcastCircular);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<CircularForm>({
    resolver: zodResolver(CircularSchema),
    defaultValues: { title: '', audience: 'All Grades & Guardians', body: '' },
  });

  const onSend = handleSubmit((vals) => {
    broadcastCircular(vals.title, vals.body, vals.audience);
    showToast('Circular Dispatched (Simulated)', `Delivered notice to ${vals.audience}.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Parent Communication"
      subtitle="Broadcast Circulars & Guardian Notices"
      showBack
      floatingSlot={<FloatingActionButton icon="Send" label="New Circular" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Simulated Multi-Channel Guardian Broadcast (Push, SMS & Email)" />

      {circulars.map((cir) => (
        <DataCard key={cir.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <Text style={[Typography.h3, { color: colors.text, flex: 1 }]}>{cir.title}</Text>
            <StatusBadge label={`${cir.deliveredCount} SENT`} tone="success" />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{cir.body}</Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            Audience: {cir.audience} • {cir.sentAt}
          </Text>
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Broadcast Parent Circular" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="title" label="Circular Subject" />
          <SelectField
            control={control}
            name="audience"
            label="Target Audience"
            options={[
              { label: 'All Grades & Guardians', value: 'All Grades & Guardians' },
              { label: 'Grade 10 Parents', value: 'Grade 10 Parents' },
              { label: 'Bus Route #04 & #07 Parents', value: 'Bus Route #04 & #07 Parents' },
            ]}
          />
          <FormField control={control} name="body" label="Announcement Body" multiline />
          <PrimaryButton label="Send Broadcast (Simulated)" leftIcon="Send" onPress={onSend} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
