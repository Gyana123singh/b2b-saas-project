import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { FullScreenModal } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { RoomAllocationSchema } from '@/schemas/campus';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { z } from 'zod';

type AllocForm = z.infer<typeof RoomAllocationSchema>;

export default function RoomAllocationScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const students = useCampusStore((s) => s.students);
  const hostelBuildings = useCampusStore((s) => s.hostelBuildings);
  const hostelRooms = useCampusStore((s) => s.hostelRooms);
  const roomAllocations = useCampusStore((s) => s.roomAllocations);
  const allocateRoom = useCampusStore((s) => s.allocateRoom);

  const [modalOpen, setModalOpen] = useState(false);

  const dayScholars = useMemo(() => students.filter((s) => !s.isHosteller).slice(0, 15), [students]);
  const vacantRooms = useMemo(() => hostelRooms.filter((r) => r.occupants < r.capacity).slice(0, 15), [hostelRooms]);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
  } = useForm<AllocForm>({
    resolver: zodResolver(RoomAllocationSchema),
    defaultValues: {
      studentId: dayScholars[0]?.id ?? '',
      buildingId: hostelBuildings[0]?.id ?? 'hb-1',
      floorId: 'hf-hb-1-1',
      roomId: vacantRooms[0]?.id ?? '',
      bedNumber: '1',
    },
  });

  const selectedRoomId = watch('roomId');
  const selectedStudentId = watch('studentId');

  const onSubmit = (data: AllocForm) => {
    const stu = students.find((s) => s.id === data.studentId);
    const room = hostelRooms.find((r) => r.id === data.roomId);
    const bld = hostelBuildings.find((b) => b.id === (room?.buildingId ?? data.buildingId));
    if (!stu || !room || !bld) return;

    allocateRoom({
      studentId: stu.id,
      studentName: stu.name,
      rollNo: stu.rollNo,
      roomId: room.id,
      roomNumber: room.roomNumber,
      buildingName: bld.name,
      floorLabel: '1st Floor',
      bedNumber: Number(data.bedNumber),
      allocatedDate: new Date().toISOString().split('T')[0],
      stream: stu.stream,
      year: stu.year,
      parentPhone: stu.parentPhone,
    });
    setModalOpen(false);
    reset();
    showToast('Room Allocated', `${stu.name} assigned to ${bld.name} Room ${room.roomNumber}.`, 'success');
  };

  return (
    <ScreenShell title="Room Allocation" subtitle="Assign Residential Beds to Students" showBack>
      <PrimaryButton label="Allocate New Bed" leftIcon="BedDouble" onPress={() => setModalOpen(true)} />

      <Text style={[Typography.h3, { color: colors.text }]}>Recent Allocations ({roomAllocations.length})</Text>
      {roomAllocations.map((alloc) => (
        <DataCard key={alloc.id} style={{ gap: 4 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{alloc.studentName}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {alloc.rollNo} • {alloc.stream} ({alloc.year})
              </Text>
            </View>
            <StatusBadge label={`Room ${alloc.roomNumber} • Bed ${alloc.bedNumber}`} tone="info" />
          </View>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>
            {alloc.buildingName} • {alloc.floorLabel} • Allocated {alloc.allocatedDate}
          </Text>
        </DataCard>
      ))}

      <FullScreenModal visible={modalOpen} title="Assign Hostel Bed" onClose={() => setModalOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Select Student (Day Scholars)</Text>
          <View style={{ gap: 6 }}>
            {dayScholars.slice(0, 6).map((s) => {
              const active = selectedStudentId === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => setValue('studentId', s.id)}
                  style={[
                    styles.selectRow,
                    {
                      backgroundColor: active ? `${colors.primary}15` : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                    {s.name} ({s.rollNo})
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>{s.batch}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Select Vacant Room</Text>
          <View style={{ gap: 6 }}>
            {vacantRooms.slice(0, 6).map((r) => {
              const active = selectedRoomId === r.id;
              const bld = hostelBuildings.find((b) => b.id === r.buildingId);
              return (
                <TouchableOpacity
                  key={r.id}
                  onPress={() => {
                    setValue('roomId', r.id);
                    setValue('buildingId', r.buildingId);
                    setValue('floorId', r.floorId);
                  }}
                  style={[
                    styles.selectRow,
                    {
                      backgroundColor: active ? `${colors.primary}15` : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                    {bld?.name} — Room {r.roomNumber} ({r.roomType})
                  </Text>
                  <Text style={[Typography.caption, { color: colors.success }]}>
                    {r.capacity - r.occupants} bed(s) free
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <FormField control={control} name="bedNumber" label="Bed Number" placeholder="1" keyboardType="numeric" />

          <PrimaryButton label="Confirm Bed Allocation" leftIcon="Check" onPress={handleSubmit(onSubmit)} />
        </View>
      </FullScreenModal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  selectRow: { padding: Spacing.sm, borderRadius: Radii.md, borderWidth: 1, gap: 2 },
});
