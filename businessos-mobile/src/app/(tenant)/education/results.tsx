import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useExaminationMobileStore } from '@/stores/examination.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function EducationResultsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const results = useExaminationMobileStore((s) => s.results);
  const published = results.filter((r) => r.approvalStatus === 'PUBLISHED' || r.approvalStatus === 'LOCKED');

  return (
    <ScreenShell
      title="Results & Report Cards"
      subtitle={`${results.length} Evaluated • ${published.length} Published`}
      showBack
      rightSlot={
        <PrimaryButton
          label="Exam Hub"
          compact
          onPress={() => router.push('/(tenant)/education/examinations' as never)}
        />
      }
    >
      <SimulatedBanner text="Synchronized Class Result Sheets & Immutable Policy Snapshots" />

      <Text style={[Typography.h3, { color: colors.text }]}>Class & Student Result Sheets</Text>
      {results.map((r) => (
        <DataCard key={r.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{r.studentName}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {r.examName} • {r.rollNo} • {r.totalObtained}/{r.totalMax}
              </Text>
            </View>
            <StatusBadge
              label={`${r.overallPercentage.toFixed(1)}% (${r.overallGrade})`}
              tone={r.overallResult === 'PASS' ? 'success' : 'danger'}
            />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {r.subjectResults.map((sr) => (
              <Text key={sr.subjectId} style={[Typography.micro, { color: colors.textSecondary }]}>
                {sr.subjectCode}: {sr.obtainedMarks}/{sr.maxMarks} ({sr.grade})
              </Text>
            ))}
          </View>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            Status: {r.approvalStatus} • Scale: {r.appliedGradingSnapshot.name}
          </Text>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
