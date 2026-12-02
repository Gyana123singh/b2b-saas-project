import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { AreaSparkChart, BarVelocityChart, ChartCard, DonutBreakdownChart } from '@/components/charts/SvgCharts';
import { SimulatedBanner } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { StatCard } from '@/components/ui/Cards';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function TenantReportsScreen() {
  const { industryColor } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const deals = usePlatformStore((s) => s.deals);
  const invoices = usePlatformStore((s) => s.invoices);
  const showToast = useUiStore((s) => s.showToast);

  const [period, setPeriod] = useState<'30D' | '90D' | 'YTD'>('90D');

  const paidRevenue = invoices
    .filter((i) => i.status === 'PAID')
    .reduce((acc, i) => acc + i.amount, 0);
  const pipelineTotal = deals.reduce((acc, d) => acc + d.amount, 0);

  return (
    <ScreenShell
      title="Reports & Analytics"
      subtitle={`${INDUSTRY_COLORS[activeIndustry].label} Performance Digest`}
      showBack
      rightSlot={
        <SecondaryButton
          label="Export PDF"
          leftIcon="Download"
          compact
          onPress={() =>
            showToast(
              'Executive Report Exported',
              `Compiled ${period} analytics bundle for ${INDUSTRY_COLORS[activeIndustry].label} (simulated).`,
              'success',
            )
          }
        />
      }
    >
      <SimulatedBanner text="Native SVG Telemetry Visualizations — Real-Time Responsive Metrics" />

      <SegmentedControl
        options={[
          { key: '30D', label: '30 Days' },
          { key: '90D', label: 'Quarterly' },
          { key: 'YTD', label: 'Year-to-Date' },
        ]}
        value={period}
        onChange={(v) => setPeriod(v as '30D' | '90D' | 'YTD')}
      />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Pipeline Value" value={formatCurrency(pipelineTotal)} trend="+16.8% QoQ" trendTone="success" icon="DollarSign" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Collected Billing" value={formatCurrency(paidRevenue + 48500)} trend="94.2% on-time" trendTone="success" icon="CheckCircle2" />
        </View>
      </View>

      <ChartCard
        title="Revenue & Throughput Curve"
        subtitle={`${period} growth index across active branches`}
        badge="+19.4%"
      >
        <AreaSparkChart
          data={period === '30D' ? [48, 52, 55, 59, 64, 68] : period === 'YTD' ? [180, 210, 245, 290, 340, 392] : [64, 71, 79, 86, 94, 108]}
          labels={['P1', 'P2', 'P3', 'P4', 'P5', 'Now']}
          color={industryColor.accent}
          height={150}
        />
      </ChartCard>

      <ChartCard title="Weekly Activity Volume" subtitle="Tasks, appointments & transactions settled">
        <BarVelocityChart
          data={[42, 68, 55, 84, 76, 92]}
          labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']}
          color={industryColor.accent}
          height={135}
        />
      </ChartCard>

      <ChartCard title="Revenue Channel Attribution" subtitle="Breakdown across operational streams">
        <DonutBreakdownChart
          segments={[
            { label: 'Core Subscriptions & Retainers', value: 62, color: industryColor.accent },
            { label: 'Point of Sale / Services', value: 24, color: '#059669' },
            { label: 'Add-ons & Ancillary Fees', value: 14, color: '#D97706' },
          ]}
        />
      </ChartCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
});
