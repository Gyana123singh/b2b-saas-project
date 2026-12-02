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
import { formatCompactNumber, formatCurrency } from '@/utils/format';

export default function RealEstateHubScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const properties = useVerticalsStore((s) => s.properties);
  const siteVisits = useVerticalsStore((s) => s.siteVisits);
  const brokers = useVerticalsStore((s) => s.brokers);
  const leases = useVerticalsStore((s) => s.leases);

  const modules = TENANT_MODULE_DIRECTORY[IndustryType.REAL_ESTATE];
  const portfolioVal = properties.reduce((a, p) => a + p.price, 0);
  const rentRoll = leases.reduce((a, l) => a + l.monthlyRent, 0);

  return (
    <ScreenShell title="Real Estate Brokerage" subtitle="Properties, Field Site Visits, Commissions & Leases" showBack>
      <SimulatedBanner text="PropTech Command Center — Portfolio Valuations & Broker Splits" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Managed Assets" value={formatCompactNumber(portfolioVal)} trend={`${properties.length} listings`} trendTone="success" icon="Building2" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Monthly Rent Roll" value={formatCurrency(rentRoll)} trend={`${siteVisits.length} tours booked`} trendTone="info" icon="Home" />
        </View>
      </View>

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>Broker Split & Site Operations</Text>
          <StatusBadge label={`${brokers.length} BROKERS`} tone="primary" />
        </View>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Browse commercial & residential properties, schedule mobile field walkthroughs and calculate broker commission payouts.
        </Text>
        <PrimaryButton
          label="Open Properties Portfolio"
          leftIcon="Building2"
          onPress={() => router.push('/(tenant)/real-estate/properties' as never)}
        />
      </DataCard>

      {modules.map((mod) => (
        <ListItem
          key={mod.id}
          title={mod.title}
          subtitle={mod.subtitle}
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
