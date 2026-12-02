import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { AreaSparkChart, ChartCard } from '@/components/charts/SvgCharts';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { getAuthorizedModules } from '@/config/navigation';
import { ROLE_DEFINITIONS } from '@/config/roles';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useCampusStore } from '@/stores/campus.store';
import { useEducationStore } from '@/stores/education.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useVerticalsStore } from '@/stores/verticals.store';
import { INDUSTRY_COLORS, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';
import { formatCurrency } from '@/utils/format';
import { getMobileCustomVisibleFields, resolveMobileEntitlements } from '@/utils/branding';

export default function TenantDashboardScreen() {
  const router = useRouter();
  const { colors, industryColor } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const tenants = useAuthStore((s) => s.tenants);

  // Store selectors for live cross-industry telemetry
  const eduStudents = useEducationStore((s) => s.students);
  const eduTeachers = useEducationStore((s) => s.teachers);
  const eduFeeAccounts = useEducationStore((s) => s.feeAccounts);
  const eduExams = useEducationStore((s) => s.exams);
  const rcStudents = useCampusStore((s) => s.students);
  const rcBuildings = useCampusStore((s) => s.hostelBuildings);
  const rcPasses = useCampusStore((s) => s.gatePasses);
  const rcLeaves = useCampusStore((s) => s.leaveRequests);

  const patients = useVerticalsStore((s) => s.patients);
  const appointments = useVerticalsStore((s) => s.appointments);
  const prescriptions = useVerticalsStore((s) => s.prescriptions);
  const properties = useVerticalsStore((s) => s.properties);
  const siteVisits = useVerticalsStore((s) => s.siteVisits);
  const brokers = useVerticalsStore((s) => s.brokers);
  const products = useVerticalsStore((s) => s.products);
  const retailOrders = useVerticalsStore((s) => s.retailOrders);
  const tables = useVerticalsStore((s) => s.tables);
  const kdsTickets = useVerticalsStore((s) => s.kdsTickets);
  const rooms = useVerticalsStore((s) => s.rooms);
  const clients = useVerticalsStore((s) => s.clients);
  const projects = useVerticalsStore((s) => s.projects);
  const tasks = useVerticalsStore((s) => s.tasks);

  const approvals = usePlatformStore((s) => s.approvals);
  const leads = usePlatformStore((s) => s.leads);

  const roleDef = ROLE_DEFINITIONS[activeRoleId];
  const plans = useAuthStore((s) => s.plans);
  const tenant = tenants.find((t) => t.id === activeTenantId) ?? tenants[0];
  const entitlements = useMemo(() => resolveMobileEntitlements(tenant, plans), [tenant, plans]);
  const mobileCustomFields = useMemo(
    () => getMobileCustomVisibleFields(tenant, 'mobile'),
    [tenant],
  );
  const quickModules = useMemo(
    () => getAuthorizedModules(activeIndustry, activeRoleId, entitlements).slice(0, 6),
    [activeIndustry, activeRoleId, entitlements],
  );

  const metrics = useMemo(() => {
    switch (activeIndustry) {
      case IndustryType.EDUCATION: {
        const present = eduStudents.filter((s) => s.todayStatus === 'P').length;
        const feesDue = eduFeeAccounts.reduce((a, f) => a + f.outstandingBalance, 0);
        return {
          heroTitle: 'School Management Command',
          heroMetric: `${eduStudents.length} School Students`,
          heroSub: `${eduTeachers.length} teachers • ${eduExams.length} scheduled exams`,
          chartTitle: 'Term Attendance & Marksheet Completion (%)',
          chartData: [89, 92, 91, 94, 95, Math.round((present / Math.max(1, eduStudents.length)) * 100)],
          kpis: [
            { label: 'Present Today', value: `${present}/${eduStudents.length}`, trend: 'Live roll', icon: 'CalendarCheck' },
            { label: 'Outstanding Fees', value: formatCurrency(feesDue), trend: `${eduFeeAccounts.length} accounts`, icon: 'CreditCard' },
            { label: 'Faculty Active', value: `${eduTeachers.length}`, trend: '4.8 avg rating', icon: 'GraduationCap' },
            { label: 'Pending Approvals', value: `${approvals.filter((a) => a.status === 'PENDING').length}`, trend: 'Review queue', icon: 'FileCheck' },
          ],
          primaryAction: { label: 'Open Report Card Builder', route: '/(tenant)/education/report-card-builder' },
        };
      }
      case IndustryType.RESIDENTIAL_COLLEGE: {
        const hostellers = rcStudents.filter((s) => s.isHosteller).length;
        const occBeds = rcBuildings.reduce((a, b) => a + b.occupancy, 0);
        const capBeds = rcBuildings.reduce((a, b) => a + b.capacity, 0);
        const pendingLeaves = rcLeaves.filter((l) => l.status === 'PARENT_APPROVED').length;
        return {
          heroTitle: 'Residential College & Hostel ERP',
          heroMetric: `${rcStudents.length} College Scholars`,
          heroSub: `${hostellers} hostellers • ${rcBuildings.length} hostel blocks • ${rcPasses.length} QR gate passes`,
          chartTitle: 'Night Curfew Attendance Compliance (%)',
          chartData: [95, 96, 97, 96, 98, 99],
          kpis: [
            { label: 'Hostel Occupancy', value: `${occBeds}/${capBeds}`, trend: `${rcBuildings.length} blocks`, icon: 'BedDouble' },
            { label: 'Pending Outings', value: `${pendingLeaves}`, trend: 'Warden queue', icon: 'FileCheck' },
            { label: 'QR Gate Passes', value: `${rcPasses.length}`, trend: 'Live at gate', icon: 'QrCode' },
            { label: 'Streams Active', value: '3 Streams', trend: 'Sci / Com / Arts', icon: 'GraduationCap' },
          ],
          primaryAction: { label: 'Open Warden Command Center', route: '/(tenant)/campus/hostel-dashboard' },
        };
      }
      case IndustryType.HEALTHCARE:
        return {
          heroTitle: 'Clinical EHR Pulse',
          heroMetric: `${appointments.length} Visits Today`,
          heroSub: `${patients.length} registered patients • ${prescriptions.length} digital RX`,
          chartTitle: 'Outpatient Throughput',
          chartData: [18, 22, 24, 21, 28, 30],
          kpis: [
            { label: 'Patients Registry', value: `${patients.length}`, trend: 'MRN synced', icon: 'Users' },
            { label: 'Checked-In / Active', value: `${appointments.filter((a) => a.status !== 'COMPLETED').length}`, trend: 'Clinic queue', icon: 'Stethoscope' },
            { label: 'Active Prescriptions', value: `${prescriptions.length}`, trend: 'Verified RX', icon: 'Pill' },
            { label: 'Pending Approvals', value: `${approvals.filter((a) => a.status === 'PENDING').length}`, trend: 'Sign-offs', icon: 'FileCheck' },
          ],
          primaryAction: { label: 'Open Appointments Queue', route: '/(tenant)/healthcare/appointments' },
        };
      case IndustryType.REAL_ESTATE: {
        const portfolioVal = properties.reduce((a, p) => a + p.price, 0);
        return {
          heroTitle: 'Brokerage Portfolio',
          heroMetric: formatCurrency(portfolioVal),
          heroSub: `${properties.length} properties • ${brokers.length} active brokers`,
          chartTitle: 'Closed Sales Volume ($k)',
          chartData: [420, 560, 490, 680, 740, 890],
          kpis: [
            { label: 'Available Assets', value: `${properties.filter((p) => p.status === 'AVAILABLE').length}/${properties.length}`, trend: 'MLS live', icon: 'Building2' },
            { label: 'Scheduled Visits', value: `${siteVisits.length}`, trend: 'Field tours', icon: 'Compass' },
            { label: 'CRM Leads', value: `${leads.length}`, trend: 'Pipeline', icon: 'Sparkles' },
            { label: 'Active Brokers', value: `${brokers.length}`, trend: 'Commission ready', icon: 'Award' },
          ],
          primaryAction: { label: 'Browse Properties Portfolio', route: '/(tenant)/real-estate/properties' },
        };
      }
      case IndustryType.RETAIL_WHOLESALE: {
        const lowCount = products.filter((p) => p.stock <= p.lowStockThreshold).length;
        const totalSales = retailOrders.reduce((a, o) => a + o.total, 0);
        return {
          heroTitle: 'Store & Warehouse POS',
          heroMetric: formatCurrency(totalSales),
          heroSub: `${retailOrders.length} orders processed • ${products.length} catalog SKUs`,
          chartTitle: 'Hourly POS Register Throughput ($)',
          chartData: [320, 480, 590, 710, 640, Math.round(totalSales)],
          kpis: [
            { label: 'SKUs in Catalog', value: `${products.length}`, trend: 'Barcodes ready', icon: 'ShoppingBag' },
            { label: 'Low Stock Alerts', value: `${lowCount}`, trend: lowCount > 0 ? 'Reorder now' : 'Healthy', icon: 'AlertTriangle' },
            { label: 'POS Orders', value: `${retailOrders.length}`, trend: 'Today + recent', icon: 'Receipt' },
            { label: 'Pending Approvals', value: `${approvals.filter((a) => a.status === 'PENDING').length}`, trend: 'Refunds/PO', icon: 'FileCheck' },
          ],
          primaryAction: { label: 'Launch Mobile POS Terminal', route: '/(tenant)/retail/pos' },
        };
      }
      case IndustryType.RESTAURANT_HOTEL: {
        const occTables = tables.filter((t) => t.status === 'OCCUPIED').length;
        const activeKds = kdsTickets.filter((k) => k.status !== 'COMPLETED').length;
        const occRooms = rooms.filter((r) => r.status === 'OCCUPIED').length;
        return {
          heroTitle: 'Floor & Kitchen Live',
          heroMetric: `${occTables}/${tables.length} Tables`,
          heroSub: `${activeKds} active KDS tickets • ${occRooms}/${rooms.length} suites occupied`,
          chartTitle: 'Dining & Room Service Covers',
          chartData: [24, 38, 44, 52, 61, 68],
          kpis: [
            { label: 'Active Kitchen Queue', value: `${activeKds}`, trend: 'KDS live timers', icon: 'Flame' },
            { label: 'Occupied Rooms', value: `${occRooms}/${rooms.length}`, trend: 'Hotel front desk', icon: 'BedDouble' },
            { label: 'Floor Tables', value: `${tables.length}`, trend: `${occTables} seated`, icon: 'UtensilsCrossed' },
            { label: 'CRM Leads', value: `${leads.length}`, trend: 'Event inquiries', icon: 'Sparkles' },
          ],
          primaryAction: { label: 'Open Live Kitchen Display (KDS)', route: '/(tenant)/restaurant/kds' },
        };
      }
      case IndustryType.SERVICE_AGENCY: {
        const retainerMrr = clients.reduce((a, c) => a + c.monthlyRetainer, 0);
        return {
          heroTitle: 'Client Delivery & Retainers',
          heroMetric: formatCurrency(retainerMrr),
          heroSub: `${clients.length} retainers • ${projects.length} active sprint projects`,
          chartTitle: 'Weekly Billable Hours Velocity',
          chartData: [96, 112, 108, 124, 132, 140],
          kpis: [
            { label: 'Retainer Clients', value: `${clients.length}`, trend: 'Recurring MRR', icon: 'Briefcase' },
            { label: 'Active Projects', value: `${projects.length}`, trend: 'On schedule', icon: 'FolderKanban' },
            { label: 'Open Tasks', value: `${tasks.filter((t) => t.stage !== 'DONE').length}`, trend: 'Delivery board', icon: 'CheckSquare' },
            { label: 'Pending Approvals', value: `${approvals.filter((a) => a.status === 'PENDING').length}`, trend: 'Sign-offs', icon: 'FileCheck' },
          ],
          primaryAction: { label: 'Open Projects & Timesheets', route: '/(tenant)/agency/timesheets' },
        };
      }
    }
  }, [
    activeIndustry,
    eduStudents,
    eduTeachers,
    eduFeeAccounts,
    eduExams,
    rcStudents,
    rcBuildings,
    rcPasses,
    rcLeaves,
    patients,
    appointments,
    prescriptions,
    properties,
    siteVisits,
    brokers,
    products,
    retailOrders,
    tables,
    kdsTickets,
    rooms,
    clients,
    projects,
    tasks,
    approvals,
    leads,
  ]);

  return (
    <ScreenShell
      title={tenant.name}
      subtitle={`${INDUSTRY_COLORS[activeIndustry].label} • ${roleDef.shortLabel}`}
    >
      <SimulatedBanner text={`Active Persona: ${roleDef.label} (${activeRoleId})`} />

      {/* Industry-Branded Hero Card */}
      <DataCard style={{ backgroundColor: industryColor.accent, borderColor: industryColor.accent, gap: 10 }}>
        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroEyebrow}>
              {metrics.heroTitle.toUpperCase()} • {entitlements.planCode}
            </Text>
            <Text style={styles.heroValue}>{metrics.heroMetric}</Text>
            <Text style={styles.heroSub}>{metrics.heroSub}</Text>
            {mobileCustomFields.length > 0 ? (
              <Text style={[styles.heroSub, { marginTop: 4, opacity: 0.9 }]} numberOfLines={2}>
                {mobileCustomFields.map((f) => `${f.label}: ${f.value}`).join(' • ')}
              </Text>
            ) : null}
          </View>
          <StatusBadge label={tenant.plan} tone="neutral" showIcon={false} />
        </View>
        <TouchableOpacity
          onPress={() => router.push(metrics.primaryAction.route as never)}
          style={styles.heroActionBtn}
        >
          <Text style={styles.heroActionText}>{metrics.primaryAction.label}</Text>
          <LucideIcon name="ChevronRight" size={16} color="#FFFFFF" />
        </TouchableOpacity>
      </DataCard>

      {/* 4 Live Industry KPI Cards */}
      <View style={styles.kpiGrid}>
        {metrics.kpis.map((kpi) => (
          <View key={kpi.label} style={styles.kpiCol}>
            <StatCard
              label={kpi.label}
              value={kpi.value}
              trend={kpi.trend}
              trendTone="success"
              icon={kpi.icon}
            />
          </View>
        ))}
      </View>

      <ChartCard title={metrics.chartTitle} subtitle="Mobile live store snapshot" badge="Synced">
        <AreaSparkChart
          data={metrics.chartData}
          labels={['1', '2', '3', '4', '5', 'Now']}
          color={industryColor.accent}
          height={138}
        />
      </ChartCard>

      {/* Role-Authorized Modules */}
      <View style={styles.sectionHeader}>
        <Text style={[Typography.h3, { color: colors.text }]}>Authorized Quick Launch</Text>
        <TouchableOpacity onPress={() => router.push('/(tenant)/more' as never)}>
          <Text style={[Typography.bodyMedium, { color: colors.primary }]}>All Modules</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {quickModules.map((mod) => (
          <TouchableOpacity
            key={mod.id}
            onPress={() => router.push(mod.route as never)}
            style={[
              styles.quickTile,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
              <LucideIcon name={mod.iconName} size={18} color={colors.primary} />
            </View>
            <Text style={[Typography.bodyMedium, { color: colors.text }]} numberOfLines={1}>
              {mod.title}
            </Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
              {mod.group}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <PrimaryButton
        label="Open Role & Industry Switcher"
        leftIcon="Layers"
        onPress={() => router.push('/(tenant)/more' as never)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  heroEyebrow: { color: 'rgba(255,255,255,0.78)', fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  heroValue: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', marginTop: 2 },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontSize: 12, marginTop: 2 },
  heroActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 4,
  },
  heroActionText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  kpiCol: { width: '50%', padding: 5 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  quickTile: { width: 148, padding: 12, borderRadius: 14, borderWidth: 1, gap: 6 },
  quickIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
