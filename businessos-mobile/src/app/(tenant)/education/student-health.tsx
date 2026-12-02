import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const INITIAL_HEALTH_RECORDS = [
  { id: 'hr-1', student: 'Aria Montgomery (10-A-01)', bloodGroup: 'O+', allergies: 'Peanut & Tree Nuts', clearance: 'CLEARED', note: 'EpiPen kept with campus nurse office.' },
  { id: 'hr-2', student: 'David Kim (10-A-04)', bloodGroup: 'A+', allergies: 'Mild Pollen Sensitivity', clearance: 'MONITORING', note: 'Visited infirmary Nov 20 for headache rest.' },
  { id: 'hr-3', student: 'Grace Hopper (9-A-01)', bloodGroup: 'B+', allergies: 'None', clearance: 'CLEARED', note: 'Annual vaccination record verified 2026.' },
];

export default function EducationStudentHealthScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const [records, setRecords] = useState(INITIAL_HEALTH_RECORDS);

  return (
    <ScreenShell title="Student Health & Infirmary" subtitle="FERPA & HIPAA-Safeguarded Wellness Logs" showBack>
      <SimulatedBanner text="Restricted Medical Access — Sensitive Entries Audited Automatically" />

      {records.map((rec) => (
        <DataCard key={rec.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{rec.student}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                Blood Group {rec.bloodGroup} • Allergies: {rec.allergies}
              </Text>
            </View>
            <StatusBadge label={rec.clearance} tone={rec.clearance === 'CLEARED' ? 'success' : 'warning'} />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{rec.note}</Text>
          <SecondaryButton
            label="Log Infirmary Visit (Simulated)"
            compact
            onPress={() => {
              setRecords((prev) =>
                prev.map((x) =>
                  x.id === rec.id
                    ? { ...x, clearance: 'MONITORING', note: `Checked vitals today — cleared to rest (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}).` }
                    : x,
                ),
              );
              showToast('Infirmary Visit Logged', `Recorded confidential nurse entry for ${rec.student}.`, 'info');
            }}
          />
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
