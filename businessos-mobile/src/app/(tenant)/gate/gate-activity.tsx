import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function GateActivityScreen() {
  const { colors } = useAppTheme();
  const movements = useCampusStore((s) => s.movements);

  return (
    <ScreenShell title="Gate Movement Log" subtitle="Live Student Exit & Return Audit Trail" showBack>
      {movements.map((m) => (
        <DataCard key={m.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{m.studentName}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {m.rollNo} • Pass {m.gatePassId ?? 'N/A'}
              </Text>
            </View>
            <StatusBadge
              label={m.movementType}
              tone={m.movementType === 'EXIT' ? 'warning' : 'success'}
            />
          </View>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>
            Timestamp: {m.timestamp.replace('T', ' ').slice(0, 16)} • Verified by {m.verifiedBy}
          </Text>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
