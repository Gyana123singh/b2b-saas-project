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
import { PrescriptionSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

type RxForm = z.infer<typeof PrescriptionSchema>;

export default function HealthcarePrescriptionsScreen() {
  const { colors } = useAppTheme();
  const patients = useVerticalsStore((s) => s.patients);
  const prescriptions = useVerticalsStore((s) => s.prescriptions);
  const issuePrescription = useVerticalsStore((s) => s.issuePrescription);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<RxForm>({
    resolver: zodResolver(PrescriptionSchema),
    defaultValues: { patientId: patients[0]?.id ?? '', medication: '', dosage: '500mg', frequency: 'Twice daily', duration: '7 days', notes: '' },
  });

  const onSave = handleSubmit((vals) => {
    issuePrescription(vals);
    showToast('Digital RX Issued', `${vals.medication} (${vals.dosage}) signed locally.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Digital Prescriptions"
      subtitle={`${prescriptions.length} Signed Medication Orders`}
      showBack
      floatingSlot={<FloatingActionButton icon="Pill" label="Write RX" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Simulated e-Prescribing (No External Pharmacy Transmission)" />

      {prescriptions.map((rx) => (
        <DataCard key={rx.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{rx.medication} — {rx.dosage}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {rx.id} • Patient: {rx.patientName} • {rx.doctorName}
              </Text>
            </View>
            <StatusBadge label={`${rx.refillsLeft} REFILLS`} tone="info" />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Sig: {rx.frequency} for {rx.duration} • Issued {rx.issuedAt}
          </Text>
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Issue Digital Prescription" subtitle="Validated with Zod PrescriptionSchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <SelectField
            control={control}
            name="patientId"
            label="Select Patient"
            options={patients.map((p) => ({ label: `${p.name} (${p.mrn})`, value: p.id }))}
          />
          <FormField control={control} name="medication" label="Medication Name" placeholder="e.g. Amoxicillin Clavulanate" />
          <FormField control={control} name="dosage" label="Dosage Strength" placeholder="500mg" />
          <FormField control={control} name="frequency" label="Frequency" placeholder="Twice daily after food" />
          <FormField control={control} name="duration" label="Course Duration" placeholder="7 days" />
          <FormField control={control} name="notes" label="Pharmacist Instructions (Optional)" />
          <PrimaryButton label="Sign & Issue RX" leftIcon="Check" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
