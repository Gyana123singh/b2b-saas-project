import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem, StatCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { TENANT_MODULE_DIRECTORY } from '@/config/navigation';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';
import { formatCurrency } from '@/utils/format';

export default function AgencyHubScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const clients = useVerticalsStore((s) => s.clients);
  const projects = useVerticalsStore((s) => s.projects);
  const tasks = useVerticalsStore((s) => s.tasks);

  const modules = TENANT_MODULE_DIRECTORY[IndustryType.SERVICE_AGENCY];
  const mrr = clients.reduce((a, c) => a + c.monthlyRetainer, 0);

  return (
    <ScreenShell title="Digital & Service Agency" subtitle="Retainers, Sprints, Task Board & Billable Timer" showBack>
      <SimulatedBanner text="Agency Operations — Retainer Burn & Creative Delivery" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Retainer MRR" value={formatCurrency(mrr)} trend={`${clients.length} accounts`} trendTone="success" icon="Briefcase" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Open Tasks" value={`${tasks.filter((t) => t.stage !== 'DONE').length}`} trend={`${projects.length} active sprints`} trendTone="info" icon="FolderKanban" />
        </View>
      </View>

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>Billable Timer & Sprint Delivery</Text>
          <StatusBadge label="TIMER LIVE" tone="primary" />
        </View>
        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Track billable hours with a live stopwatch timer, monitor client retainer hours burn and cycle sprint task stages.
        </Text>
        <PrimaryButton
          label="Open Live Timesheets & Timer"
          leftIcon="Clock"
          onPress={() => router.push('/(tenant)/agency/timesheets' as never)}
        />
      </DataCard>

      {modules.map((mod) => (
        <ListItem
          key={mod.id}
          title={mod.title}
          subtitle={mod.subtitle}
          left={
            <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
              <LucideIcon name={mod.iconName} size={18} color={colors.primary} />
            </View>
          }
          onPress={() => router.push(mod.route as never)}
        />
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  iconBox: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
