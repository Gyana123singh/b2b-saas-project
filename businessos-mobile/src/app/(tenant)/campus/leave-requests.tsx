import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { FullScreenModal, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { LeaveApprovalSchema } from '@/schemas/campus';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { ILeaveRequest, LeaveStatus } from '@/types/campus';
import { Spacing, Typography } from '@/theme/tokens';
import { z } from 'zod';

type ApprovalForm = z.infer<typeof LeaveApprovalSchema>;

export default function WardenLeaveRequestsScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const leaveRequests = useCampusStore((s) => s.leaveRequests);
  const wardenApproveLeave = useCampusStore((s) => s.wardenApproveLeave);
  const wardenRejectLeave = useCampusStore((s) => s.wardenRejectLeave);

  const [filter, setFilter] = useState<'PENDING' | 'APPROVED' | 'ALL'>('PENDING');
  const [selectedReq, setSelectedReq] = useState<ILeaveRequest | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'PENDING') {
      return leaveRequests.filter((l) => l.status === LeaveStatus.PARENT_APPROVED);
    }
    if (filter === 'APPROVED') {
      return leaveRequests.filter((l) => l.status === LeaveStatus.WARDEN_APPROVED);
    }
    return leaveRequests;
  }, [leaveRequests, filter]);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
  } = useForm<ApprovalForm>({
    resolver: zodResolver(LeaveApprovalSchema),
    defaultValues: { remarks: 'Approved. Return before 8:00 PM curfew.', action: 'APPROVE' },
  });

  const openModal = (req: ILeaveRequest, action: 'APPROVE' | 'REJECT') => {
    setSelectedReq(req);
    setValue('action', action);
    setValue(
      'remarks',
      action === 'APPROVE' ? 'Approved. Valid QR Gate Pass issued.' : 'Rejected due to upcoming exam schedule.',
    );
  };

  const onSubmit = (data: ApprovalForm) => {
    if (!selectedReq) return;
    if (data.action === 'APPROVE') {
      wardenApproveLeave(selectedReq.id, data.remarks);
      showToast('Gate Pass Generated', `QR Pass issued for ${selectedReq.studentName}.`, 'success');
    } else {
      wardenRejectLeave(selectedReq.id, data.remarks);
      showToast('Leave Rejected', `Notified ${selectedReq.studentName} and parent.`, 'warning');
    }
    setSelectedReq(null);
    reset();
  };

  const getTone = (status: LeaveStatus) => {
    switch (status) {
      case LeaveStatus.WARDEN_APPROVED:
        return 'success';
      case LeaveStatus.PARENT_APPROVED:
        return 'info';
      case LeaveStatus.SUBMITTED:
        return 'warning';
      case LeaveStatus.PARENT_REJECTED:
      case LeaveStatus.WARDEN_REJECTED:
        return 'danger';
      default:
        return 'neutral';
    }
  };

  return (
    <ScreenShell title="Outing & Leave Approvals" subtitle="Parent → Warden → QR Gate Pass Workflow" showBack>
      <SimulatedBanner text="Approving a Parent-Approved request automatically generates a live QR Gate Pass" />

      <SegmentedControl
        options={[
          { key: 'PENDING', label: 'Ready for Warden' },
          { key: 'APPROVED', label: 'Approved' },
          { key: 'ALL', label: 'All Requests' },
        ]}
        value={filter}
        onChange={(v) => setFilter(v as 'PENDING' | 'APPROVED' | 'ALL')}
      />

      {filtered.length === 0 ? (
        <DataCard>
          <Text style={[Typography.body, { color: colors.textMuted, textAlign: 'center' }]}>
            No leave requests in this queue.
          </Text>
        </DataCard>
      ) : (
        filtered.map((req) => (
          <DataCard key={req.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{req.studentName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {req.rollNo} • {req.buildingName} Room {req.roomNumber}
                </Text>
              </View>
              <StatusBadge label={req.status.replace('_', ' ')} tone={getTone(req.status)} />
            </View>

            <Text style={[Typography.bodyMedium, { color: colors.text }]}>
              {req.leaveType.replace('_', ' ')} • {req.fromDate} → {req.toDate}
            </Text>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Destination: {req.destination}{'\n'}Reason: {req.reason}
            </Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              Parent: {req.parentName} ({req.parentPhone})
            </Text>

            {req.parentRemarks && (
              <Text style={[Typography.caption, { color: colors.primary }]}>
                Parent Note: “{req.parentRemarks}”
              </Text>
            )}

            {req.status === LeaveStatus.PARENT_APPROVED && (
              <View style={styles.actionsRow}>
                <View style={{ flex: 1 }}>
                  <PrimaryButton
                    label="Approve & Issue QR"
                    leftIcon="QrCode"
                    compact
                    onPress={() => openModal(req, 'APPROVE')}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <PrimaryButton
                    label="Reject"
                    variant="danger"
                    compact
                    onPress={() => openModal(req, 'REJECT')}
                  />
                </View>
              </View>
            )}

            {req.status === LeaveStatus.SUBMITTED && (
              <SecondaryButton
                label="Awaiting Parent Approval"
                compact
                disabled
                onPress={() => {}}
              />
            )}
          </DataCard>
        ))
      )}

      <FullScreenModal
        visible={Boolean(selectedReq)}
        title="Warden Leave Decision"
        onClose={() => setSelectedReq(null)}
      >
        {selectedReq && (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 4 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{selectedReq.studentName}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {selectedReq.fromDate} to {selectedReq.toDate} • {selectedReq.destination}
              </Text>
            </DataCard>

            <FormField control={control} name="remarks" label="Warden Remarks" placeholder="Enter decision remarks..." multiline />

            <PrimaryButton label="Confirm Decision" leftIcon="Check" onPress={handleSubmit(onSubmit)} />
          </View>
        )}
      </FullScreenModal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
