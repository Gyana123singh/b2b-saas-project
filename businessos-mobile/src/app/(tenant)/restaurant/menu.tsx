import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RestaurantMenuScreen() {
  const { colors } = useAppTheme();
  const menu = useVerticalsStore((s) => s.menu);
  const toggleMenuAvailability = useVerticalsStore((s) => s.toggleMenuAvailability);
  const showToast = useUiStore((s) => s.showToast);

  const [cat, setCat] = useState<'ALL' | 'Starters' | 'Mains' | 'Beverages' | 'Desserts'>('ALL');
  const filtered = cat === 'ALL' ? menu : menu.filter((m) => m.category === cat);

  return (
    <ScreenShell title="Menu & 86 Availability" subtitle="Kitchen Dish Controls & Prep Times" showBack>
      <SimulatedBanner text="Toggle Switch to Mark Dishes Available or 86'd (Sold Out) Instantly" />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All' },
          { key: 'Starters', label: 'Starters' },
          { key: 'Mains', label: 'Mains' },
          { key: 'Beverages', label: 'Drinks' },
        ]}
        value={cat}
        onChange={(v) => setCat(v as 'ALL' | 'Starters' | 'Mains' | 'Beverages' | 'Desserts')}
      />

      {filtered.map((item) => (
        <DataCard key={item.id} style={{ gap: 6 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{item.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {item.category} • ~{item.prepMins} min prep {item.dietaryTag ? `• ${item.dietaryTag}` : ''}
              </Text>
            </View>
            <Switch
              value={item.available}
              onValueChange={() => {
                toggleMenuAvailability(item.id);
                showToast('Menu Synced', `${item.name} ${item.available ? "marked 86'd" : 'marked Available'}.`);
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
          <View style={styles.rowBetween}>
            <StatusBadge label={item.available ? 'IN STOCK' : "86'D / SOLD OUT"} tone={item.available ? 'success' : 'danger'} />
            <Text style={[Typography.h3, { color: colors.primary }]}>{formatCurrency(item.price)}</Text>
          </View>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
