import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useSeatingMobileStore } from '@/stores/seating.store';
import { useUiStore } from '@/stores/ui.store';
import {
  computeRoomCapacity,
  type PhysicalSeatingStrategy,
  type PrintOrderMode,
  sortMobileAllocationsForPrint,
} from '@/utils/seating-engine';
import { Radii, Spacing, Typography } from '@/theme/tokens';

type PlannerTab = 'ROOMS' | 'GENERATE' | 'MANUAL' | 'SLIPS';

const RoomSchema = z.object({
  name: z.string().trim().min(2, 'Room name required'),
  roomNumber: z.string().trim().min(2, 'Room number required'),
  tableCount: z.string().optional(),
  seatsPerTable: z.string().optional(),
  customSequence: z.string().optional(),
});

export default function MobileSeatingPlannerScreen() {
  const { colors } = useAppTheme();
  const store = useSeatingMobileStore();
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState<PlannerTab>('ROOMS');
  const [strategy, setStrategy] = useState<PhysicalSeatingStrategy>('ROLL_SEQUENTIAL');
  const [printMode, setPrintMode] = useState<PrintOrderMode>('ROOM_PHYSICAL_ORDER');
  const [swapPick, setSwapPick] = useState<string | null>(null);
  const [openAddRoom, setOpenAddRoom] = useState(false);
  const [customTableCount, setCustomTableCount] = useState(1);
  const [customTableSeats, setCustomTableSeats] = useState(4);

  const { control, handleSubmit, reset } = useForm<z.infer<typeof RoomSchema>>({
    resolver: zodResolver(RoomSchema),
    defaultValues: { name: '', roomNumber: '', tableCount: '6', seatsPerTable: '2', customSequence: '' },
  });

  const activeRoom = useMemo(
    () => store.rooms.find((r) => r.id === store.activeRoomId) || store.rooms[0],
    [store.rooms, store.activeRoomId]
  );
  const activePlan = useMemo(
    () => store.plans.find((p) => p.id === store.activePlanId) || store.plans[0],
    [store.plans, store.activePlanId]
  );
  const planAllocations = useMemo(
    () => store.allocations.filter((a) => a.seatingPlanId === activePlan?.id),
    [store.allocations, activePlan]
  );

  const onSaveRoom = handleSubmit((vals) => {
    const seq = (vals.customSequence || '')
      .split(/[,\s]+/)
      .map((n) => Number(n.trim()))
      .filter((n) => !Number.isNaN(n) && n >= 1);
    const tblCnt = Math.max(1, Math.min(100, Number(vals.tableCount || 6) || 6));
    const seatPerTbl = Math.max(1, Math.min(50, Number(vals.seatsPerTable || 2) || 2));
    const specs = seq.length > 0 ? seq : Array.from({ length: tblCnt }, () => seatPerTbl);
    store.addRoom(vals.name, vals.roomNumber, specs);
    const totalS = specs.reduce((a, b) => a + b, 0);
    showToast('Exam Room Created', `${vals.roomNumber} created with ${specs.length} tables (${totalS} seats).`, 'success');
    reset();
    setOpenAddRoom(false);
  });

  return (
    <ScreenShell
      title="Seating Planner"
      subtitle={`${store.rooms.length} Rooms • ${planAllocations.length} Seated`}
      showBack
    >
      <SimulatedBanner text="Physical Room → Table → Seat Allocation & Desk Slips (v1 Snapshot Locked)" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
        {(['ROOMS', 'GENERATE', 'MANUAL', 'SLIPS'] as PlannerTab[]).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.pill,
              { backgroundColor: tab === t ? colors.primary : colors.surface, borderColor: tab === t ? colors.primary : colors.border },
            ]}
          >
            <Text style={[Typography.micro, { color: tab === t ? '#fff' : colors.text }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {tab === 'ROOMS' && (
        <View style={{ gap: Spacing.md }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
            {store.rooms.map((rm) => (
              <TouchableOpacity
                key={rm.id}
                onPress={() => store.setActiveRoomId(rm.id)}
                style={[
                  styles.pill,
                  { backgroundColor: rm.id === activeRoom?.id ? colors.primary : colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[Typography.micro, { color: rm.id === activeRoom?.id ? '#fff' : colors.text }]}>
                  {rm.roomNumber} ({computeRoomCapacity(rm).activeSeats}S)
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {activeRoom && (
            <DataCard style={{ gap: Spacing.sm }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text }]}>{activeRoom.name}</Text>
                <StatusBadge label={`${computeRoomCapacity(activeRoom).activeSeats} Seats`} tone="success" />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {activeRoom.tables.length} Tables • {activeRoom.length}×{activeRoom.width} {activeRoom.measurementUnit.toLowerCase()}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[Typography.micro, { color: colors.textMuted }]}>Tables:</Text>
                  <TouchableOpacity onPress={() => setCustomTableCount((n) => Math.max(1, n - 1))} style={[styles.seatChip, { borderColor: colors.border }]}>
                    <Text style={[Typography.micro, { color: colors.text }]}>-</Text>
                  </TouchableOpacity>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{customTableCount}</Text>
                  <TouchableOpacity onPress={() => setCustomTableCount((n) => Math.min(50, n + 1))} style={[styles.seatChip, { borderColor: colors.border }]}>
                    <Text style={[Typography.micro, { color: colors.text }]}>+</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[Typography.micro, { color: colors.textMuted }]}>Seats/Tbl:</Text>
                  <TouchableOpacity onPress={() => setCustomTableSeats((n) => Math.max(1, n - 1))} style={[styles.seatChip, { borderColor: colors.border }]}>
                    <Text style={[Typography.micro, { color: colors.text }]}>-</Text>
                  </TouchableOpacity>
                  <Text style={[Typography.bodyMedium, { color: colors.primary }]}>{customTableSeats}</Text>
                  <TouchableOpacity onPress={() => setCustomTableSeats((n) => Math.min(50, n + 1))} style={[styles.seatChip, { borderColor: colors.border }]}>
                    <Text style={[Typography.micro, { color: colors.text }]}>+</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    store.addTable(activeRoom.id, customTableSeats, customTableCount);
                    showToast('Tables Added', `Added ${customTableCount} table(s) × ${customTableSeats} seats to ${activeRoom.roomNumber}.`, 'success');
                  }}
                  style={[styles.pill, { backgroundColor: colors.primary, borderColor: colors.primary }]}
                >
                  <Text style={[Typography.micro, { color: '#fff' }]}>+ Add Table(s)</Text>
                </TouchableOpacity>
              </View>
              {activeRoom.tables.map((t) => (
                <View key={t.id} style={[styles.tableRow, { borderColor: colors.border, flexWrap: 'wrap', gap: 6 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                      {t.displayNumber} ({t.seatCount}S)
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        const r = store.changeTableCapacity(activeRoom.id, t.id, Math.max(1, t.seatCount - 1));
                        if (!r.ok) showToast('Blocked', r.error || '', 'error');
                      }}
                      style={[styles.seatChip, { borderColor: colors.border }]}
                    >
                      <Text style={[Typography.micro, { color: colors.text }]}>-</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        const r = store.changeTableCapacity(activeRoom.id, t.id, Math.min(50, t.seatCount + 1));
                        if (!r.ok) showToast('Blocked', r.error || '', 'error');
                      }}
                      style={[styles.seatChip, { borderColor: colors.border }]}
                    >
                      <Text style={[Typography.micro, { color: colors.text }]}>+</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {t.seats.map((seat) => (
                      <TouchableOpacity
                        key={seat.id}
                        onPress={() => store.toggleSeatDisabled(activeRoom.id, t.id, seat.id)}
                        style={[
                          styles.seatChip,
                          {
                            backgroundColor: seat.status === 'DISABLED' ? '#fee2e2' : '#dcfce7',
                            borderColor: seat.status === 'DISABLED' ? '#fca5a5' : '#86efac',
                          },
                        ]}
                      >
                        <Text style={[Typography.micro, { color: seat.status === 'DISABLED' ? '#991b1b' : '#166534' }]}>
                          {seat.seatLabel}{seat.status === 'DISABLED' ? '✕' : ''}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}
            </DataCard>
          )}
        </View>
      )}

      {tab === 'GENERATE' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>{activePlan?.title}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {(['ROLL_SEQUENTIAL', 'CLASS_WISE', 'MIXED_CLASS'] as PhysicalSeatingStrategy[]).map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStrategy(st)}
                  style={[styles.pill, { backgroundColor: strategy === st ? colors.primary : colors.surface, borderColor: colors.border }]}
                >
                  <Text style={[Typography.micro, { color: strategy === st ? '#fff' : colors.text }]}>{st.replace('_', ' ')}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <PrimaryButton
              label="Run Multi-Room Physical Allocation"
              onPress={() => {
                const res = store.generatePlan(strategy, ['phys-rm-103', 'phys-rm-101']);
                showToast('Generated', `${res.allocated} students seated across physical tables.`, 'success');
              }}
            />
            <PrimaryButton
              label="Approve & Publish Locked Plan"
              onPress={() => {
                const res = store.publishActivePlan();
                showToast(res.ok ? 'Published' : 'Blocked', res.ok ? 'Plan published to Student & Parent Portals.' : res.error || '', res.ok ? 'success' : 'error');
              }}
            />
          </DataCard>
        </View>
      )}

      {tab === 'MANUAL' && (
        <View style={{ gap: Spacing.sm }}>
          <SimulatedBanner text="Tap any two assigned students below to swap their Room/Table/Seat allocations." />
          {planAllocations.map((a) => {
            const picked = swapPick === a.id;
            return (
              <TouchableOpacity
                key={a.id}
                onPress={() => {
                  if (!swapPick) {
                    setSwapPick(a.id);
                    showToast('Selected', `Tap a second student to swap with ${a.rollNo}.`, 'info');
                  } else if (swapPick === a.id) {
                    setSwapPick(null);
                  } else {
                    store.swapSeats(swapPick, a.id);
                    setSwapPick(null);
                    showToast('Swapped', 'Swapped student table & seat positions manually.', 'success');
                  }
                }}
              >
                <DataCard style={picked ? { borderLeftWidth: 4, borderLeftColor: colors.warning } : undefined}>
                  <View style={styles.rowBetween}>
                    <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                      {a.rollNo} — {a.studentName}
                    </Text>
                    <StatusBadge
                      label={`${a.roomNumber} • ${a.tableDisplayNumber} • ${a.seatLabel}`}
                      tone={a.allocationStatus === 'CONFIRMED_MANUAL' ? 'warning' : 'success'}
                    />
                  </View>
                </DataCard>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {tab === 'SLIPS' && (
        <View style={{ gap: Spacing.md }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['ROOM_PHYSICAL_ORDER', 'ROLL_NUMBER_WISE'] as PrintOrderMode[]).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setPrintMode(m)}
                style={[styles.pill, { backgroundColor: printMode === m ? colors.primary : colors.surface, borderColor: colors.border }]}
              >
                <Text style={[Typography.micro, { color: printMode === m ? '#fff' : colors.text }]}>
                  {m === 'ROOM_PHYSICAL_ORDER' ? 'Physical Order' : 'Roll Number Order'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {sortMobileAllocationsForPrint(planAllocations, printMode).map((a) => (
            <DataCard key={a.id} style={{ gap: 4, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h2, { color: colors.primary }]}>{a.rollNo}</Text>
                <StatusBadge label={`${a.roomNumber} • ${a.tableDisplayNumber}-${a.seatLabel}`} tone="info" />
              </View>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{a.studentName}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {a.className} ({a.sectionId}) • {a.examName} • {a.examDate} ({a.session})
              </Text>
            </DataCard>
          ))}
        </View>
      )}

      <FloatingActionButton label="Add Room" icon="Plus" onPress={() => setOpenAddRoom(true)} />
      <BottomSheet visible={openAddRoom} onClose={() => setOpenAddRoom(false)} title="Create Physical Exam Room + Tables">
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Room Name" placeholder="Room 105 (Block C)" />
          <FormField control={control} name="roomNumber" label="Room Number" placeholder="Room 105" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <FormField control={control} name="tableCount" label="Tables Count" keyboardType="numeric" placeholder="6" />
            </View>
            <View style={{ flex: 1 }}>
              <FormField control={control} name="seatsPerTable" label="Seats / Table" keyboardType="numeric" placeholder="2" />
            </View>
          </View>
          <FormField control={control} name="customSequence" label="Or Custom Per-Table Seats (comma mix)" placeholder="e.g. 1, 3, 2, 5, 4" />
          <PrimaryButton label="Save Room with Tables & Seats" onPress={onSaveRoom} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  tabRow: { flexDirection: 'row', gap: Spacing.xs, paddingVertical: 4 },
  pill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.full, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tableRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, paddingTop: 8 },
  seatChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
});
