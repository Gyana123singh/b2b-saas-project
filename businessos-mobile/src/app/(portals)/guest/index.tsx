import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function GuestPortalScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const rooms = useVerticalsStore((s) => s.rooms);
  const menu = useVerticalsStore((s) => s.menu);
  const reservations = useVerticalsStore((s) => s.reservations);
  const showToast = useUiStore((s) => s.showToast);

  const stay = rooms.find((r) => r.status === 'OCCUPIED') ?? rooms[0];
  const stayFolio = stay.nightlyRate * Math.max(1, stay.nights);

  return (
    <ScreenShell title="Hospitality Guest Portal" subtitle="Digital Suite Key, Dining & Room Service" showBack>
      <SimulatedBanner text="RH_GUEST Experience — Digital Key Unlock & In-Room Dining Requests" />

      <DataCard style={{ backgroundColor: colors.primary, borderColor: colors.primary, gap: 10 }}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '700' }}>ACTIVE SUITE STAY</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800' }}>
              {stay.roomNo} • {stay.type}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13 }}>
              {stay.guestName ?? 'Registered Guest'} • {stay.nights} Nights Stay
            </Text>
          </View>
          <LucideIcon name="KeyRound" size={28} color="#FFFFFF" />
        </View>
        <SecondaryButton
          label="Tap to Unlock Suite Door (Simulated NFC)"
          leftIcon="Unlock"
          onPress={() => showToast('Suite Unlocked (Simulated)', `${stay.roomNo} BLE digital key pulsed.`, 'success')}
        />
      </DataCard>

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Current Folio" value={formatCurrency(stayFolio)} trend="Express checkout" trendTone="info" icon="Receipt" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Reservations" value={`${reservations.length}`} trend="Dining confirmed" trendTone="success" icon="UtensilsCrossed" />
        </View>
      </View>

      <Text style={[Typography.h3, { color: colors.text }]}>1-Tap Room Service Favorites</Text>
      {menu
        .filter((m) => m.available)
        .slice(0, 3)
        .map((dish) => (
          <DataCard key={dish.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{dish.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  ~{dish.prepMins} min • {formatCurrency(dish.price)} {dish.dietaryTag ? `• ${dish.dietaryTag}` : ''}
                </Text>
              </View>
              <PrimaryButton
                label="Order"
                compact
                onPress={() =>
                  showToast('Room Service Ordered', `${dish.name} sent to Kitchen Display (simulated).`, 'success')
                }
              />
            </View>
          </DataCard>
        ))}

      <SecondaryButton
        label="View All Dining Menu Items"
        leftIcon="BookOpen"
        onPress={() => router.push('/(tenant)/restaurant/menu' as never)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
