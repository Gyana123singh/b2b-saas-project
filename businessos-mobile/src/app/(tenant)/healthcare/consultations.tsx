import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function HealthcareConsultationsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const patients = useVerticalsStore((s) => s.patients);
  const appointments = useVerticalsStore((s) => s.appointments);

  const activeVisits = appointments.filter((a) => a.status !== 'COMPLETED');

  return (
    <ScreenShell title="Consultations Workspace" subtitle="Active Patient Encounters & Clinical Notes" showBack>
      <SimulatedBanner text="Review Vitals & Allergies Before Issuing Digital Prescriptions" />

      {activeVisits.map((visit) => {
        const pat = patients.find((p) => p.name === visit.patientName);
        return (
          <DataCard key={visit.id} style={{ gap: Spacing.sm }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{visit.patientName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {visit.suite} • {visit.doctorName}
                </Text>
              </View>
              <StatusBadge label={visit.status.replace('_', ' ')} tone="info" />
            </View>
            {pat ? (
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                BP {pat.vitals.bp} • HR {pat.vitals.hr} • Allergies: {pat.allergies.join(', ')}
              </Text>
            ) : null}
            <Text style={[Typography.body, { color: colors.text }]}>Chief Complaint: {visit.reason}</Text>
            <PrimaryButton
              label="Issue Digital Prescription (RX)"
              leftIcon="Pill"
              compact
              onPress={() => router.push('/(tenant)/healthcare/prescriptions' as never)}
            />
          </DataCard>
        );
      })}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
