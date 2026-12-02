import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RestaurantBookingsScreen() {
  const { colors } = useAppTheme();
  const rooms = useVerticalsStore((s) => s.rooms);
  const toggleRoomStatus = useVerticalsStore((s) => s.toggleRoomStatus);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Hotel Guest Folios & Stays" subtitle="Check-Ins, Nightly Folios & Settlement" showBack>
      <SimulatedBanner text="Simulated Guest Folios — Track Room Nights & Check-Out Billing" />

      {rooms
        .filter((r) => r.status === 'OCCUPIED')
        .map((rm) => {
          const folio = rm.nightlyRate * Math.max(1, rm.nights);
          return (
            <DataCard key={rm.id} style={{ gap: Spacing.xs }}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.h3, { color: colors.text }]}>{rm.guestName}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>
                    {rm.roomNo} ({rm.type}) • {rm.nights} nights @ {formatCurrency(rm.nightlyRate)}
                  </Text>
                </View>
                <StatusBadge label={formatCurrency(folio)} tone="primary" />
              </View>
              <PrimaryButton
                label="Settle Folio & Check Out (Simulated)"
                compact
                onPress={() => {
                  toggleRoomStatus(rm.id, 'CLEANING');
                  showToast('Guest Checked Out', `Settled ${formatCurrency(folio)} folio for ${rm.guestName}.`, 'success');
                }}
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
