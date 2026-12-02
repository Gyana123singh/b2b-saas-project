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

export default function RetailReturnsScreen() {
  const { colors } = useAppTheme();
  const returns = useVerticalsStore((s) => s.returns);
  const processReturnStatus = useVerticalsStore((s) => s.processReturnStatus);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Returns & RMA Refunds" subtitle="Customer Claims & Simulated Credits" showBack>
      <SimulatedBanner text="Review Return Claims & Approve Simulated Refunds" />

      {returns.map((ret) => (
        <DataCard key={ret.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{ret.rmaCode} • {ret.orderNo}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                Customer: {ret.customerName}
              </Text>
            </View>
            <StatusBadge
              label={ret.status}
              tone={ret.status === 'REFUNDED' ? 'success' : ret.status === 'APPROVED' ? 'info' : 'warning'}
            />
          </View>
          <View style={styles.rowBetween}>
            <Text style={[Typography.body, { color: colors.textSecondary, flex: 1 }]}>{ret.reason}</Text>
            <Text style={[Typography.h3, { color: colors.danger }]}>{formatCurrency(ret.refundAmount)}</Text>
          </View>
          {ret.status !== 'REFUNDED' ? (
            <PrimaryButton
              label={ret.status === 'REQUESTED' ? 'Approve RMA' : 'Issue Simulated Refund'}
              compact
              onPress={() => {
                const next = ret.status === 'REQUESTED' ? 'APPROVED' : 'REFUNDED';
                processReturnStatus(ret.id, next);
                showToast('RMA Updated', `${ret.rmaCode} marked ${next}.`, 'success');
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
