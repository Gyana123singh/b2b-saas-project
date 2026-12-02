import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function AgencyRetainersScreen() {
  const { colors } = useAppTheme();
  const clients = useVerticalsStore((s) => s.clients);

  return (
    <ScreenShell title="Retainer Burn & Utilization" subtitle="Monthly Contract Hours vs Logged Time" showBack>
      <SimulatedBanner text="Proactive Alerts When Client Burn Exceeds 90% Allocation" />

      {clients.map((cli) => {
        const burnPct = Math.min(100, Math.round((cli.hoursUsed / Math.max(1, cli.hoursIncluded)) * 100));
        const overBurn = cli.hoursUsed > cli.hoursIncluded;
        return (
          <DataCard key={cli.id} style={{ gap: Spacing.sm }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{cli.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Lead: {cli.accountLead} • {formatCurrency(cli.monthlyRetainer)}/mo
                </Text>
              </View>
              <StatusBadge label={overBurn ? 'OVER BURN' : `${burnPct}% USED`} tone={overBurn ? 'danger' : 'success'} />
            </View>
            <ProgressIndicator
              progress={burnPct}
              label={`Hours Consumed: ${cli.hoursUsed}h / ${cli.hoursIncluded}h`}
              color={overBurn ? colors.danger : colors.primary}
            />
          </DataCard>
        );
      })}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
