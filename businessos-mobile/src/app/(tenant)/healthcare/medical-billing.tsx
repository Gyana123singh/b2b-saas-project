import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function HealthcareBillingScreen() {
  const { colors } = useAppTheme();
  const medicalBills = useVerticalsStore((s) => s.medicalBills);
  const payMedicalBill = useVerticalsStore((s) => s.payMedicalBill);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Medical Billing & Claims" subtitle="Insurance Coverage & Patient Co-Pays" showBack>
      <SimulatedBanner text="Simulated Clinical Billing & Insurance Claim Settlement" />

      {medicalBills.map((bill) => (
        <DataCard key={bill.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{bill.patientName}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {bill.invoiceNo} • {bill.service}
              </Text>
            </View>
            <StatusBadge
              label={bill.status.replace('_', ' ')}
              tone={bill.status === 'PAID' ? 'success' : bill.status === 'PENDING' ? 'warning' : 'info'}
            />
          </View>
          <View style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Insurer Covered: {formatCurrency(bill.insuranceCovered)}
            </Text>
            <Text style={[Typography.h3, { color: bill.patientDue > 0 ? colors.danger : colors.success }]}>
              Co-Pay Due: {formatCurrency(bill.patientDue)}
            </Text>
          </View>
          {bill.status !== 'PAID' ? (
            <PrimaryButton
              label="Collect Patient Co-Pay (Simulated)"
              compact
              leftIcon="CreditCard"
              onPress={() => {
                payMedicalBill(bill.id);
                showToast('Medical Bill Settled', `${bill.invoiceNo} paid in full (simulated).`, 'success');
              }}
            />
          ) : null}
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
