import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { GatePassStatus } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function GateDashboardScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const gatePasses = useCampusStore((s) => s.gatePasses);
  const visitors = useCampusStore((s) => s.visitors);
  const movements = useCampusStore((s) => s.movements);
  const alerts = useCampusStore((s) => s.alerts);

  const stats = useMemo(() => {
    const activePasses = gatePasses.filter((g) => g.status === GatePassStatus.ACTIVE).length;
    const studentsOutside = gatePasses.filter((g) => g.status === GatePassStatus.USED && !g.returnTime).length;
    const visitorsInside = visitors.filter((v) => v.status === 'INSIDE').length;
    const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE').length;
    return { activePasses, studentsOutside, visitorsInside, activeAlerts };
  }, [gatePasses, visitors, alerts]);

  const actions = [
    { label: 'Student Exit', sub: `${stats.activePasses} ready`, route: '/(tenant)/gate/student-exit', icon: 'LogOut', color: '#EA580C' },
    { label: 'Student Return', sub: `${stats.studentsOutside} outside`, route: '/(tenant)/gate/student-return', icon: 'LogIn', color: '#16A34A' },
    { label: 'Visitors Log', sub: `${stats.visitorsInside} inside`, route: '/(tenant)/gate/visitors', icon: 'UserCheck', color: '#0284C7' },
    { label: 'Gate Activity', sub: `${movements.length} events`, route: '/(tenant)/gate/gate-activity', icon: 'Activity', color: '#4F46E5' },
    { label: 'Pass Lookup', sub: 'Verify ID/QR', route: '/(tenant)/gate/gate-verify', icon: 'ShieldCheck', color: '#7C3AED' },
    { label: 'Security Alerts', sub: `${stats.activeAlerts} active`, route: '/(tenant)/gate/security-alerts', icon: 'ShieldAlert', color: '#DC2626' },
  ];

  return (
    <ScreenShell title="Main Gate Security" subtitle="Raju Singh • Shift A (06:00 AM – 02:00 PM)">
      <SimulatedBanner text="High-Contrast Outdoor Gate Console — Synced with Warden & Parent Approvals" />

      {/* Giant High-Contrast QR Scan CTA */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push('/(tenant)/gate/qr-scanner' as never)}
        style={[styles.heroScanBtn, { backgroundColor: '#0F172A', borderColor: colors.primary }]}
      >
        <View style={[styles.scanIconWrap, { backgroundColor: colors.primary }]}>
          <LucideIcon name="QrCode" size={34} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[Typography.h2, { color: '#FFFFFF' }]}>SCAN QR GATE PASS</Text>
          <Text style={[Typography.caption, { color: '#CBD5E1' }]}>
            Verify student exit or return at Main Gate
          </Text>
        </View>
        <LucideIcon name="ChevronRight" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard
            label="Students Outside"
            value={`${stats.studentsOutside}`}
            trend="Awaiting return"
            trendTone={stats.studentsOutside > 0 ? 'warning' : 'success'}
            icon="LogOut"
          />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard
            label="Visitors Inside"
            value={`${stats.visitorsInside}`}
            trend="Active passes"
            trendTone="info"
            icon="UserCheck"
          />
        </View>
      </View>

      <View style={styles.grid}>
        {actions.map((item) => (
          <TouchableOpacity
            key={item.route}
            activeOpacity={0.8}
            onPress={() => router.push(item.route as never)}
            style={[styles.tile, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.tileIcon, { backgroundColor: `${item.color}18` }]}>
              <LucideIcon name={item.icon as never} size={22} color={item.color} />
            </View>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>{item.label}</Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>{item.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[Typography.h3, { color: colors.text }]}>Recent Gate Movements</Text>
      {movements.slice(0, 4).map((m) => (
        <DataCard key={m.id} style={{ gap: 4 }}>
          <View style={styles.rowBetween}>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>{m.studentName}</Text>
            <StatusBadge
              label={m.movementType}
              tone={m.movementType === 'EXIT' ? 'warning' : 'success'}
            />
          </View>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            {m.rollNo} • {m.timestamp.replace('T', ' ').slice(0, 16)} • By {m.verifiedBy}
          </Text>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Radii.xl,
    borderWidth: 2,
    gap: Spacing.md,
  },
  scanIconWrap: {
    width: 58,
    height: 58,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48%',
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: 6,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
