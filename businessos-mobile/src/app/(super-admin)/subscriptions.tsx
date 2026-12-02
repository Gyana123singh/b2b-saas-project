import React, { useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard, ListItem, StatCard } from '@/components/ui/Cards';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { Spacing, Typography } from '@/theme/tokens';
import { SubscriptionPlanTier } from '@/types/domain';
import { formatCurrency } from '@/utils/format';

export default function SuperAdminSubscriptionsScreen() {
  const { colors } = useAppTheme(true);
  const tenants = useAuthStore((s) => s.tenants);
  const plans = useAuthStore((s) => s.plans);
  const togglePlanFeatureFlag = useAuthStore((s) => s.togglePlanFeatureFlag);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');

  const tierCounts = useMemo(() => {
    const counts: Record<string, number> = {
      [SubscriptionPlanTier.STARTER]: 0,
      [SubscriptionPlanTier.GROWTH]: 0,
      [SubscriptionPlanTier.ENTERPRISE]: 0,
    };
    tenants.forEach((t) => {
      counts[t.plan] = (counts[t.plan] ?? 0) + 1;
    });
    return counts;
  }, [tenants]);

  return (
    <ScreenShell
      title="Subscriptions & Plans"
      subtitle="SaaS Plan Matrix, Seat Quotas & White-Label Entitlements"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Live Mobile Plan Entitlements — Toggles Control Tenant Branding & Domains" />

      <SegmentedControl
        options={[
          { key: 'MONTHLY', label: 'Monthly Pricing' },
          { key: 'ANNUAL', label: 'Annual Billing' },
        ]}
        value={billingCycle}
        onChange={(v) => setBillingCycle(v as 'MONTHLY' | 'ANNUAL')}
      />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Starter Demo Orgs" value={`${tierCounts[SubscriptionPlanTier.STARTER]}`} trend="Entry Tier" trendTone="neutral" icon="Layers" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Enterprise Orgs" value={`${tierCounts[SubscriptionPlanTier.ENTERPRISE]}`} trend="Full White-Label" trendTone="success" icon="Award" />
        </View>
      </View>

      {plans.map((plan) => {
        const price = billingCycle === 'MONTHLY' ? plan.monthlyUsd : plan.annualUsd;
        const orgCount = tierCounts[plan.tier] ?? 0;
        return (
          <DataCard key={plan.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{plan.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Up to {plan.maxUsers > 10000 ? 'Unlimited' : plan.maxUsers} staff • {plan.maxBranches} branches • {plan.maxCustomBrandFields} custom fields
                </Text>
              </View>
              <StatusBadge label={`${orgCount} Tenants`} tone="primary" />
            </View>
            <Text style={[Typography.h2, { color: colors.primary, marginVertical: 4 }]}>
              {formatCurrency(price)} <Text style={[Typography.caption, { color: colors.textMuted }]}>/ workspace / {billingCycle === 'MONTHLY' ? 'mo' : 'yr'}</Text>
            </Text>
            <View style={styles.rowBetween}>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>Custom Domain & SSL</Text>
              <Switch
                value={plan.featureFlags.customDomainEnabled}
                onValueChange={() => togglePlanFeatureFlag(plan.code, 'customDomainEnabled')}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
            <View style={styles.rowBetween}>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>Hide Platform Badge</Text>
              <Switch
                value={plan.featureFlags.hidePlatformBadgeAllowed}
                onValueChange={() => togglePlanFeatureFlag(plan.code, 'hidePlatformBadgeAllowed')}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
            <View style={styles.rowBetween}>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>Custom Visible Fields</Text>
              <Switch
                value={plan.featureFlags.customBrandFieldsEnabled}
                onValueChange={() => togglePlanFeatureFlag(plan.code, 'customBrandFieldsEnabled')}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          </DataCard>
        );
      })}

      <Text style={[Typography.h3, { color: colors.text }]}>Active Tenant Plan Assignments</Text>
      {tenants.map((t) => (
        <ListItem
          key={t.id}
          title={t.name}
          subtitle={`${t.usersCount} active users • ${t.storageGb} GB used`}
          badge={t.plan}
          badgeTone={t.plan === SubscriptionPlanTier.ENTERPRISE ? 'success' : 'info'}
          showChevron={false}
        />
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
