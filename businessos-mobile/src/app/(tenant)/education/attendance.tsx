import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IStudentRecord } from '@/mocks/education';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

const STATUS_OPTS: { key: IStudentRecord['todayStatus']; label: string; colorKey: 'success' | 'danger' | 'warning' | 'info' }[] = [
  { key: 'P', label: 'P', colorKey: 'success' },
  { key: 'A', label: 'A', colorKey: 'danger' },
  { key: 'L', label: 'L', colorKey: 'warning' },
  { key: 'E', label: 'E', colorKey: 'info' },
];

export default function EducationAttendanceScreen() {
  const { colors } = useAppTheme();
  const students = useEducationStore((s) => s.students);
  const markStudentAttendance = useEducationStore((s) => s.markStudentAttendance);
  const markAllStudentsPresent = useEducationStore((s) => s.markAllStudentsPresent);
  const showToast = useUiStore((s) => s.showToast);

  const summary = useMemo(() => {
    const p = students.filter((s) => s.todayStatus === 'P').length;
    const a = students.filter((s) => s.todayStatus === 'A').length;
    const l = students.filter((s) => s.todayStatus === 'L').length;
    return { p, a, l };
  }, [students]);

  return (
    <ScreenShell
      title="Fast Roll Call & Attendance"
      subtitle="One-Handed P (Present) / A (Absent) / L (Late) / E (Excused)"
      showBack
      rightSlot={
        <PrimaryButton
          label="All Present"
          leftIcon="Check"
          compact
          onPress={() => {
            markAllStudentsPresent();
            showToast('Roll Call Marked', 'All students set to Present (P).', 'success');
          }}
        />
      }
    >
      <SimulatedBanner text="Tap Any P / A / L / E Chip — Persists Immediately to SIS Register" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Present Today" value={`${summary.p}/${students.length}`} trend="Live cohort" trendTone="success" icon="CalendarCheck" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Absent / Late" value={`${summary.a} A • ${summary.l} L`} trend="Guardian notify ready" trendTone="warning" icon="AlertTriangle" />
        </View>
      </View>

      {students.map((stu) => (
        <DataCard key={stu.id} style={{ gap: Spacing.sm }}>
          <View style={styles.studentRow}>
            <Avatar initials={stu.name.slice(0, 2).toUpperCase()} size={38} />
            <View style={{ flex: 1 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{stu.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {stu.rollNo} • {stu.batch}
              </Text>
            </View>
          </View>

          <View style={styles.chipRow}>
            {STATUS_OPTS.map((opt) => {
              const active = stu.todayStatus === opt.key;
              const toneColor = colors[opt.colorKey];
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => markStudentAttendance(stu.id, opt.key)}
                  style={[
                    styles.attBtn,
                    {
                      backgroundColor: active ? toneColor : colors.surfaceSubtle,
                      borderColor: active ? toneColor : colors.border,
                    },
                  ]}
                >
                  <Text style={[Typography.bodyMedium, { color: active ? '#FFFFFF' : colors.text }]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chipRow: { flexDirection: 'row', gap: 8 },
  attBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
