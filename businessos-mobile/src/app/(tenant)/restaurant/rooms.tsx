import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RestaurantRoomsScreen() {
  const { colors } = useAppTheme();
  const rooms = useVerticalsStore((s) => s.rooms);
  const toggleRoomStatus = useVerticalsStore((s) => s.toggleRoomStatus);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <ScreenShell title="Hotel Rooms & Suites" subtitle="Front Desk Check-In & Housekeeping Status" showBack>
      <SimulatedBanner text="Switch Room Readiness Across Occupied, Cleaning & Available" />

      {rooms.map((rm) => (
        <DataCard key={rm.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>
                {rm.roomNo} • {rm.type}
              </Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {formatCurrency(rm.nightlyRate)} / night {rm.guestName ? `• Guest: ${rm.guestName} (${rm.nights} nights)` : ''}
              </Text>
            </View>
            <StatusBadge
              label={rm.status}
              tone={
                rm.status === 'AVAILABLE'
                  ? 'success'
                  : rm.status === 'OCCUPIED'
                    ? 'primary'
                    : rm.status === 'CLEANING'
                      ? 'warning'
                      : 'info'
              }
            />
          </View>
          <View style={styles.btnRow}>
            {rm.status === 'AVAILABLE' ? (
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Quick Check-In Guest"
                  compact
                  onPress={() => {
                    toggleRoomStatus(rm.id, 'OCCUPIED', 'Vip Check-In Guest');
                    showToast('Checked In', `${rm.roomNo} occupied.`, 'success');
                  }}
                />
              </View>
            ) : rm.status === 'OCCUPIED' ? (
              <View style={{ flex: 1 }}>
                <SecondaryButton
                  label="Check Out -> Cleaning"
                  compact
                  onPress={() => {
                    toggleRoomStatus(rm.id, 'CLEANING');
                    showToast('Checked Out', `${rm.roomNo} sent to housekeeping.`, 'info');
                  }}
                />
              </View>
            ) : (
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Mark Inspected & Ready"
                  compact
                  onPress={() => {
                    toggleRoomStatus(rm.id, 'AVAILABLE');
                    showToast('Housekeeping Done', `${rm.roomNo} ready for guests.`, 'success');
                  }}
                />
              </View>
            )}
          </View>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
