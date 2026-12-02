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

export default function RetailPurchaseOrdersScreen() {
  const { colors } = useAppTheme();
  const purchaseOrders = useVerticalsStore((s) => s.purchaseOrders);
  const receivePo = useVerticalsStore((s) => s.receivePo);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Purchase Orders (PO)" subtitle="Supplier Restock & Receiving Dock" showBack>
      <SimulatedBanner text="Confirm Incoming Supplier Shipments on Mobile Dock" />

      {purchaseOrders.map((po) => (
        <DataCard key={po.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{po.poNumber}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {po.supplierName} • ETA {po.expectedDate}
              </Text>
            </View>
            <StatusBadge
              label={po.status}
              tone={po.status === 'RECEIVED' ? 'success' : po.status === 'ORDERED' ? 'info' : 'neutral'}
            />
          </View>
          <View style={styles.rowBetween}>
            <Text style={[Typography.body, { color: colors.textSecondary, flex: 1 }]}>{po.skuSummary}</Text>
            <Text style={[Typography.h3, { color: colors.text }]}>{formatCurrency(po.totalCost)}</Text>
          </View>
          {po.status !== 'RECEIVED' ? (
            <PrimaryButton
              label="Mark Shipment Received"
              compact
              leftIcon="Check"
              onPress={() => {
                receivePo(po.id);
                showToast('PO Received', `${po.poNumber} checked into warehouse stock.`, 'success');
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
