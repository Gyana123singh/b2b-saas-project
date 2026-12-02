import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const INITIAL_DORMS = [
  { id: 'd-1', building: 'North STEM Residence Hall', warden: 'Mr. Arthur Davies', room: 'N-204', totalBeds: 40, occupiedBeds: 36, status: 'NORMAL' as const },
  { id: 'd-2', building: 'Scholars West Wing (Girls)', warden: 'Ms. Clara Oswald', room: 'W-112', totalBeds: 48, occupiedBeds: 45, status: 'NEAR_FULL' as const },
  { id: 'd-3', building: 'International Honors House', warden: 'Dr. Marcus Sterling', room: 'IH-08', totalBeds: 24, occupiedBeds: 18, status: 'NORMAL' as const },
];

export default function EducationHostelScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const [dorms, setDorms] = useState(INITIAL_DORMS);
  const [nightRollDone, setNightRollDone] = useState(false);

  const totalBeds = dorms.reduce((a, d) => a + d.totalBeds, 0);
  const totalOccupied = dorms.reduce((a, d) => a + d.occupiedBeds, 0);

  return (
    <ScreenShell title="Hostel & Boarding" subtitle="Dormitory Wings, Beds & Dining Schedule" showBack>
      <SimulatedBanner text="Residential Campus Bed Allocation & Evening Warden Roll Call" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Total Beds" value={`${totalOccupied}/${totalBeds}`} trend={`${Math.round((totalOccupied / totalBeds) * 100)}% occupied`} trendTone="success" icon="BedDouble" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Evening Curfew Roll" value={nightRollDone ? 'Completed' : 'Pending'} trend="9:30 PM check" trendTone={nightRollDone ? 'success' : 'warning'} icon="CheckCircle2" />
        </View>
      </View>

      <SecondaryButton
        label={nightRollDone ? 'Curfew Roll Logged (9:30 PM)' : 'Verify All Wardens Evening Roll Call'}
        leftIcon="Check"
        onPress={() => {
          setNightRollDone(true);
          showToast('Curfew Roll Verified', `${totalOccupied} boarders confirmed inside dormitories.`, 'success');
        }}
      />

      {dorms.map((dorm) => {
        const pct = Math.round((dorm.occupiedBeds / dorm.totalBeds) * 100);
        return (
          <DataCard key={dorm.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{dorm.building}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Warden: {dorm.warden} • Office {dorm.room}
                </Text>
              </View>
              <StatusBadge label={`${dorm.totalBeds - dorm.occupiedBeds} FREE`} tone={dorm.status === 'NEAR_FULL' ? 'warning' : 'success'} />
            </View>
            <ProgressIndicator progress={pct} label={`Occupancy (${dorm.occupiedBeds}/${dorm.totalBeds} beds)`} />
            <SecondaryButton
              label="Allocate 1 Bed (Simulated)"
              compact
              onPress={() => {
                if (dorm.occupiedBeds >= dorm.totalBeds) {
                  showToast('Wing Full', `${dorm.building} has no free beds.`, 'warning');
                  return;
                }
                setDorms((prev) =>
                  prev.map((x) => (x.id === dorm.id ? { ...x, occupiedBeds: x.occupiedBeds + 1 } : x)),
                );
                showToast('Bed Assigned', `Allocated next bed in ${dorm.building}.`, 'success');
              }}
            />
          </DataCard>
        );
      })}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
