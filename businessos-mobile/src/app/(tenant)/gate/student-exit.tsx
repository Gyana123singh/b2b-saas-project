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

export default function StudentExitScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const gatePasses = useCampusStore((s) => s.gatePasses);
  const verifyAndConfirmExit = useCampusStore((s) => s.verifyAndConfirmExit);

  const readyToExit = useMemo(
    () => gatePasses.filter((g) => g.status === GatePassStatus.ACTIVE),
    [gatePasses],
  );

  return (
    <ScreenShell title="Student Exit Desk" subtitle="Approved QR Gate Passes Ready for Exit" showBack>
      {readyToExit.length === 0 ? (
        <DataCard>
          <Text style={[Typography.body, { color: colors.textMuted, textAlign: 'center' }]}>
            No active gate passes awaiting exit.
          </Text>
        </DataCard>
      ) : (
        readyToExit.map((gp) => (
          <DataCard key={gp.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{gp.studentName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {gp.rollNo} • {gp.buildingName} Room {gp.roomNumber}
                </Text>
              </View>
              <StatusBadge label="READY TO EXIT" tone="success" />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Destination: {gp.destination} • Until {gp.validUntil.slice(0, 10)}
            </Text>
            <PrimaryButton
              label="Confirm Exit at Main Gate"
              leftIcon="LogOut"
              onPress={() => {
                verifyAndConfirmExit(gp.id, 'Raju Singh (Watchman)');
                showToast('Exit Logged', `${gp.studentName} exited campus.`, 'success');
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
