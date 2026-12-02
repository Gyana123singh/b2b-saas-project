import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/Feedback';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function RetailLowStockScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const products = useVerticalsStore((s) => s.products);
  const createReorderPo = useVerticalsStore((s) => s.createReorderPo);
  const showToast = useUiStore((s) => s.showToast);

  const lowItems = useMemo(
    () => products.filter((p) => p.stock <= p.lowStockThreshold),
    [products],
  );

  return (
    <ScreenShell title="Low Stock Alerts" subtitle={`${lowItems.length} SKUs Below Threshold`} showBack>
      <SimulatedBanner text="1-Tap Purchase Order Reorder for Critical SKUs" />

      {lowItems.length === 0 ? (
        <EmptyState
          title="All Inventory Healthy"
          description="Every SKU sits safely above its reorder point."
          icon="CheckCircle2"
        />
      ) : (
        lowItems.map((prod) => (
          <DataCard key={prod.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{prod.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {prod.sku} • {prod.warehouse}
                </Text>
              </View>
              <StatusBadge label={`${prod.stock} / MIN ${prod.lowStockThreshold}`} tone="danger" />
            </View>
            <PrimaryButton
              label="Create 25-Unit Reorder PO"
              compact
              leftIcon="Truck"
              onPress={() => {
                createReorderPo(prod);
                showToast('Purchase Order Created', `Ordered 25x ${prod.name}.`, 'success');
                router.push('/(tenant)/retail/purchase-orders' as never);
              }}
            />
          </DataCard>
        ))
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
