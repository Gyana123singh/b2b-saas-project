import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RetailBarcodesScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const products = useVerticalsStore((s) => s.products);
  const addToPosCart = useVerticalsStore((s) => s.addToPosCart);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.barcode.includes(q) || p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q),
    );
  }, [products, query]);

  return (
    <ScreenShell title="Barcode Scanner & Labels" subtitle="EAN-13 Lookup & Printable Label Preview" showBack>
      <SimulatedBanner text="Search or Simulate Scan to Push Items Directly to POS Basket" />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Enter EAN barcode or SKU..." />

      {filtered.map((p) => (
        <DataCard key={p.id} style={{ gap: Spacing.sm }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{p.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {p.sku} • {p.warehouse}
              </Text>
            </View>
            <StatusBadge label={formatCurrency(p.price)} tone="primary" showIcon={false} />
          </View>

          <View style={[styles.labelPreview, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
            <LucideIcon name="Barcode" size={30} color={colors.text} />
            <Text style={[Typography.bodyMedium, { color: colors.text, fontFamily: Typography.mono }]}>
              {p.barcode}
            </Text>
          </View>

          <PrimaryButton
            label="Add Scanned Item to POS Cart"
            compact
            leftIcon="ShoppingBag"
            onPress={() => {
              addToPosCart(p);
              showToast('Added to POS Basket', p.name, 'success');
              router.push('/(tenant)/retail/pos' as never);
            }}
          />
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  labelPreview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 10, borderRadius: 10, borderWidth: 1 },
});
