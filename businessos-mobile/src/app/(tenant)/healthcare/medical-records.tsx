import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function HealthcareMedicalRecordsScreen() {
  const { colors } = useAppTheme();
  const patients = useVerticalsStore((s) => s.patients);

  return (
    <ScreenShell title="Medical Records Vault" subtitle="Vitals Baselines, Allergies & Chart History" showBack>
      <SimulatedBanner text="Unified Outpatient Chart Records (Persisted Locally)" />

      {patients.map((pat) => (
        <DataCard key={pat.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{pat.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {pat.mrn} • DOB {pat.dob} • Blood {pat.bloodGroup}
              </Text>
            </View>
            <StatusBadge label={`SpO2 ${pat.vitals.spo2}`} tone="success" />
          </View>
          <View style={[styles.vitalsGrid, { backgroundColor: colors.surfaceSubtle }]}>
            <Text style={[Typography.caption, { color: colors.text }]}>BP: {pat.vitals.bp}</Text>
            <Text style={[Typography.caption, { color: colors.text }]}>HR: {pat.vitals.hr}</Text>
            <Text style={[Typography.caption, { color: colors.text }]}>Temp: {pat.vitals.temp}</Text>
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Active Diagnosis: {pat.diagnosis} • Allergies: {pat.allergies.join(', ')}
          </Text>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  vitalsGrid: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, borderRadius: 10 },
});
