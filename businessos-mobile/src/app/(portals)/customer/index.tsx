import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function CustomerPortalScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const products = useVerticalsStore((s) => s.products);
  const retailOrders = useVerticalsStore((s) => s.retailOrders);
  const returns = useVerticalsStore((s) => s.returns);
  const addToPosCart = useVerticalsStore((s) => s.addToPosCart);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Customer Store Portal" subtitle="Loyalty Tier, Orders & Quick Reorder" showBack>
      <SimulatedBanner text="RW_CUSTOMER Portal — Track Store Deliveries & Wholesale Reorders" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Loyalty Points" value="2,480 pts" trend="Gold Member" trendTone="success" icon="Star" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Recent Orders" value={`${retailOrders.length}`} trend={`${returns.length} RMAs`} trendTone="info" icon="ShoppingBag" />
        </View>
      </View>

      <Text style={[Typography.h3, { color: colors.text }]}>Recent Orders & Fulfillment</Text>
      {retailOrders.map((ord) => (
        <DataCard key={ord.id} style={{ gap: 6 }}>
          <View style={styles.rowBetween}>
            <Text style={[Typography.h3, { color: colors.text }]}>{ord.orderNo}</Text>
            <StatusBadge label={ord.status} tone={ord.status === 'FULFILLED' ? 'success' : 'info'} />
          </View>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            {ord.itemsCount} items • {formatCurrency(ord.total)} • Paid via {ord.paymentMethod} • {ord.date}
          </Text>
        </DataCard>
      ))}

      <Text style={[Typography.h3, { color: colors.text }]}>1-Tap Catalog Reorder</Text>
      {products.slice(0, 3).map((prod) => (
        <DataCard key={prod.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{prod.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {prod.category} • {formatCurrency(prod.price)}
              </Text>
            </View>
            <PrimaryButton
              label="Reorder"
              compact
              onPress={() => {
                addToPosCart(prod);
                showToast('Added to Basket', `${prod.name} queued in cart.`, 'success');
              }}
            />
          </View>
        </DataCard>
      ))}

      <PrimaryButton
        label="Browse Full Products Catalog"
        leftIcon="ShoppingBag"
        onPress={() => router.push('/(tenant)/retail/products' as never)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
