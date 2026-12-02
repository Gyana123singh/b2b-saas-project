import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem, StatCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { TENANT_MODULE_DIRECTORY } from '@/config/navigation';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';

export default function HealthcareHubScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const patients = useVerticalsStore((s) => s.patients);
  const appointments = useVerticalsStore((s) => s.appointments);
  const prescriptions = useVerticalsStore((s) => s.prescriptions);
  const doctors = useVerticalsStore((s) => s.doctors);

  const modules = TENANT_MODULE_DIRECTORY[IndustryType.HEALTHCARE];

  return (
    <ScreenShell title="Healthcare & Clinics" subtitle="Clinical EHR, Appointments, Digital RX & Billing" showBack>
      <SimulatedBanner text="HIPAA-Minded Clinical Hub — Local Simulated Patient & RX Store" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Registered Patients" value={`${patients.length}`} trend="MRN synced" trendTone="success" icon="Users" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Active Visits" value={`${appointments.filter((a) => a.status !== 'COMPLETED').length}`} trend={`${doctors.length} doctors`} trendTone="info" icon="Stethoscope" />
        </View>
      </View>

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>{"Today's Clinic Triage"}</Text>
          <StatusBadge label={`${prescriptions.length} RX TODAY`} tone="primary" />
        </View>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Manage patient check-ins, record vitals, prescribe digital medications and settle insurance co-pays.
        </Text>
        <PrimaryButton
          label="Open Appointments Queue"
          leftIcon="Calendar"
          onPress={() => router.push('/(tenant)/healthcare/appointments' as never)}
        />
      </DataCard>

      {modules.map((mod) => (
        <ListItem
          key={mod.id}
          title={mod.title}
          subtitle={mod.subtitle}
          left={
            <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
              <LucideIcon name={mod.iconName} size={18} color={colors.primary} />
            </View>
          }
          onPress={() => router.push(mod.route as never)}
        />
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  iconBox: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
