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

export default function RetailOrdersScreen() {
  const { colors } = useAppTheme();
  const retailOrders = useVerticalsStore((s) => s.retailOrders);
  const advanceRetailOrderStatus = useVerticalsStore((s) => s.advanceRetailOrderStatus);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Retail Sales Orders" subtitle={`${retailOrders.length} POS & Wholesale Transactions`} showBack>
      <SimulatedBanner text="Advance Processing Orders -> Dispatched -> Fulfilled" />

      {retailOrders.map((ord) => (
        <DataCard key={ord.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{ord.orderNo}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {ord.customerName} • {ord.itemsCount} items • {ord.date}
              </Text>
            </View>
            <StatusBadge
              label={ord.status}
              tone={ord.status === 'FULFILLED' ? 'success' : ord.status === 'RETURNED' ? 'danger' : 'warning'}
            />
          </View>
          <View style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Payment: {ord.paymentMethod} • Tax {formatCurrency(ord.tax)}
            </Text>
            <Text style={[Typography.h3, { color: colors.primary }]}>{formatCurrency(ord.total)}</Text>
          </View>
          {ord.status !== 'FULFILLED' && ord.status !== 'RETURNED' ? (
            <PrimaryButton
              label={ord.status === 'PROCESSING' ? 'Dispatch Order' : 'Mark Fulfilled'}
              compact
              onPress={() => {
                advanceRetailOrderStatus(ord.id);
                showToast('Order Updated', `${ord.orderNo} status advanced.`, 'success');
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
