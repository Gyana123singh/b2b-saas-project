import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatTimer } from '@/utils/format';

export default function RestaurantOrdersScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const kdsTickets = useVerticalsStore((s) => s.kdsTickets);

  return (
    <ScreenShell
      title="F&B Active Orders"
      subtitle="Dine-In, Takeaway & Room Service Tickets"
      showBack
      rightSlot={
        <PrimaryButton label="Open KDS" leftIcon="Flame" compact onPress={() => router.push('/(tenant)/restaurant/kds' as never)} />
      }
    >
      <SimulatedBanner text="Tickets Synchronized Between Servers & Kitchen Line Display" />

      {kdsTickets.map((tkt) => (
        <DataCard key={tkt.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>
                {tkt.ticketNo} • {tkt.tableLabel}
              </Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {tkt.orderType.replace('_', ' ')} • Server: {tkt.serverName} • {formatTimer(tkt.elapsedSeconds)}
              </Text>
            </View>
            <StatusBadge
              label={tkt.status}
              tone={
                tkt.status === 'COMPLETED'
                  ? 'success'
                  : tkt.status === 'READY'
                    ? 'info'
                    : tkt.status === 'PREPARING'
                      ? 'warning'
                      : 'danger'
              }
            />
          </View>
          {tkt.items.map((item, i) => (
            <Text key={i} style={[Typography.body, { color: colors.textSecondary }]}>
              {item.qty}x {item.name} {item.note ? `(${item.note})` : ''}
            </Text>
          ))}
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
