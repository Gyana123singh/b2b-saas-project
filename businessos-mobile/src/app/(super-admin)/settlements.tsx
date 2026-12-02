import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function SuperAdminSettlementsScreen() {
  const { colors } = useAppTheme(true);
  const settlements = usePlatformStore((s) => s.settlements);
  const releaseSettlement = usePlatformStore((s) => s.releaseSettlement);
  const releaseAllSettlements = usePlatformStore((s) => s.releaseAllSettlements);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const openConfirm = useUiStore((s) => s.openConfirm);
  const showToast = useUiStore((s) => s.showToast);

  const metrics = useMemo(() => {
    const pending = settlements
      .filter((s) => s.status === 'PENDING_RELEASE')
      .reduce((acc, s) => acc + s.amount, 0);
    const released = settlements
      .filter((s) => s.status === 'TRANSFERRED')
      .reduce((acc, s) => acc + s.amount, 0);
    return { pending, released };
  }, [settlements]);

  const handleReleaseAll = () => {
    openConfirm({
      title: 'Release All Pending Escrow?',
      message: `Simulate transferring ${formatCurrency(metrics.pending)} across verified vendors.`,
      confirmLabel: 'Release Batch',
      onConfirm: () => {
        releaseAllSettlements();
        appendAuditLog('ESCROW_BATCH_RELEASED', 'All Pending Vendors', `Released ${formatCurrency(metrics.pending)}`, 'WARNING');
        showToast('Batch Settlement Transferred', `${formatCurrency(metrics.pending)} released (simulated).`, 'success');
      },
    });
  };

  return (
    <ScreenShell
      title="Escrow Settlements"
      subtitle="Marketplace Vendor Payouts & Compliance Holds"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Simulated B2B Escrow Payouts (No Real Banking / ACH Transfers)" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Ready to Release" value={formatCurrency(metrics.pending)} trend="Verified KYC" trendTone="warning" icon="Clock" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Settled to Date" value={formatCurrency(metrics.released)} trend="ACH Cleared" trendTone="success" icon="CheckCircle2" />
        </View>
      </View>

      {metrics.pending > 0 ? (
        <PrimaryButton
          label={`Release All Pending (${formatCurrency(metrics.pending)})`}
          leftIcon="DollarSign"
          onPress={handleReleaseAll}
        />
      ) : null}

      {settlements.map((item) => (
        <DataCard key={item.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{item.vendor}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {item.id} • {item.period} • {item.poCount} POs
              </Text>
            </View>
            <StatusBadge
              label={item.status.replace(/_/g, ' ')}
              tone={
                item.status === 'TRANSFERRED'
                  ? 'success'
                  : item.status === 'HOLD_FOR_AUDIT'
                    ? 'danger'
                    : 'warning'
              }
            />
          </View>

          <View style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>Destination: {item.bank}</Text>
            <Text style={[Typography.h3, { color: colors.text }]}>{formatCurrency(item.amount)}</Text>
          </View>

          {item.status !== 'TRANSFERRED' ? (
            <PrimaryButton
              label="Release Funds (Simulated)"
              compact
              variant={item.status === 'HOLD_FOR_AUDIT' ? 'danger' : 'primary'}
              onPress={() => {
                releaseSettlement(item.id);
                appendAuditLog('ESCROW_RELEASED', item.vendor, `Released ${formatCurrency(item.amount)} (${item.id})`);
                showToast('Escrow Released', `${formatCurrency(item.amount)} settled to ${item.vendor}.`, 'success');
              }}
            />
          ) : null}
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
});
