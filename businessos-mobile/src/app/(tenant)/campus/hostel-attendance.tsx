import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { HostelAttendanceSession, MovementStatus } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

type AttStatus = 'PRESENT' | 'ABSENT' | 'ON_LEAVE' | 'MEDICAL';

export default function HostelAttendanceScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const hostelBuildings = useCampusStore((s) => s.hostelBuildings);
  const students = useCampusStore((s) => s.students);
  const hostelAttendance = useCampusStore((s) => s.hostelAttendance);
  const markHostelAttendance = useCampusStore((s) => s.markHostelAttendance);

  const [session, setSession] = useState<HostelAttendanceSession>(HostelAttendanceSession.NIGHT);
  const [buildingId, setBuildingId] = useState(hostelBuildings[0]?.id ?? 'hb-1');
  const [statuses, setStatuses] = useState<Record<string, AttStatus>>({});

  const building = useMemo(
    () => hostelBuildings.find((b) => b.id === buildingId) ?? hostelBuildings[0],
    [hostelBuildings, buildingId],
  );

  const residents = useMemo(
    () => students.filter((s) => s.isHosteller && s.hostelBuildingId === buildingId).slice(0, 25),
    [students, buildingId],
  );

  const getStatus = (studentId: string, movementStatus: MovementStatus): AttStatus => {
    if (statuses[studentId]) return statuses[studentId];
    if (movementStatus === MovementStatus.ON_LEAVE || movementStatus === MovementStatus.OUTSIDE_CAMPUS) {
      return 'ON_LEAVE';
    }
    return 'PRESENT';
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, AttStatus> = {};
    residents.forEach((r) => {
      next[r.id] = r.movementStatus === MovementStatus.ON_LEAVE ? 'ON_LEAVE' : 'PRESENT';
    });
    setStatuses(next);
    showToast('Marked Present', 'All in-campus residents marked Present.', 'success');
  };

  const handleSubmitRollCall = () => {
    const entries = residents.map((r) => ({
      studentId: r.id,
      studentName: r.name,
      roomNumber: r.roomNumber ?? '101',
      status: getStatus(r.id, r.movementStatus),
    }));
    const presentCount = entries.filter((e) => e.status === 'PRESENT').length;
    const absentCount = entries.filter((e) => e.status === 'ABSENT').length;
    const onLeaveCount = entries.filter((e) => e.status === 'ON_LEAVE').length;

    markHostelAttendance({
      date: new Date().toISOString().split('T')[0],
      session,
      buildingId,
      buildingName: building?.name ?? 'Hostel',
      floorId: `hf-${buildingId}-1`,
      totalStudents: entries.length,
      presentCount,
      absentCount,
      onLeaveCount,
      markedBy: 'Dr. Ramesh Chandra',
      markedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      entries,
    });
    showToast('Roll Call Saved', `${session} roll call submitted for ${building?.name}.`, 'success');
  };

  return (
    <ScreenShell title="Hostel Roll Call" subtitle="Morning, Evening & Night Curfew Attendance" showBack>
      <SimulatedBanner text="Students on approved leave are automatically flagged ON_LEAVE" />

      <SegmentedControl
        options={[
          { key: HostelAttendanceSession.MORNING, label: 'Morning' },
          { key: HostelAttendanceSession.EVENING, label: 'Evening' },
          { key: HostelAttendanceSession.NIGHT, label: 'Night Curfew' },
        ]}
        value={session}
        onChange={(v) => setSession(v as HostelAttendanceSession)}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {hostelBuildings.map((b) => {
          const active = b.id === buildingId;
          return (
            <TouchableOpacity
              key={b.id}
              onPress={() => setBuildingId(b.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.text, fontWeight: '700' }]}>
                {b.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.actionsRow}>
        <View style={{ flex: 1 }}>
          <SecondaryButton label="Mark All Present" leftIcon="CheckCircle2" compact onPress={handleMarkAllPresent} />
        </View>
        <View style={{ flex: 1 }}>
          <PrimaryButton label="Submit Roll Call" leftIcon="Save" compact onPress={handleSubmitRollCall} />
        </View>
      </View>

      {residents.map((stu) => {
        const current = getStatus(stu.id, stu.movementStatus);
        return (
          <DataCard key={stu.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{stu.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Room {stu.roomNumber} • {stu.rollNo}
                </Text>
              </View>
              <StatusBadge
                label={current}
                tone={current === 'PRESENT' ? 'success' : current === 'ABSENT' ? 'danger' : 'warning'}
              />
            </View>
            <View style={styles.pillRow}>
              {(['PRESENT', 'ABSENT', 'ON_LEAVE', 'MEDICAL'] as const).map((opt) => {
                const active = current === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setStatuses((p) => ({ ...p, [stu.id]: opt }))}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : colors.textSecondary }}>
                      {opt.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </DataCard>
        );
      })}

      <Text style={[Typography.h3, { color: colors.text }]}>Recent Roll Call Logs ({hostelAttendance.length})</Text>
      {hostelAttendance.slice(0, 4).map((log) => (
        <DataCard key={log.id} style={{ gap: 4 }}>
          <View style={styles.rowBetween}>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>
              {log.buildingName} — {log.session}
            </Text>
            <StatusBadge label={`${log.presentCount}/${log.totalStudents} P`} tone="success" />
          </View>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            {log.date} at {log.markedAt} • Absent: {log.absentCount} • Leave: {log.onLeaveCount}
          </Text>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radii.full, borderWidth: 1 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  pillRow: { flexDirection: 'row', gap: 6 },
  pill: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: Radii.sm, borderWidth: 1 },
});
