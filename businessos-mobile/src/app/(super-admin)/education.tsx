import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem, StatCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';

const ARCHETYPES = [
  { id: 'k12', name: 'K-12 Multi-Campus School', curricula: 'CBSE, ICSE, IB MYP/DP, Common Core', tenants: 24, enabled: true },
  { id: 'coach', name: 'Test-Prep & Coaching Institute', curricula: 'JEE, NEET, SAT, Cohort Batches', tenants: 12, enabled: true },
  { id: 'univ', name: 'Autonomous College / University', curricula: 'OBE Credits, Semester GPA & CBCS', tenants: 6, enabled: true },
];

export default function SuperAdminEducationScreen() {
  const router = useRouter();
  const { colors } = useAppTheme(true);
  const showToast = useUiStore((s) => s.showToast);
  const switchTenant = useAuthStore((s) => s.switchTenant);
  const switchRole = useAuthStore((s) => s.switchRole);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const [archetypeEnabled, setArchetypeEnabled] = useState<Record<string, boolean>>({
    k12: true,
    coach: true,
    univ: true,
  });

  const eduToken = INDUSTRY_COLORS[IndustryType.EDUCATION];

  const handleImpersonate = (roleId: 'EDU_OWNER' | 'EDU_TEACHER' | 'EDU_PARENT') => {
    switchTenant('tenant-edu');
    switchRole(roleId);
    showToast('Education Workspace Loaded', `Previewing Beacon Academy as ${roleId}.`, 'info');
    if (roleId === 'EDU_TEACHER') router.replace('/(portals)/teacher' as never);
    else if (roleId === 'EDU_PARENT') router.replace('/(portals)/parent' as never);
    else router.replace('/(tenant)/dashboard' as never);
  };

  return (
    <ScreenShell
      title="Education Vertical Hub"
      subtitle="Institution Archetypes, Report Card Engine & Rollouts"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Super Admin Education Control — Manage Vertical Flags & Preview Portals" />

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: eduToken.accent, gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>Beacon Academy Flagship</Text>
          <StatusBadge label="v2.5.0 LIVE" tone="success" />
        </View>
        <Text style={[Typography.caption, { color: colors.textSecondary }]}>
          Includes 21 academic & campus modules, WYSIWYG Report Card Builder, Teacher 22-module workspace, and live Bus GPS telemetry.
        </Text>
        <View style={styles.btnRow}>
          <View style={{ flex: 1 }}>
            <PrimaryButton label="Open as Admin" compact onPress={() => handleImpersonate('EDU_OWNER')} />
          </View>
          <View style={{ flex: 1 }}>
            <SecondaryButton label="Teacher Portal" compact onPress={() => handleImpersonate('EDU_TEACHER')} />
          </View>
        </View>
      </DataCard>

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Edu Tenants" value="42" trend="+31.6% QoQ" trendTone="success" icon="GraduationCap" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Students Tracked" value="28.4k" trend="98.2% active" trendTone="success" icon="Users" />
        </View>
      </View>

      <Text style={[Typography.h3, { color: colors.text }]}>Institution Archetypes</Text>
      {ARCHETYPES.map((arch) => (
        <DataCard key={arch.id} style={{ gap: 6 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{arch.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {arch.curricula} • {arch.tenants} campuses
              </Text>
            </View>
            <Switch
              value={archetypeEnabled[arch.id]}
              onValueChange={(next) => {
                setArchetypeEnabled((p) => ({ ...p, [arch.id]: next }));
                appendAuditLog('EDU_ARCHETYPE_TOGGLED', arch.name, `Provisioning set to ${next}`);
                showToast('Archetype Updated', `${arch.name} provisioning ${next ? 'enabled' : 'paused'}.`);
              }}
              trackColor={{ false: colors.border, true: eduToken.accent }}
            />
          </View>
        </DataCard>
      ))}

      <Text style={[Typography.h3, { color: colors.text }]}>Engine Subsystems</Text>
      <ListItem
        title="Report Card & Marksheet Engine"
        subtitle="v2.5.0 • 9 Presets, QR Seals, GPA Scales"
        badge="PRIORITY"
        badgeTone="primary"
        onPress={() => {
          switchTenant('tenant-edu');
          switchRole('EDU_OWNER');
          router.push('/(tenant)/education/report-card-builder' as never);
        }}
      />
      <ListItem
        title="Parent Mobile Companion Preview"
        subtitle="Multi-child selector, Fee UPI & Bus Telemetry"
        badge="PORTAL"
        badgeTone="info"
        onPress={() => handleImpersonate('EDU_PARENT')}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
  },
});
