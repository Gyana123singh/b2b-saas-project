import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function PatientPortalScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const patients = useVerticalsStore((s) => s.patients);
  const appointments = useVerticalsStore((s) => s.appointments);
  const prescriptions = useVerticalsStore((s) => s.prescriptions);
  const medicalBills = useVerticalsStore((s) => s.medicalBills);
  const payMedicalBill = useVerticalsStore((s) => s.payMedicalBill);
  const showToast = useUiStore((s) => s.showToast);

  const patient = patients[0];
  const openBill = medicalBills.find((b) => b.status === 'PENDING');

  return (
    <ScreenShell title="Patient Portal" subtitle={`${patient.name} • ${patient.mrn}`} showBack>
      <SimulatedBanner text="Personal EHR Access — Visits, Lab Vitals, RX Refills & Co-Pays" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Blood Group" value={patient.bloodGroup} trend={`BP ${patient.vitals.bp}`} trendTone="success" icon="HeartPulse" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Active Prescriptions" value={`${prescriptions.length}`} trend="Refill ready" trendTone="info" icon="Pill" />
        </View>
      </View>

      <DataCard style={{ gap: Spacing.xs }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>Next Clinical Visit</Text>
          <StatusBadge label={appointments[0]?.status.replace('_', ' ') ?? 'SCHEDULED'} tone="primary" />
        </View>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          {appointments[0]?.doctorName} • {appointments[0]?.suite} • {appointments[0]?.date} {appointments[0]?.time}
        </Text>
        <SecondaryButton
          label="Open Appointments Schedule"
          leftIcon="Calendar"
          compact
          onPress={() => router.push('/(tenant)/healthcare/appointments' as never)}
        />
      </DataCard>

      {openBill ? (
        <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.warning, gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <Text style={[Typography.h3, { color: colors.text }]}>{openBill.service}</Text>
            <StatusBadge label={`DUE ${formatCurrency(openBill.patientDue)}`} tone="warning" />
          </View>
          <PrimaryButton
            label={`Pay Co-Pay ${formatCurrency(openBill.patientDue)} (Simulated)`}
            compact
            leftIcon="CreditCard"
            onPress={() => {
              payMedicalBill(openBill.id);
              showToast('Co-Pay Settled', `${openBill.invoiceNo} marked PAID.`, 'success');
            }}
          />
        </DataCard>
      ) : null}

      <Text style={[Typography.h3, { color: colors.text }]}>My Active Prescriptions</Text>
      {prescriptions.map((rx) => (
        <DataCard key={rx.id} style={{ gap: 6 }}>
          <View style={styles.rowBetween}>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>
              {rx.medication} ({rx.dosage})
            </Text>
            <StatusBadge label={`${rx.refillsLeft} REFILLS`} tone="info" />
          </View>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            {rx.frequency} • {rx.duration} • Prescribed by {rx.doctorName}
          </Text>
          <SecondaryButton
            label="Request Pharmacy Refill"
            compact
            onPress={() => showToast('Refill Requested', `${rx.medication} sent to clinic pharmacy (simulated).`, 'success')}
          />
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
