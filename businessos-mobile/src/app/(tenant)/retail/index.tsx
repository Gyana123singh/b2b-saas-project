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
import { formatCurrency } from '@/utils/format';

export default function RetailHubScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const products = useVerticalsStore((s) => s.products);
  const retailOrders = useVerticalsStore((s) => s.retailOrders);
  const purchaseOrders = useVerticalsStore((s) => s.purchaseOrders);

  const modules = TENANT_MODULE_DIRECTORY[IndustryType.RETAIL_WHOLESALE];
  const lowCount = products.filter((p) => p.stock <= p.lowStockThreshold).length;
  const salesTotal = retailOrders.reduce((a, o) => a + o.total, 0);

  return (
    <ScreenShell title="Retail & Wholesale OS" subtitle="OmniPOS Terminal, Multi-Warehouse Stock & POs" showBack>
      <SimulatedBanner text="Unified Store & Warehouse Operations — Local Simulated POS Ledger" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="POS Sales Today" value={formatCurrency(salesTotal)} trend={`${retailOrders.length} orders settled`} trendTone="success" icon="Receipt" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Low Stock Alerts" value={`${lowCount}`} trend={`${purchaseOrders.length} open POs`} trendTone={lowCount > 0 ? 'warning' : 'success'} icon="AlertTriangle" />
        </View>
      </View>

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>Mobile Cashier Register</Text>
          <StatusBadge label="POS READY" tone="primary" />
        </View>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          High-speed checkout with barcode lookup, cart quantity steppers, discount % rules, 8% tax, Cash/Card/UPI checkout & receipt preview.
        </Text>
        <PrimaryButton
          label="Launch Mobile POS Terminal"
          leftIcon="CreditCard"
          onPress={() => router.push('/(tenant)/retail/pos' as never)}
        />
      </DataCard>

      {modules.map((mod) => (
        <ListItem
          key={mod.id}
          title={mod.title}
          subtitle={mod.subtitle}
          badge={mod.badge}
          badgeTone={mod.badge === 'ALERT' ? 'warning' : 'primary'}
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
