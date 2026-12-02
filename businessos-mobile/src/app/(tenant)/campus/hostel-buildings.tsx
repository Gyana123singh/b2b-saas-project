import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatINR } from '@/utils/format';

export default function HostelBuildingsScreen() {
  const { colors } = useAppTheme();
  const hostelBuildings = useCampusStore((s) => s.hostelBuildings);
  const hostelRooms = useCampusStore((s) => s.hostelRooms);

  const [selectedBuildingId, setSelectedBuildingId] = useState(hostelBuildings[0]?.id ?? 'hb-1');
  const [roomFilter, setRoomFilter] = useState<'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'FULL'>('ALL');

  const building = useMemo(
    () => hostelBuildings.find((b) => b.id === selectedBuildingId) ?? hostelBuildings[0],
    [hostelBuildings, selectedBuildingId],
  );

  const rooms = useMemo(() => {
    return hostelRooms.filter((r) => {
      if (r.buildingId !== selectedBuildingId) return false;
      if (roomFilter !== 'ALL' && r.status !== roomFilter) return false;
      return true;
    });
  }, [hostelRooms, selectedBuildingId, roomFilter]);

  return (
    <ScreenShell title="Hostel Buildings & Rooms" subtitle="Blocks, Floors, Facilities & Bed Inventory" showBack>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {hostelBuildings.map((b) => {
          const active = b.id === selectedBuildingId;
          return (
            <TouchableOpacity
              key={b.id}
              onPress={() => setSelectedBuildingId(b.id)}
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

      {building && (
        <DataCard style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h2, { color: colors.text }]}>{building.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {building.address} • Warden: {building.wardenName}
              </Text>
            </View>
            <StatusBadge label={building.type} tone={building.type === 'GIRLS' ? 'warning' : 'info'} />
          </View>
          <ProgressIndicator
            progress={Math.round((building.occupancy / building.capacity) * 100)}
            label={`${building.occupancy}/${building.capacity} beds occupied`}
          />
          <View style={styles.facilitiesRow}>
            {building.facilities.map((f) => (
              <StatusBadge key={f} label={f} tone="neutral" />
            ))}
          </View>
        </DataCard>
      )}

      <View style={styles.filterRow}>
        {(['ALL', 'AVAILABLE', 'OCCUPIED', 'FULL'] as const).map((status) => {
          const active = roomFilter === status;
          return (
            <TouchableOpacity
              key={status}
              onPress={() => setRoomFilter(status)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '700' }]}>
                {status}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[Typography.h3, { color: colors.text }]}>Rooms ({rooms.length})</Text>

      {rooms.map((room) => (
        <DataCard key={room.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>
                Room {room.roomNumber} ({room.roomType})
              </Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {room.hasAC ? 'AC' : 'Non-AC'} • {room.hasAttachedBath ? 'Attached Bath' : 'Common Bath'} • {formatINR(room.monthlyRentINR)}/mo
              </Text>
            </View>
            <StatusBadge
              label={`${room.occupants}/${room.capacity} BEDS`}
              tone={room.status === 'FULL' ? 'danger' : room.status === 'AVAILABLE' ? 'success' : 'warning'}
            />
          </View>
          {room.occupantNames.length > 0 && (
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Residents: {room.occupantNames.join(', ')}
            </Text>
          )}
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radii.full, borderWidth: 1 },
  facilitiesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: Radii.md, borderWidth: 1 },
});
