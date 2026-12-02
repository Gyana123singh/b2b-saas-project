import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const VisitorSchema = z.object({
  name: z.string().trim().min(2, 'Visitor name required'),
  phone: z.string().trim().min(7, 'Phone required'),
  purpose: z.string().trim().min(3, 'Visit purpose required'),
});

type VisitorForm = z.infer<typeof VisitorSchema>;

export default function EducationFrontOfficeScreen() {
  const { colors } = useAppTheme();
  const visitors = useEducationStore((s) => s.visitors);
  const checkInVisitor = useEducationStore((s) => s.checkInVisitor);
  const checkOutVisitor = useEducationStore((s) => s.checkOutVisitor);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<VisitorForm>({
    resolver: zodResolver(VisitorSchema),
    defaultValues: { name: '', phone: '', purpose: '' },
  });

  const onCheckIn = handleSubmit((vals) => {
    checkInVisitor(vals.name, vals.phone, vals.purpose);
    showToast('Gate Pass Issued', `${vals.name} checked in cleanly.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Front Office & Gate Passes"
      subtitle="Campus Visitor Check-In & Reception Log"
      showBack
      floatingSlot={<FloatingActionButton icon="UserCheck" label="Check-In Visitor" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Digital Security Gate Log & 1-Tap Visitor Check-Out" />

      {visitors.map((v) => (
        <DataCard key={v.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{v.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {v.phone} • Purpose: {v.purpose}
              </Text>
            </View>
            <StatusBadge label={v.status} tone={v.status === 'INSIDE' ? 'warning' : 'success'} />
          </View>
          <View style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              In: {v.checkIn} {v.checkOut ? `• Out: ${v.checkOut}` : ''}
            </Text>
            {v.status === 'INSIDE' ? (
              <SecondaryButton
                label="Check Out"
                compact
                onPress={() => {
                  checkOutVisitor(v.id);
                  showToast('Visitor Checked Out', `${v.name} exited campus.`, 'info');
                }}
              />
            ) : null}
          </View>
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Issue Campus Gate Pass" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Visitor Full Name" />
          <FormField control={control} name="phone" label="Phone Number" keyboardType="phone-pad" />
          <FormField control={control} name="purpose" label="Visit Purpose / Contact Person" placeholder="e.g. Meet Principal @ Admin Block" />
          <PrimaryButton label="Issue Pass & Check In" onPress={onCheckIn} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
