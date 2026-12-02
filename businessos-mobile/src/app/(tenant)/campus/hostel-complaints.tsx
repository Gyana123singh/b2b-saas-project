import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FullScreenModal, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { ComplaintStatus, IHostelComplaint } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function HostelComplaintsScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const complaints = useCampusStore((s) => s.complaints);
  const assignComplaint = useCampusStore((s) => s.assignComplaint);
  const resolveComplaint = useCampusStore((s) => s.resolveComplaint);

  const [filter, setFilter] = useState<'OPEN' | 'RESOLVED'>('OPEN');
  const [resolving, setResolving] = useState<IHostelComplaint | null>(null);
  const [resolutionText, setResolutionText] = useState('');

  const filtered = useMemo(() => {
    if (filter === 'OPEN') {
      return complaints.filter((c) => c.status !== ComplaintStatus.RESOLVED && c.status !== ComplaintStatus.CLOSED);
    }
    return complaints.filter((c) => c.status === ComplaintStatus.RESOLVED || c.status === ComplaintStatus.CLOSED);
  }, [complaints, filter]);

  const handleResolve = () => {
    if (!resolving) return;
    if (resolutionText.trim().length < 5) {
      showToast('Enter Resolution', 'Provide a brief resolution note.', 'warning');
      return;
    }
    resolveComplaint(resolving.id, resolutionText.trim());
    setResolving(null);
    setResolutionText('');
    showToast('Complaint Resolved', 'Student has been notified.', 'success');
  };

  return (
    <ScreenShell title="Hostel Complaints" subtitle="Maintenance, Electrical, Plumbing & Safety Desk" showBack>
      <SegmentedControl
        options={[
          { key: 'OPEN', label: 'Open / Active' },
          { key: 'RESOLVED', label: 'Resolved' },
        ]}
        value={filter}
        onChange={(v) => setFilter(v as 'OPEN' | 'RESOLVED')}
      />

      {filtered.map((c) => (
        <DataCard key={c.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{c.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {c.studentName} • {c.buildingName} Room {c.roomNumber}
              </Text>
            </View>
            <StatusBadge
              label={c.priority}
              tone={c.priority === 'CRITICAL' ? 'danger' : c.priority === 'HIGH' ? 'warning' : 'info'}
            />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{c.description}</Text>
          <View style={styles.rowBetween}>
            <StatusBadge label={c.category} tone="neutral" />
            <StatusBadge label={c.status} tone={c.status === ComplaintStatus.RESOLVED ? 'success' : 'warning'} />
          </View>
          {c.assignedTo && (
            <Text style={[Typography.caption, { color: colors.textMuted }]}>Assigned to: {c.assignedTo}</Text>
          )}
          {c.resolution && (
            <Text style={[Typography.caption, { color: colors.success }]}>Resolution: {c.resolution}</Text>
          )}

          {c.status !== ComplaintStatus.RESOLVED && (
            <View style={styles.actionsRow}>
              {!c.assignedTo && (
                <View style={{ flex: 1 }}>
                  <SecondaryButton
                    label="Assign Technician"
                    compact
                    onPress={() => {
                      assignComplaint(c.id, 'Mr. Raju (Maintenance)');
                      showToast('Assigned', 'Dispatched maintenance technician.', 'info');
                    }}
                  />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <PrimaryButton label="Mark Resolved" compact onPress={() => setResolving(c)} />
              </View>
            </View>
          )}
        </DataCard>
      ))}

      <FullScreenModal visible={Boolean(resolving)} title="Resolve Complaint" onClose={() => setResolving(null)}>
        {resolving && (
          <View style={{ gap: Spacing.md }}>
            <Text style={[Typography.h3, { color: colors.text }]}>{resolving.title}</Text>
            <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
              Resolution Notes
            </Text>
            <TextInput
              placeholder="e.g. Replaced leaking tap washer and tested pressure."
              placeholderTextColor={colors.textMuted}
              multiline
              value={resolutionText}
              onChangeText={setResolutionText}
              style={{
                minHeight: 96,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
                color: colors.text,
                borderRadius: Radii.md,
                padding: 12,
                textAlignVertical: 'top',
              }}
            />
            <PrimaryButton label="Confirm Resolution" leftIcon="Check" onPress={handleResolve} />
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
