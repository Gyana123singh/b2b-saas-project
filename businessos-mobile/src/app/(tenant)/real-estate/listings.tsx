import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RealEstateListingsScreen() {
  const { colors } = useAppTheme();
  const properties = useVerticalsStore((s) => s.properties);
  const togglePropertyStatus = useVerticalsStore((s) => s.togglePropertyStatus);
  const showToast = useUiStore((s) => s.showToast);

  const [mode, setMode] = useState<'ALL' | 'SALE' | 'LEASE'>('ALL');
  const filtered = mode === 'ALL' ? properties : properties.filter((p) => p.listingType === mode);

  return (
    <ScreenShell title="Active MLS Listings" subtitle="Public Feed Publish Status & Pricing" showBack>
      <SimulatedBanner text="Syndicate Sales & Commercial Lease Offerings" />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All Listings' },
          { key: 'SALE', label: 'For Sale' },
          { key: 'LEASE', label: 'For Lease' },
        ]}
        value={mode}
        onChange={(v) => setMode(v as 'ALL' | 'SALE' | 'LEASE')}
      />

      {filtered.map((item) => (
        <DataCard key={item.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{item.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {item.location} • {item.listingType} • Broker {item.brokerName}
              </Text>
            </View>
            <StatusBadge
              label={item.status.replace('_', ' ')}
              tone={item.status === 'AVAILABLE' ? 'success' : item.status === 'PAUSED' ? 'danger' : 'warning'}
            />
          </View>
          <Text style={[Typography.h2, { color: colors.primary }]}>{formatCurrency(item.price)}</Text>
          <SecondaryButton
            label={item.status === 'PAUSED' ? 'Re-Publish MLS Feed' : 'Toggle Listing State'}
            compact
            onPress={() => {
              togglePropertyStatus(item.id);
              showToast('MLS Syndication Updated', item.title);
            }}
          />
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
