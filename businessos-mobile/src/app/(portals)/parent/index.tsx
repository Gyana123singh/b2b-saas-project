import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useEducationStore } from '@/stores/education.store';
import { useExaminationMobileStore } from '@/stores/examination.store';
import { useSeatingMobileStore } from '@/stores/seating.store';
import { useUiStore } from '@/stores/ui.store';
import { LeaveStatus } from '@/types/campus';
import { Spacing, Typography } from '@/theme/tokens';
import { formatINR } from '@/utils/format';

export default function ParentPortalScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const circulars = useEducationStore((s) => s.circulars);
  const showToast = useUiStore((s) => s.showToast);

  // Connected to Residential Campus Store
  const campusStudents = useCampusStore((s) => s.students);
  const feeTransactions = useCampusStore((s) => s.feeTransactions);
  const leaveRequests = useCampusStore((s) => s.leaveRequests);
  const parentApproveLeave = useCampusStore((s) => s.parentApproveLeave);
  const parentRejectLeave = useCampusStore((s) => s.parentRejectLeave);
  const recordFeePayment = useCampusStore((s) => s.recordFeePayment);
  const examList = useExaminationMobileStore((s) => s.examinations);
  const examSeats = useExaminationMobileStore((s) => s.seatingAllocations);
  const examResults = useExaminationMobileStore((s) => s.results);
  const physPlans = useSeatingMobileStore((s) => s.plans);
  const physAllocs = useSeatingMobileStore((s) => s.allocations);

  const children = useMemo(() => campusStudents.slice(0, 3), [campusStudents]);
  const [selectedChildId, setSelectedChildId] = useState(children[0]?.id ?? '');

  const child = useMemo(
    () => children.find((c) => c.id === selectedChildId) ?? children[0],
    [children, selectedChildId],
  );

  const childLeaves = useMemo(
    () => leaveRequests.filter((l) => l.studentId === child?.id),
    [leaveRequests, child],
  );

  const pendingParentApproval = useMemo(
    () => childLeaves.filter((l) => l.status === LeaveStatus.SUBMITTED),
    [childLeaves],
  );

  const balanceINR = child ? Math.max(0, child.totalFeesINR - child.feesPaidINR) : 0;

  return (
    <ScreenShell title="Parent Portal" subtitle="Hostel Safety, Leave Approvals & Fees (INR)" showBack>
      <SimulatedBanner text="Guardian Companion — Approve Child Outings & Track Live Campus Entry/Exit" />

      {/* Multi-child switcher */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {children.map((c) => {
          const active = c.id === child?.id;
          return (
            <TouchableOpacity
              key={c.id}
              onPress={() => setSelectedChildId(c.id)}
              style={[
                styles.childChip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.text, fontWeight: '700' }]}>
                {c.name} ({c.rollNo})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {child ? (
        <>
          <View style={styles.kpiRow}>
            <View style={{ flex: 1 }}>
              <StatCard label="Attendance" value={`${child.attendancePct}%`} trend={child.batch} trendTone="success" icon="CalendarCheck" />
            </View>
            <View style={{ flex: 1 }}>
              <StatCard
                label="Campus Status"
                value={child.movementStatus === 'INSIDE_CAMPUS' ? 'Inside' : 'Outside'}
                trend={`Room ${child.roomNumber ?? 'N/A'}`}
                trendTone={child.movementStatus === 'INSIDE_CAMPUS' ? 'success' : 'warning'}
                icon="ShieldCheck"
              />
            </View>
          </View>

          {/* Pending Outing Approvals */}
          {pendingParentApproval.length > 0 && (
            <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.warning, gap: Spacing.sm }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text }]}>
                  Outing Approval Required ({pendingParentApproval.length})
                </Text>
                <StatusBadge label="ACTION NEEDED" tone="warning" />
              </View>
              {pendingParentApproval.map((req) => (
                <View key={req.id} style={{ gap: 8 }}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                    {req.leaveType.replace('_', ' ')} • {req.fromDate} → {req.toDate}
                  </Text>
                  <Text style={[Typography.body, { color: colors.textSecondary }]}>
                    Destination: {req.destination}{'\n'}Reason: {req.reason}
                  </Text>
                  <View style={styles.kpiRow}>
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        label="Approve Outing"
                        leftIcon="Check"
                        compact
                        onPress={() => {
                          parentApproveLeave(req.id, 'Approved by Parent. Please return safely.');
                          showToast('Approved', `Forwarded ${child.name}'s outing request to Hostel Warden.`, 'success');
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        label="Decline"
                        variant="danger"
                        compact
                        onPress={() => {
                          parentRejectLeave(req.id, 'Declined by Parent.');
                          showToast('Declined', `Declined outing request for ${child.name}.`, 'warning');
                        }}
                      />
                    </View>
                  </View>
                </View>
              ))}
            </DataCard>
          )}

          {/* Recent Outing Status */}
          {childLeaves.length > 0 && (
            <DataCard style={{ gap: Spacing.xs }}>
              <Text style={[Typography.h3, { color: colors.text }]}>Recent Leave & Gate Pass Status</Text>
              {childLeaves.slice(0, 3).map((lr) => (
                <View key={lr.id} style={styles.rowBetween}>
                  <Text style={[Typography.caption, { color: colors.textSecondary, flex: 1 }]}>
                    {lr.fromDate} → {lr.destination}
                  </Text>
                  <StatusBadge
                    label={lr.status.replace('_', ' ')}
                    tone={lr.status === LeaveStatus.WARDEN_APPROVED ? 'success' : lr.status === LeaveStatus.PARENT_APPROVED ? 'info' : 'warning'}
                  />
                </View>
              ))}
            </DataCard>
          )}

          {/* Fee Card (INR) */}
          <DataCard style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[Typography.h3, { color: colors.text }]}>{child.year} Tuition & Hostel Fees</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Paid {formatINR(child.feesPaidINR)} / {formatINR(child.totalFeesINR)}
                </Text>
              </View>
              <StatusBadge label={child.feeStatus} tone={child.feeStatus === 'PAID' ? 'success' : 'warning'} />
            </View>
            {balanceINR > 0 ? (
              <PrimaryButton
                label={`Pay Balance Due (${formatINR(balanceINR)}) — UPI / Card`}
                leftIcon="CreditCard"
                compact
                onPress={() => {
                  recordFeePayment(child.id, 'Tuition & Hostel Fee', balanceINR, 'UPI', `RCP-UPI-${Date.now().toString().slice(-6)}`);
                  showToast('Fee Paid (INR)', `Issued digital INR receipt for ${child.name}.`, 'success');
                }}
              />
            ) : null}
            {feeTransactions
              .filter((t) => t.studentId === child.id && t.paidAmountINR > 0)
              .slice(0, 3)
              .map((txn) => (
                <View key={txn.id} style={styles.rowBetween}>
                  <Text style={[Typography.caption, { color: colors.textSecondary, flex: 1 }]}>
                    {txn.receiptNo ?? txn.id} • {txn.feeType} ({txn.mode ?? 'UPI'})
                  </Text>
                  <Text style={[Typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                    {formatINR(txn.paidAmountINR)}
                  </Text>
                </View>
              ))}
          </DataCard>

          <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.xs }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Child Exam Schedule & Report Cards</Text>
            {physAllocs
              .filter((a) => a.studentId === child.id && physPlans.find((p) => p.id === a.seatingPlanId)?.status === 'PUBLISHED')
              .slice(0, 1)
              .map((seat) => (
                <Text key={seat.id} style={[Typography.caption, { color: colors.primary }]}>
                  Seating Slip: {seat.roomNumber} • Table {seat.tableDisplayNumber} • Seat {seat.seatLabel}
                </Text>
              ))}
            {physAllocs.filter((a) => a.studentId === child.id).length === 0 &&
              examSeats
                .filter((a) => a.studentId === child.id)
                .slice(0, 1)
                .map((seat) => (
                  <Text key={seat.id} style={[Typography.caption, { color: colors.primary }]}>
                    Seating Slip: Room {seat.roomNumber} • Seat {seat.seatLabel}
                  </Text>
                ))}
            {(examList.find((e) => e.timetableStatus === 'PUBLISHED')?.subjects || []).slice(0, 3).map((paper) => (
              <Text key={paper.id} style={[Typography.caption, { color: colors.textSecondary }]}>
                • {paper.examDate} ({paper.startTime}): {paper.subjectName}
              </Text>
            ))}
            {examResults
              .filter((r) => r.studentId === child.id && (r.approvalStatus === 'PUBLISHED' || r.approvalStatus === 'LOCKED'))
              .map((r) => (
                <View key={r.id} style={styles.rowBetween}>
                  <Text style={[Typography.caption, { color: colors.text }]}>{r.examName}</Text>
                  <StatusBadge label={`${r.overallPercentage.toFixed(1)}% (${r.overallGrade})`} tone="success" />
                </View>
              ))}
          </DataCard>

          <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>Hostel & Transport Desk</Text>
              <StatusBadge label={child.isHosteller ? 'HOSTELLER' : 'DAY SCHOLAR'} tone="info" />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              {child.isHosteller
                ? `${child.buildingName}, Room ${child.roomNumber} • Warden: Dr. Ramesh Chandra`
                : 'Live Bus Route #04 • Approaching stop'}
            </Text>
            <SecondaryButton
              label="Open Campus Transport & GPS"
              leftIcon="Truck"
              compact
              onPress={() => router.push('/(tenant)/education/transport' as never)}
            />
          </DataCard>
        </>
      ) : null}

      <Text style={[Typography.h3, { color: colors.text }]}>College Circulars ({circulars.length})</Text>
      {circulars.map((cir) => (
        <DataCard key={cir.id} style={{ gap: 4 }}>
          <Text style={[Typography.bodyMedium, { color: colors.text }]}>{cir.title}</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{cir.body}</Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>{cir.sentAt}</Text>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  childChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
