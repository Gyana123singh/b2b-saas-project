import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';
import { formatCurrency } from '@/utils/format';

export default function ClientPortalScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const properties = useVerticalsStore((s) => s.properties);
  const siteVisits = useVerticalsStore((s) => s.siteVisits);
  const leases = useVerticalsStore((s) => s.leases);
  const projects = useVerticalsStore((s) => s.projects);
  const invoices = usePlatformStore((s) => s.invoices);
  const markInvoicePaid = usePlatformStore((s) => s.markInvoicePaid);
  const showToast = useUiStore((s) => s.showToast);

  const isRealEstate = activeIndustry === IndustryType.REAL_ESTATE;

  return (
    <ScreenShell
      title={isRealEstate ? 'Buyer & Tenant Portal' : 'Agency Client Portal'}
      subtitle={isRealEstate ? 'Saved Properties, Site Tours & Lease Vault' : 'Deliverables Sign-Off, Sprint Progress & Billing'}
      showBack
    >
      <SimulatedBanner
        text={
          isRealEstate
            ? 'RE_CLIENT Workspace — Property Tours & Active Lease Statements'
            : 'SA_CLIENT Workspace — Approve Creative Deliverables & Retainer Invoices'
        }
      />

      {isRealEstate ? (
        <>
          <View style={styles.kpiRow}>
            <View style={{ flex: 1 }}>
              <StatCard label="Shortlisted Assets" value={`${properties.length}`} trend="MLS Live" trendTone="success" icon="Building2" />
            </View>
            <View style={{ flex: 1 }}>
              <StatCard label="Scheduled Tours" value={`${siteVisits.length}`} trend="Calendar synced" trendTone="info" icon="Compass" />
            </View>
          </View>

          <Text style={[Typography.h3, { color: colors.text }]}>Upcoming Property Walkthroughs</Text>
          {siteVisits.map((sv) => (
            <DataCard key={sv.id} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text, flex: 1 }]}>{sv.propertyTitle}</Text>
                <StatusBadge label={sv.status} tone={sv.status === 'COMPLETED' ? 'success' : 'info'} />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {sv.dateTime} • Broker {sv.brokerName}
              </Text>
            </DataCard>
          ))}

          <Text style={[Typography.h3, { color: colors.text }]}>Active Leases</Text>
          {leases.map((ls) => (
            <DataCard key={ls.id} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{ls.propertyTitle}</Text>
                <StatusBadge label={formatCurrency(ls.monthlyRent)} tone="primary" />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                Ends {ls.leaseEnd} • Status {ls.status.replace('_', ' ')}
              </Text>
            </DataCard>
          ))}

          <PrimaryButton
            label="Explore Properties Portfolio"
            leftIcon="Home"
            onPress={() => router.push('/(tenant)/real-estate/properties' as never)}
          />
        </>
      ) : (
        <>
          <View style={styles.kpiRow}>
            <View style={{ flex: 1 }}>
              <StatCard label="Active Sprints" value={`${projects.length}`} trend="On timeline" trendTone="success" icon="FolderKanban" />
            </View>
            <View style={{ flex: 1 }}>
              <StatCard label="Open Invoices" value={`${invoices.filter((i) => i.status !== 'PAID').length}`} trend="Retainer billing" trendTone="warning" icon="CreditCard" />
            </View>
          </View>

          <Text style={[Typography.h3, { color: colors.text }]}>Creative Sprints & Approvals</Text>
          {projects.map((prj) => (
            <DataCard key={prj.id} style={{ gap: Spacing.sm }}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.h3, { color: colors.text }]}>{prj.name}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>
                    Lead: {prj.lead} • Target {prj.dueDate}
                  </Text>
                </View>
                <StatusBadge label={prj.status} tone={prj.status === 'REVIEW' ? 'warning' : 'success'} />
              </View>
              <ProgressIndicator progress={prj.progressPct} label={`Sprint Deliverable Completion (${prj.progressPct}%)`} />
              <SecondaryButton
                label="Sign Off Milestone (Simulated)"
                compact
                leftIcon="CheckCircle2"
                onPress={() => showToast('Deliverable Signed Off', `${prj.name} client approval recorded.`, 'success')}
              />
            </DataCard>
          ))}

          <Text style={[Typography.h3, { color: colors.text }]}>Retainer Invoices</Text>
          {invoices.slice(0, 2).map((inv) => (
            <DataCard key={inv.id} style={{ gap: Spacing.xs }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                  {inv.invoiceNo} • {formatCurrency(inv.amount)}
                </Text>
                <StatusBadge label={inv.status} tone={inv.status === 'PAID' ? 'success' : 'warning'} />
              </View>
              {inv.status !== 'PAID' ? (
                <PrimaryButton
                  label="Pay Retainer Statement (Simulated)"
                  compact
                  onPress={() => {
                    markInvoicePaid(inv.id);
                    showToast('Invoice Paid', `${inv.invoiceNo} settled locally.`, 'success');
                  }}
                />
              ) : null}
            </DataCard>
          ))}
        </>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
