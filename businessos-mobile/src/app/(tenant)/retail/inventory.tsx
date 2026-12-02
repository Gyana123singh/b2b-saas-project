import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function RetailInventoryScreen() {
  const { colors } = useAppTheme();
  const products = useVerticalsStore((s) => s.products);
  const transferStock = useVerticalsStore((s) => s.transferStock);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Warehouse Inventory" subtitle="Multi-Location Stock & Rebalance Transfers" showBack>
      <SimulatedBanner text="1-Tap Inter-Warehouse Stock Location Transfer" />

      {products.map((prod) => {
        const nextWh = prod.warehouse === 'Metro Store #01' ? 'Bay Logistics WH' : 'Metro Store #01';
        return (
          <DataCard key={prod.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{prod.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {prod.sku} • Current: {prod.warehouse}
                </Text>
              </View>
              <StatusBadge
                label={`${prod.stock} UNITS`}
                tone={prod.stock <= prod.lowStockThreshold ? 'warning' : 'success'}
              />
            </View>
            <SecondaryButton
              label={`Transfer Stock to ${nextWh}`}
              compact
              leftIcon="Truck"
              onPress={() => {
                transferStock(prod.id, nextWh, prod.stock);
                showToast('Stock Rebalanced', `${prod.name} assigned to ${nextWh}.`, 'info');
              }}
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
