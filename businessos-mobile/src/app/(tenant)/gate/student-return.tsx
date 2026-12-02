import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { GatePassStatus } from '@/types/campus';
import { Spacing, Typography } from '@/theme/tokens';

export default function StudentReturnScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const gatePasses = useCampusStore((s) => s.gatePasses);
  const confirmReturn = useCampusStore((s) => s.confirmReturn);

  const outsideStudents = useMemo(
    () => gatePasses.filter((g) => g.status === GatePassStatus.USED && !g.returnTime),
    [gatePasses],
  );

  return (
    <ScreenShell title="Student Return Desk" subtitle="Students Currently Outside Campus" showBack>
      {outsideStudents.length === 0 ? (
        <DataCard>
          <Text style={[Typography.body, { color: colors.textMuted, textAlign: 'center' }]}>
            All students are currently inside campus.
          </Text>
        </DataCard>
      ) : (
        outsideStudents.map((gp) => (
          <DataCard key={gp.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{gp.studentName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {gp.rollNo} • {gp.buildingName} Room {gp.roomNumber}
                </Text>
              </View>
              <StatusBadge label="OUTSIDE" tone="warning" />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Exited: {gp.exitTime?.replace('T', ' ').slice(0, 16) ?? 'Today'}{'\n'}
              Due Back: {gp.validUntil.slice(0, 10)} • Destination: {gp.destination}
            </Text>
            <PrimaryButton
              label="Confirm Return Inside Campus"
              leftIcon="LogIn"
              onPress={() => {
                confirmReturn(gp.id, 'Raju Singh (Watchman)');
                showToast('Return Logged', `${gp.studentName} returned safely to campus.`, 'success');
              }}
            />
          </DataCard>
        ))
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
