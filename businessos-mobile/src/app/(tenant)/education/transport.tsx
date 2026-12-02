import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const INITIAL_ROUTES = [
  { id: 'bus-1', code: 'ROUTE-04 (North)', driver: 'Robert Vance', vehicle: 'Bus #BN-402', nextStop: 'Oakridge Blvd', etaMins: 6, speedMph: 28, studentsOnboard: 31, status: 'EN_ROUTE' as const },
  { id: 'bus-2', code: 'ROUTE-07 (West)', driver: 'Carlos Diaz', vehicle: 'Bus #BN-118', nextStop: 'Pine Crest Station', etaMins: 11, speedMph: 32, studentsOnboard: 27, status: 'EN_ROUTE' as const },
  { id: 'bus-3', code: 'ROUTE-11 (South)', driver: 'Alan Mercer', vehicle: 'Bus #BN-209', nextStop: 'Campus Depot', etaMins: 0, speedMph: 0, studentsOnboard: 0, status: 'ARRIVED' as const },
];

export default function EducationTransportScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const [live, setLive] = useState(true);
  const [routes, setRoutes] = useState(INITIAL_ROUTES);

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => {
      setRoutes((prev) =>
        prev.map((r) =>
          r.status === 'EN_ROUTE'
            ? {
                ...r,
                speedMph: Math.max(18, Math.min(38, r.speedMph + (Math.random() > 0.5 ? 2 : -2))),
                etaMins: r.etaMins <= 1 ? 8 : r.etaMins - 1,
              }
            : r,
        ),
      );
    }, 3500);
    return () => clearInterval(timer);
  }, [live]);

  return (
    <ScreenShell
      title="Transport & Bus GPS"
      subtitle="Fleet Tracking, Drivers & Simulated Telemetry"
      showBack
      rightSlot={<StatusBadge label={live ? 'GPS LIVE' : 'PAUSED'} tone={live ? 'success' : 'warning'} />}
    >
      <SimulatedBanner text="Simulated Fleet Telemetry — Real-Time ETA & RFID Boarding Preview" />

      <PrimaryButton
        label={live ? 'Pause Live Telemetry' : 'Resume Telemetry Stream'}
        leftIcon={live ? 'Pause' : 'Play'}
        onPress={() => setLive((v) => !v)}
      />

      {routes.map((rt) => (
        <DataCard key={rt.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{rt.code}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {rt.vehicle} • Driver: {rt.driver}
              </Text>
            </View>
            <StatusBadge label={rt.status.replace('_', ' ')} tone={rt.status === 'EN_ROUTE' ? 'info' : 'success'} />
          </View>
          <View style={[styles.telemetryStrip, { backgroundColor: colors.surfaceSubtle }]}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>Next: {rt.nextStop}</Text>
            <Text style={[Typography.bodyMedium, { color: colors.primary }]}>
              {rt.status === 'ARRIVED' ? 'At Depot' : `ETA ${rt.etaMins} min • ${rt.speedMph} mph`}
            </Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              {rt.studentsOnboard} students boarded
            </Text>
            <SecondaryButton
              label="Ping Driver"
              compact
              onPress={() => showToast('Dispatch Ping Sent', `Notified ${rt.driver} on ${rt.vehicle} (simulated).`, 'info')}
            />
          </View>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  telemetryStrip: { padding: 10, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
