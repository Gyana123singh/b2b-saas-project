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

export default function RestaurantHubScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const tables = useVerticalsStore((s) => s.tables);
  const kdsTickets = useVerticalsStore((s) => s.kdsTickets);
  const rooms = useVerticalsStore((s) => s.rooms);

  const modules = TENANT_MODULE_DIRECTORY[IndustryType.RESTAURANT_HOTEL];
  const seatedTables = tables.filter((t) => t.status === 'OCCUPIED').length;
  const activeTickets = kdsTickets.filter((k) => k.status !== 'COMPLETED').length;
  const occRooms = rooms.filter((r) => r.status === 'OCCUPIED').length;

  return (
    <ScreenShell title="Restaurant & Hotel OS" subtitle="Floor Service, Live Kitchen Display & Suites" showBack>
      <SimulatedBanner text="Unified F&B Dining Floor, Live KDS & Boutique Hotel Desk" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Tables Seated" value={`${seatedTables}/${tables.length}`} trend="Floor live" trendTone="warning" icon="UtensilsCrossed" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Hotel Suites" value={`${occRooms}/${rooms.length}`} trend="Occupied tonight" trendTone="success" icon="BedDouble" />
        </View>
      </View>

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>Kitchen Display System (KDS)</Text>
          <StatusBadge label={`${activeTickets} ACTIVE`} tone="danger" />
        </View>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Monitor live order prep timers, highlight allergy notes and advance dishes from New to Preparing, Ready & Bump.
        </Text>
        <PrimaryButton
          label="Open Live Kitchen Display"
          leftIcon="Flame"
          onPress={() => router.push('/(tenant)/restaurant/kds' as never)}
        />
      </DataCard>

      {modules.map((mod) => (
        <ListItem
          key={mod.id}
          title={mod.title}
          subtitle={mod.subtitle}
          badge={mod.badge}
          badgeTone={mod.badge === 'LIVE' ? 'danger' : 'primary'}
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
