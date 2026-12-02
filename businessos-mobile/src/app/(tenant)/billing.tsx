import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function TenantBillingScreen() {
  const { colors } = useAppTheme();
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const invoices = usePlatformStore((s) => s.invoices);
  const markInvoicePaid = usePlatformStore((s) => s.markInvoicePaid);
  const showToast = useUiStore((s) => s.showToast);

  const tenant = useMemo(
    () => tenants.find((t) => t.id === activeTenantId) ?? tenants[0],
    [tenants, activeTenantId],
  );

  const outstanding = invoices
    .filter((i) => i.status !== 'PAID')
    .reduce((acc, i) => acc + i.amount, 0);

  return (
    <ScreenShell title="Billing & Invoices" subtitle="Subscription Quotas & Client Statements" showBack>
      <SimulatedBanner text="Simulated Stripe Billing & Invoice Settlement (No Live Charges)" />

      <DataCard style={{ gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[Typography.h3, { color: colors.text }]}>{tenant.name}</Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              Active Plan: {tenant.plan} • {formatCurrency(tenant.mrr)}/mo
            </Text>
          </View>
          <StatusBadge label={tenant.status} tone={tenant.status === 'ACTIVE' ? 'success' : 'danger'} />
        </View>
        <ProgressIndicator progress={Math.min(100, Math.round((tenant.storageGb / 100) * 100))} label={`Storage Usage (${tenant.storageGb} / 100 GB)`} />
        <ProgressIndicator progress={Math.min(100, Math.round((tenant.usersCount / 300) * 100))} label={`Licensed Seats (${tenant.usersCount} / 300)`} color="#059669" />
      </DataCard>

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Monthly Plan Rate" value={formatCurrency(tenant.mrr)} trend="Auto-renew Jan 1" trendTone="info" icon="CreditCard" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Open Invoices" value={formatCurrency(outstanding)} trend={outstanding === 0 ? 'All settled' : 'Action needed'} trendTone={outstanding === 0 ? 'success' : 'warning'} icon="Receipt" />
        </View>
      </View>

      <Text style={[Typography.h3, { color: colors.text }]}>Invoices & Statements</Text>
      {invoices.map((inv) => {
        const total = Math.round(inv.amount * (1 + inv.taxPct / 100));
        return (
          <DataCard key={inv.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{inv.invoiceNo}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {inv.client} • Due {inv.dueDate}
                </Text>
              </View>
              <StatusBadge
                label={inv.status}
                tone={inv.status === 'PAID' ? 'success' : inv.status === 'OVERDUE' ? 'danger' : 'warning'}
              />
            </View>
            <View style={styles.rowBetween}>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                Subtotal {formatCurrency(inv.amount)} + {inv.taxPct}% Tax
              </Text>
              <Text style={[Typography.h3, { color: colors.text }]}>{formatCurrency(total)}</Text>
            </View>
            {inv.status !== 'PAID' ? (
              <PrimaryButton
                label="Record Payment (Simulated)"
                compact
                leftIcon="CheckCircle2"
                onPress={() => {
                  markInvoicePaid(inv.id);
                  showToast('Invoice Settled', `${inv.invoiceNo} marked PAID locally.`, 'success');
                }}
              />
            ) : null}
          </DataCard>
        );
      })}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  kpiRow: { flexDirection: 'row', gap: 10 },
});
