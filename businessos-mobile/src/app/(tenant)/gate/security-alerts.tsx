import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function SecurityAlertsScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const alerts = useCampusStore((s) => s.alerts);
  const resolveAlert = useCampusStore((s) => s.resolveAlert);

  return (
    <ScreenShell title="Security Alerts" subtitle="Overdue Returns, Expired Passes & Overstays" showBack>
      {alerts.map((a) => (
        <DataCard
          key={a.id}
          style={{
            borderLeftWidth: 4,
            borderLeftColor: a.status === 'ACTIVE' ? colors.danger : colors.success,
            gap: Spacing.xs,
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[Typography.h3, { color: colors.text, flex: 1 }]}>{a.title}</Text>
            <StatusBadge label={a.status} tone={a.status === 'ACTIVE' ? 'danger' : 'success'} />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{a.description}</Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            {a.type.replace('_', ' ')} • {a.raisedAt.replace('T', ' ').slice(0, 16)}
          </Text>
          {a.status === 'ACTIVE' && (
            <SecondaryButton
              label="Acknowledge & Resolve"
              leftIcon="CheckCircle2"
              compact
              onPress={() => {
                resolveAlert(a.id);
                showToast('Alert Cleared', `${a.title} resolved at Gate.`, 'success');
              }}
            />
          )}
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
