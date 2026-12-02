import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { ComplaintStatus, GatePassStatus, LeaveStatus, MovementStatus } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function WardenHostelDashboardScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const students = useCampusStore((s) => s.students);
  const hostelBuildings = useCampusStore((s) => s.hostelBuildings);
  const leaveRequests = useCampusStore((s) => s.leaveRequests);
  const gatePasses = useCampusStore((s) => s.gatePasses);
  const movements = useCampusStore((s) => s.movements);
  const visitors = useCampusStore((s) => s.visitors);
  const complaints = useCampusStore((s) => s.complaints);
  const alerts = useCampusStore((s) => s.alerts);
  const resolveAlert = useCampusStore((s) => s.resolveAlert);
  const wardenApproveLeave = useCampusStore((s) => s.wardenApproveLeave);

  const [buildingFilter, setBuildingFilter] = useState<string>('ALL');
  const [shift, setShift] = useState<string>('NIGHT');

  const visibleBuildings = useMemo(
    () => (buildingFilter === 'ALL' ? hostelBuildings : hostelBuildings.filter((b) => b.id === buildingFilter)),
    [hostelBuildings, buildingFilter],
  );
  const visibleBuildingNames = useMemo(() => new Set(visibleBuildings.map((b) => b.name)), [visibleBuildings]);

  const hostellers = useMemo(
    () =>
      students.filter(
        (s) => s.isHosteller && (buildingFilter === 'ALL' || s.hostelBuildingId === buildingFilter),
      ),
    [students, buildingFilter],
  );

  const insideCount = hostellers.filter(
    (s) => s.movementStatus === MovementStatus.INSIDE_CAMPUS || s.movementStatus === MovementStatus.RETURNED,
  ).length;
  const outsideCount = hostellers.filter(
    (s) => s.movementStatus === MovementStatus.OUTSIDE_CAMPUS || s.movementStatus === MovementStatus.ON_LEAVE,
  ).length;
  const pendingWarden = leaveRequests.filter(
    (l) => l.status === LeaveStatus.PARENT_APPROVED && visibleBuildingNames.has(l.buildingName),
  );
  const activePasses = gatePasses.filter(
    (g) => g.status === GatePassStatus.ACTIVE && visibleBuildingNames.has(g.buildingName),
  ).length;
  const openComplaints = complaints.filter(
    (c) => c.status !== ComplaintStatus.RESOLVED && c.status !== ComplaintStatus.CLOSED && visibleBuildingNames.has(c.buildingName),
  ).length;
  const activeAlerts = alerts.filter((a) => a.status !== 'RESOLVED');
  const visitorsInside = visitors.filter((v) => v.status === 'INSIDE').length;

  const totalCap = visibleBuildings.reduce((acc, b) => acc + b.capacity, 0);
  const totalOcc = visibleBuildings.reduce((acc, b) => acc + b.occupancy, 0);
  const availBeds = Math.max(0, totalCap - totalOcc);
  const occPct = totalCap > 0 ? Math.round((totalOcc / totalCap) * 100) : 0;

  const quickModules = [
    { label: 'Roll Call', sub: 'Morning / Night', route: '/(tenant)/campus/hostel-attendance' },
    { label: 'Outing Approvals', sub: `${pendingWarden.length} Pending`, route: '/(tenant)/campus/leave-requests' },
    { label: 'QR Gate Passes', sub: `${activePasses} Active`, route: '/(tenant)/campus/gate-passes' },
    { label: 'Buildings & Beds', sub: `${availBeds} Free Beds`, route: '/(tenant)/campus/hostel-buildings' },
    { label: 'Room Allocation', sub: 'Assign & Shift', route: '/(tenant)/campus/room-allocation' },
    { label: 'Mess & Dining', sub: 'Hygiene & Menu', route: '/(tenant)/campus/mess-management' },
    { label: 'Complaints & Maint.', sub: `${openComplaints} Open`, route: '/(tenant)/campus/hostel-complaints' },
    { label: 'Safety & SOS', sub: `${activeAlerts.length} Alerts`, route: '/(tenant)/campus/emergency' },
  ];

  return (
    <ScreenShell
      title="Hostel Operations Command"
      subtitle={`Chief Warden & Safety Desk • Gate Sync Online (${shift} Shift)`}
      showBack
    >
      <SimulatedBanner text="Unified Warden Operations • QR issuance keeps student INSIDE until verified gate exit scan" />

      <SegmentedControl
        options={[
          { key: 'MORNING', label: 'Morning' },
          { key: 'EVENING', label: 'Evening' },
          { key: 'NIGHT', label: 'Night Duty' },
        ]}
        value={shift}
        onChange={setShift}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {[{ id: 'ALL', name: 'All Hostels' }, ...hostelBuildings].map((b) => {
          const active = buildingFilter === b.id;
          return (
            <TouchableOpacity
              key={b.id}
              onPress={() => setBuildingFilter(b.id)}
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

      {activeAlerts.length > 0 && (
        <DataCard>
          <View style={styles.cardHeader}>
            <Text style={[Typography.h3, { color: colors.text }]}>Critical Safety Alerts ({activeAlerts.length})</Text>
            <StatusBadge label="ACTION NEEDED" tone="danger" />
          </View>
          <View style={{ gap: 10 }}>
            {activeAlerts.map((a) => (
              <View
                key={a.id}
                style={[styles.alertBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.danger }]}
              >
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{a.title}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted, marginTop: 2 }]}>{a.description}</Text>
                <View style={{ marginTop: 8, alignItems: 'flex-start' }}>
                  <PrimaryButton
                    label="Mark Resolved"
                    compact
                    onPress={() => {
                      resolveAlert(a.id);
                      showToast('Alert Resolved', `${a.title} marked resolved.`, 'success');
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        </DataCard>
      )}

      <View style={styles.kpiGrid}>
        <StatCard label="Hostel Residents" value={String(hostellers.length)} trend="Active roll" trendTone="info" icon="users" style={styles.kpiTile} />
        <StatCard label="Inside Campus" value={String(insideCount)} trend="Biometric / Gate" trendTone="success" icon="shield-check" style={styles.kpiTile} />
        <StatCard label="Outside Campus" value={String(outsideCount)} trend="Verified exit" trendTone="warning" icon="door-open" style={styles.kpiTile} />
        <StatCard label="Warden Approvals" value={String(pendingWarden.length)} trend="Parent approved" trendTone={pendingWarden.length > 0 ? 'warning' : 'success'} icon="file-check" style={styles.kpiTile} />
        <StatCard label="Active QR Passes" value={String(activePasses)} trend="Single-use guard" trendTone="success" icon="qr-code" style={styles.kpiTile} />
        <StatCard label="Open Complaints" value={String(openComplaints)} trend="Maint. & safety" trendTone={openComplaints > 0 ? 'danger' : 'success'} icon="wrench" style={styles.kpiTile} />
        <StatCard label="Bed Occupancy" value={`${occPct}%`} trend={`${availBeds} beds free`} trendTone="info" icon="bed-double" style={styles.kpiTile} />
        <StatCard label="Visitors Inside" value={String(visitorsInside)} trend="Watchlist clear" trendTone="info" icon="user-check" style={styles.kpiTile} />
      </View>

      {pendingWarden.length > 0 && (
        <DataCard>
          <View style={styles.cardHeader}>
            <Text style={[Typography.h3, { color: colors.text }]}>Priority Outing Queue</Text>
            <StatusBadge label={`${pendingWarden.length} READY`} tone="warning" />
          </View>
          <View style={{ gap: 10 }}>
            {pendingWarden.slice(0, 3).map((lr) => (
              <View
                key={lr.id}
                style={[styles.queueRow, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{lr.studentName} • {lr.leaveType}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>
                    {lr.buildingName} Rm {lr.roomNumber} • {lr.destination}
                  </Text>
                </View>
                <PrimaryButton
                  label="Issue QR"
                  compact
                  onPress={() => {
                    wardenApproveLeave(lr.id, 'Approved via Warden Mobile Command.');
                    showToast('QR Issued', `Gate Pass active for ${lr.studentName}.`, 'success');
                  }}
                />
              </View>
            ))}
          </View>
        </DataCard>
      )}

      <DataCard>
        <View style={styles.cardHeader}>
          <Text style={[Typography.h3, { color: colors.text }]}>Hostel Operations Modules</Text>
          <StatusBadge label="8 TOOLS" tone="info" />
        </View>
        <View style={styles.moduleGrid}>
          {quickModules.map((m) => (
            <TouchableOpacity
              key={m.label}
              onPress={() => router.push(m.route as never)}
              style={[styles.moduleTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            >
              <Text style={[Typography.bodyMedium, { color: colors.text }]} numberOfLines={1}>{m.label}</Text>
              <Text style={[Typography.caption, { color: colors.primary, marginTop: 2 }]} numberOfLines={1}>{m.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </DataCard>

      <DataCard>
        <View style={styles.cardHeader}>
          <Text style={[Typography.h3, { color: colors.text }]}>Hostel Block Occupancy</Text>
          <StatusBadge label={`${totalOcc}/${totalCap}`} tone="success" />
        </View>
        <View style={{ gap: 10 }}>
          {visibleBuildings.map((b) => {
            const pct = Math.round((b.occupancy / b.capacity) * 100);
            return (
              <TouchableOpacity
                key={b.id}
                onPress={() => router.push('/(tenant)/campus/hostel-buildings')}
                style={[styles.buildingRow, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{b.name} ({b.code})</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
                    {b.occupancy}/{b.capacity} ({pct}%)
                  </Text>
                </View>
                <Text style={[Typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                  Warden: {b.wardenName} • {b.capacity - b.occupancy} beds free
                </Text>
                <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                  <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${pct}%` }]} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </DataCard>

      <DataCard>
        <View style={styles.cardHeader}>
          <Text style={[Typography.h3, { color: colors.text }]}>Recent Gate Movements</Text>
          <StatusBadge label={`${movements.length} LOGS`} tone="neutral" />
        </View>
        <View style={{ gap: 8 }}>
          {movements.slice(0, 5).map((mv) => (
            <View
              key={mv.id}
              style={[styles.queueRow, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{mv.studentName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {mv.rollNo} • {mv.timestamp} • Verified: {mv.verifiedBy}
                </Text>
              </View>
              <StatusBadge
                label={mv.movementType}
                tone={mv.movementType === 'EXIT' ? 'warning' : 'success'}
              />
            </View>
          ))}
        </View>
      </DataCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  alertBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiTile: {
    width: '48%',
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 10,
  },
  moduleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  moduleTile: {
    width: '48%',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  buildingRow: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTrack: {
    height: 6,
    borderRadius: Radii.full,
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
});
