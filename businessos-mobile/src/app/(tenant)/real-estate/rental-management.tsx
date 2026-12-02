import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RealEstateRentalManagementScreen() {
  const { colors } = useAppTheme();
  const leases = useVerticalsStore((s) => s.leases);
  const renewLease = useVerticalsStore((s) => s.renewLease);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Rentals & Commercial Leases" subtitle="Rent Roll, Expirations & 1-Tap Renewals" showBack>
      <SimulatedBanner text="Commercial & Residential Lease Ledger — Instant 12-Month Renewal Simulation" />

      {leases.map((ls) => (
        <DataCard key={ls.id} style={{ gap: Spacing.sm }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{ls.propertyTitle}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                Tenant: {ls.tenantName} • Lease Ends {ls.leaseEnd}
              </Text>
            </View>
            <StatusBadge
              label={ls.status.replace('_', ' ')}
              tone={ls.status === 'ACTIVE' ? 'success' : 'warning'}
            />
          </View>
          <Text style={[Typography.h2, { color: colors.primary }]}>
            {formatCurrency(ls.monthlyRent)} <Text style={[Typography.caption, { color: colors.textMuted }]}>/ month</Text>
          </Text>
          {ls.status === 'RENEWAL_DUE' ? (
            <PrimaryButton
              label="Execute 12-Month Renewal (Simulated)"
              compact
              leftIcon="CheckCircle2"
              onPress={() => {
                renewLease(ls.id);
                showToast('Lease Renewed', `${ls.tenantName} extended through 2027-12-31.`, 'success');
              }}
            />
          ) : null}
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
