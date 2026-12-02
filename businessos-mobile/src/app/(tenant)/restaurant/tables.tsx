import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RestaurantTablesScreen() {
  const { colors } = useAppTheme();
  const tables = useVerticalsStore((s) => s.tables);
  const cycleTableStatus = useVerticalsStore((s) => s.cycleTableStatus);
  const showToast = useUiStore((s) => s.showToast);

  const [zone, setZone] = useState<'ALL' | 'Main Dining' | 'Patio' | 'Bar'>('ALL');
  const filtered = zone === 'ALL' ? tables : tables.filter((t) => t.zone === zone);

  const toneFor = (st: string) =>
    st === 'AVAILABLE' ? 'success' : st === 'OCCUPIED' ? 'primary' : st === 'DIRTY' ? 'danger' : 'warning';

  return (
    <ScreenShell title="Dining Floor Plan" subtitle="Tap Any Table Card to Cycle Status" showBack>
      <SimulatedBanner text="Table Availability, Active Bills & Server Assignments" />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All' },
          { key: 'Main Dining', label: 'Dining' },
          { key: 'Patio', label: 'Patio' },
          { key: 'Bar', label: 'Bar' },
        ]}
        value={zone}
        onChange={(v) => setZone(v as 'ALL' | 'Main Dining' | 'Patio' | 'Bar')}
      />

      <View style={styles.grid}>
        {filtered.map((tbl) => (
          <View key={tbl.id} style={styles.col}>
            <DataCard
              onPress={() => {
                cycleTableStatus(tbl.id);
                showToast('Table Updated', `${tbl.tableNo} status cycled.`, 'info');
              }}
              style={{ gap: 6, minHeight: 126, justifyContent: 'space-between' }}
            >
              <View style={styles.rowBetween}>
                <Text style={[Typography.h2, { color: colors.text }]}>{tbl.tableNo}</Text>
                <StatusBadge label={tbl.status} tone={toneFor(tbl.status)} showIcon={false} />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {tbl.zone} • {tbl.seats} Seats
              </Text>
              <Text style={[Typography.bodyMedium, { color: tbl.currentBill > 0 ? colors.primary : colors.textSecondary }]} numberOfLines={1}>
                {tbl.currentBill > 0 ? `Bill: ${formatCurrency(tbl.currentBill)}` : tbl.guestName || 'Ready for walk-in'}
              </Text>
            </DataCard>
          </View>
        ))}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  col: { width: '50%', padding: 5 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
});
