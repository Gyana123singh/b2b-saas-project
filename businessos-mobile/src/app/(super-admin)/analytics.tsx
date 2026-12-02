import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import {
  AreaSparkChart,
  BarVelocityChart,
  ChartCard,
  DonutBreakdownChart,
} from '@/components/charts/SvgCharts';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { SUPER_ADMIN_ANALYTICS } from '@/mocks/platform';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { useUiStore } from '@/stores/ui.store';
import { formatCurrency } from '@/utils/format';

export default function SuperAdminAnalyticsScreen() {
  const { colors, industryColor } = useAppTheme(true);
  const showToast = useUiStore((s) => s.showToast);
  const [horizon, setHorizon] = useState<'90D' | '180D' | '1Y'>('180D');

  const cohortData = useMemo(() => {
    if (horizon === '90D') return { points: [218, 224, 232, 239, 244, 249], labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'] };
    if (horizon === '1Y') return { points: [142, 165, 184, 206, 229, 249], labels: ['Q1', 'Q2', 'Q3', 'Q4', 'Nov', 'Proj'] };
    return { points: [188, 202, 215, 226, 238, 249], labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'] };
  }, [horizon]);

  const totalMrr = SUPER_ADMIN_ANALYTICS.reduce((acc, i) => acc + i.mrr, 0);
  const totalTenants = SUPER_ADMIN_ANALYTICS.reduce((acc, i) => acc + i.tenants, 0);
  const arpu = Math.round(totalMrr / totalTenants);

  const donutSegments = SUPER_ADMIN_ANALYTICS.map((item) => ({
    label: item.label,
    value: item.mrr,
    color: INDUSTRY_COLORS[item.industry].accent,
  }));

  return (
    <ScreenShell
      title="Platform Analytics"
      subtitle="ARR, NRR, Cohort Velocity & Industry Economics"
      showBack
      forceSuperAdmin
      rightSlot={
        <SecondaryButton
          label="Export CSV"
          leftIcon="Download"
          compact
          onPress={() =>
            showToast(
              'Analytics Snapshot Exported',
              `Generated ${horizon} platform telemetry digest (simulated).`,
              'success',
            )
          }
        />
      }
    >
      <SimulatedBanner text="SaaS Financial & Telemetry Cohorts (Simulated Aggregate)" />

      <SegmentedControl
        options={[
          { key: '90D', label: '90 Days' },
          { key: '180D', label: '6 Months' },
          { key: '1Y', label: 'Annual' },
        ]}
        value={horizon}
        onChange={(v) => setHorizon(v as '90D' | '180D' | '1Y')}
      />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Net ARR" value={formatCurrency(totalMrr * 12)} trend="+26.8% YoY" trendTone="success" icon="TrendingUp" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Net Dollar Ret." value="118.4%" trend="Expansion led" trendTone="success" icon="Sparkles" />
        </View>
      </View>

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Avg Tenant ARPU" value={formatCurrency(arpu)} trend="+7.4% vs Q3" trendTone="success" icon="DollarSign" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Monthly Churn" value="1.4%" trend="-0.3% improved" trendTone="success" icon="Activity" />
        </View>
      </View>

      <ChartCard
        title="Net MRR Expansion Curve ($k)"
        subtitle={`Horizon: ${horizon} aggregated subscriptions`}
        badge="Growing"
      >
        <AreaSparkChart
          data={cohortData.points}
          labels={cohortData.labels}
          color={industryColor.accent}
          height={150}
        />
      </ChartCard>

      <ChartCard title="Revenue Mix by Vertical" subtitle="Share of $248.5k core recurring MRR">
        <DonutBreakdownChart segments={donutSegments} />
      </ChartCard>

      <ChartCard title="Tenant Growth Velocity (%)" subtitle="Month-over-month expansion by industry">
        <BarVelocityChart
          data={SUPER_ADMIN_ANALYTICS.map((a) => a.growthPct)}
          labels={['RE', 'RW', 'EDU', 'MED', 'RH', 'SA']}
          color="#059669"
          height={135}
        />
      </ChartCard>

      <Text style={[Typography.h3, { color: colors.text }]}>Industry Cohort Leaderboard</Text>
      {SUPER_ADMIN_ANALYTICS.map((row) => (
        <DataCard key={row.industry} style={{ gap: Spacing.xs }}>
          <View style={styles.leaderTop}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{row.label}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {row.tenants} active tenants • Avg {formatCurrency(Math.round(row.mrr / row.tenants))}/mo
              </Text>
            </View>
            <StatusBadge label={`+${row.growthPct}%`} tone="success" />
          </View>
          <View style={[styles.track, { backgroundColor: colors.surfaceSubtle }]}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.min(100, Math.round((row.mrr / 90000) * 100))}%`,
                  backgroundColor: INDUSTRY_COLORS[row.industry].accent,
                },
              ]}
            />
          </View>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>
            MRR Contribution: {formatCurrency(row.mrr)}
          </Text>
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
  leaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  track: {
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 4,
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
