import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { ChartCard, AreaSparkChart, BarVelocityChart } from '@/components/charts/SvgCharts';
import { Avatar, SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem, StatCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { SUPER_ADMIN_ANALYTICS } from '@/mocks/platform';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCompactNumber, formatCurrency } from '@/utils/format';

export default function SuperAdminDashboardScreen() {
  const router = useRouter();
  const { colors, industryColor } = useAppTheme(true);
  const tenants = useAuthStore((s) => s.tenants);
  const saModules = usePlatformStore((s) => s.saModules);
  const saFeatures = usePlatformStore((s) => s.saFeatures);
  const featureRequests = usePlatformStore((s) => s.featureRequests);
  const settlements = usePlatformStore((s) => s.settlements);
  const auditLogs = usePlatformStore((s) => s.auditLogs);

  const summary = useMemo(() => {
    const activeTenants = tenants.filter((t) => t.status === 'ACTIVE').length;
    const totalUsers = tenants.reduce((acc, t) => acc + t.usersCount, 0) + 18420;
    const totalMrr =
      SUPER_ADMIN_ANALYTICS.reduce((acc, item) => acc + item.mrr, 0) +
      tenants.reduce((acc, t) => acc + t.mrr, 0);
    const pendingEscrow = settlements
      .filter((s) => s.status !== 'TRANSFERRED')
      .reduce((acc, s) => acc + s.amount, 0);
    const pendingRequests = featureRequests.filter(
      (r) => r.stage === 'SUBMITTED' || r.stage === 'UNDER_REVIEW',
    ).length;

    return {
      totalTenants: tenants.length + 335,
      activeTenants,
      suspendedTenants: tenants.length - activeTenants,
      totalUsers,
      totalMrr,
      arr: totalMrr * 12,
      pendingEscrow,
      pendingRequests,
      enabledFlags: saFeatures.filter((f) => f.enabled).length,
    };
  }, [tenants, settlements, featureRequests, saFeatures]);

  const mrrTrend = [188, 204, 219, 232, 246, Math.round(summary.totalMrr / 1000)];
  const industryMrrBars = SUPER_ADMIN_ANALYTICS.map((a) => Math.round(a.mrr / 1000));
  const industryBarLabels = ['RE', 'RW', 'EDU', 'MED', 'RH', 'SA'];

  return (
    <ScreenShell
      title="Control Center"
      subtitle="Platform Governance & Multi-Industry Plane"
      forceSuperAdmin
      rightSlot={
        <TouchableOpacity
          onPress={() => router.push('/(super-admin)/monitoring' as never)}
          style={[
            styles.healthPill,
            { backgroundColor: colors.successSoft, borderColor: colors.success },
          ]}
        >
          <View style={[styles.pulseDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.healthText, { color: colors.success }]}>99.98% UP</Text>
        </TouchableOpacity>
      }
    >
      <SimulatedBanner text="Super Admin Control Plane (Local Demo Telemetry & Store Governance)" />

      {/* Quick Executive Hero Banner */}
      <DataCard
        style={{
          backgroundColor: industryColor.accent,
          borderColor: industryColor.accent,
          gap: 12,
        }}
      >
        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroEyebrow}>PLATFORM RUN-RATE (ARR)</Text>
            <Text style={styles.heroMetric}>{formatCurrency(summary.arr)}</Text>
            <Text style={styles.heroSub}>
              MRR {formatCurrency(summary.totalMrr)} across 6 verticals • NRR 118.4%
            </Text>
          </View>
          <View style={styles.heroBadge}>
            <LucideIcon name="ShieldAlert" size={22} color="#FFFFFF" />
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <TouchableOpacity
            onPress={() => router.push('/(super-admin)/workspace-preview' as never)}
            style={styles.heroChip}
          >
            <LucideIcon name="Eye" size={14} color="#FFFFFF" />
            <Text style={styles.heroChipText}>Preview Workspace</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/(super-admin)/tenants' as never)}
            style={styles.heroChip}
          >
            <LucideIcon name="Building2" size={14} color="#FFFFFF" />
            <Text style={styles.heroChipText}>Tenants ({tenants.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/(super-admin)/settlements' as never)}
            style={styles.heroChip}
          >
            <LucideIcon name="DollarSign" size={14} color="#FFFFFF" />
            <Text style={styles.heroChipText}>Escrow ({formatCompactNumber(summary.pendingEscrow)})</Text>
          </TouchableOpacity>
        </ScrollView>
      </DataCard>

      {/* 8 KPI Cards (2-column mobile grid) */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCol}>
          <StatCard
            label="Managed Tenants"
            value={`${summary.totalTenants}`}
            trend={`${summary.activeTenants}/${tenants.length} demo active`}
            trendTone="success"
            icon="Building2"
          />
        </View>
        <View style={styles.kpiCol}>
          <StatCard
            label="Active Seats"
            value={formatCompactNumber(summary.totalUsers)}
            trend="+14.2% MoM"
            trendTone="success"
            icon="Users"
          />
        </View>
        <View style={styles.kpiCol}>
          <StatCard
            label="Registered Modules"
            value={`${saModules.length}`}
            trend="All 6 industries"
            trendTone="neutral"
            icon="Layers"
          />
        </View>
        <View style={styles.kpiCol}>
          <StatCard
            label="Feature Flags On"
            value={`${summary.enabledFlags}/${saFeatures.length}`}
            trend="Tier-gated"
            trendTone="neutral"
            icon="Sliders"
          />
        </View>
        <View style={styles.kpiCol}>
          <StatCard
            label="Feature Queue"
            value={`${summary.pendingRequests}`}
            trend={`${featureRequests.length} total intakes`}
            trendTone={summary.pendingRequests > 0 ? 'warning' : 'success'}
            icon="Sparkles"
          />
        </View>
        <View style={styles.kpiCol}>
          <StatCard
            label="Escrow Pending"
            value={formatCompactNumber(summary.pendingEscrow)}
            trend="Ready for release"
            trendTone="warning"
            icon="CreditCard"
          />
        </View>
        <View style={styles.kpiCol}>
          <StatCard
            label="Suspended Orgs"
            value={`${summary.suspendedTenants}`}
            trend="Billing watch"
            trendTone={summary.suspendedTenants > 0 ? 'danger' : 'success'}
            icon="AlertTriangle"
          />
        </View>
        <View style={styles.kpiCol}>
          <StatCard
            label="Audit Events"
            value={`${auditLogs.length}`}
            trend="Immutable trail"
            trendTone="neutral"
            icon="FileText"
          />
        </View>
      </View>

      {/* Revenue Trajectory SVG Charts */}
      <ChartCard
        title="Platform MRR Velocity ($k)"
        subtitle="6-month net recurring revenue expansion"
        badge="+24.1% YoY"
      >
        <AreaSparkChart
          data={mrrTrend}
          labels={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']}
          color={industryColor.accent}
          height={145}
        />
      </ChartCard>

      <ChartCard
        title="Revenue Contribution by Industry ($k)"
        subtitle="Real Estate, Retail, Education, Healthcare, Hospitality & Agency"
      >
        <BarVelocityChart
          data={industryMrrBars}
          labels={industryBarLabels}
          color="#0284C7"
          height={135}
        />
      </ChartCard>

      {/* Infrastructure & Governance Quick Actions */}
      <Text style={[Typography.h3, { color: colors.text, marginTop: 4 }]}>
        Platform Action Shortcuts
      </Text>
      <View style={styles.actionRow}>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label="Feature Requests"
            leftIcon="Sparkles"
            onPress={() => router.push('/(super-admin)/feature-requests' as never)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <SecondaryButton
            label="Audit Trail"
            leftIcon="FileText"
            onPress={() => router.push('/(super-admin)/audit-logs' as never)}
          />
        </View>
      </View>

      {/* Recent Security & Config Logs */}
      <View style={styles.sectionHeader}>
        <Text style={[Typography.h3, { color: colors.text }]}>Recent Audit Trail</Text>
        <TouchableOpacity onPress={() => router.push('/(super-admin)/audit-logs' as never)}>
          <Text style={[Typography.bodyMedium, { color: colors.primary }]}>View All</Text>
        </TouchableOpacity>
      </View>

      {auditLogs.slice(0, 3).map((log) => (
        <ListItem
          key={log.id}
          title={log.action}
          subtitle={`${log.target} • ${log.actor}`}
          meta={log.timestamp}
          badge={log.severity}
          badgeTone={
            log.severity === 'CRITICAL'
              ? 'danger'
              : log.severity === 'WARNING'
                ? 'warning'
                : 'info'
          }
          left={<Avatar initials={log.actor.slice(0, 2).toUpperCase()} size={38} />}
          onPress={() => router.push('/(super-admin)/audit-logs' as never)}
        />
      ))}

      {/* Quick Jump Directory */}
      <DataCard style={{ marginTop: 4, gap: Spacing.sm }}>
        <View style={styles.sectionHeader}>
          <Text style={[Typography.bodyMedium, { color: colors.text }]}>Core Control Plane Hubs</Text>
          <StatusBadge label="19 Modules" tone="info" />
        </View>
        <View style={styles.shortcutGrid}>
          {[
            { label: 'Industries', icon: 'Layers', route: '/(super-admin)/industries' },
            { label: 'Education Hub', icon: 'GraduationCap', route: '/(super-admin)/education' },
            { label: 'Nav Builder', icon: 'Compass', route: '/(super-admin)/navigation-builder' },
            { label: 'RBAC Matrix', icon: 'KeyRound', route: '/(super-admin)/permissions' },
            { label: 'B2B Vendors', icon: 'Store', route: '/(super-admin)/vendors' },
            { label: 'System Settings', icon: 'Settings', route: '/(super-admin)/settings' },
          ].map((item) => (
            <TouchableOpacity
              key={item.route}
              onPress={() => router.push(item.route as never)}
              style={[
                styles.shortcutTile,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <LucideIcon name={item.icon} size={18} color={colors.text} />
              <Text style={[Typography.caption, { color: colors.text }]} numberOfLines={1}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </DataCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  healthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  healthText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroEyebrow: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  heroMetric: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 2,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 4,
  },
  heroBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  heroChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  kpiCol: {
    width: '50%',
    padding: 5,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shortcutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  shortcutTile: {
    width: '48%',
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
