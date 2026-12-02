import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function AgencyProjectsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const projects = useVerticalsStore((s) => s.projects);

  return (
    <ScreenShell title="Projects & Sprints" subtitle={`${projects.length} Active Delivery Streams`} showBack>
      <SimulatedBanner text="Milestone Progress, Budget Cap & Task Sprint Jumps" />

      {projects.map((prj) => (
        <DataCard key={prj.id} style={{ gap: Spacing.sm }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{prj.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {prj.clientName} • Lead: {prj.lead} • Due {prj.dueDate}
              </Text>
            </View>
            <StatusBadge
              label={prj.status}
              tone={prj.status === 'COMPLETED' ? 'success' : prj.status === 'REVIEW' ? 'warning' : 'primary'}
            />
          </View>
          <Text style={[Typography.bodyMedium, { color: colors.text }]}>
            Sprint Budget: {formatCurrency(prj.budgetUsd)}
          </Text>
          <ProgressIndicator progress={prj.progressPct} label={`Sprint Completion (${prj.progressPct}%)`} />
          <SecondaryButton
            label="Open Task Execution Board"
            compact
            leftIcon="CheckSquare"
            onPress={() => router.push('/(tenant)/agency/tasks' as never)}
          />
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
