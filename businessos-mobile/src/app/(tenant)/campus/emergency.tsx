import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FullScreenModal } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { SecurityAlertType } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function CampusEmergencyScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const alerts = useCampusStore((s) => s.alerts);
  const raiseAlert = useCampusStore((s) => s.raiseAlert);
  const resolveAlert = useCampusStore((s) => s.resolveAlert);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleRaise = () => {
    if (title.trim().length < 4 || description.trim().length < 6) {
      showToast('Incomplete Alert', 'Enter alert title and details.', 'warning');
      return;
    }
    raiseAlert({
      type: SecurityAlertType.EMERGENCY,
      title: title.trim(),
      description: description.trim(),
      severity: 'CRITICAL',
      raisedBy: 'Dr. Ramesh Chandra (Warden)',
    });
    setModalOpen(false);
    setTitle('');
    setDescription('');
    showToast('Emergency Alert Broadcast', 'Notified Gate Security & Administration.', 'error');
  };

  return (
    <ScreenShell title="Emergency & Safety Desk" subtitle="Overdue Returns, Missing Student & SOS Alerts" showBack>
      <SimulatedBanner text="Alerts raised here immediately appear on Gate Security & Admin dashboards" />

      <PrimaryButton label="Raise New Emergency / SOS Alert" variant="danger" leftIcon="ShieldAlert" onPress={() => setModalOpen(true)} />

      {alerts.map((a) => (
        <DataCard
          key={a.id}
          style={{
            borderLeftWidth: 4,
            borderLeftColor: a.status === 'ACTIVE' ? colors.danger : colors.success,
            gap: Spacing.xs,
          }}
        >
          <View style={styles.rowBetween}>
            <Text style={[Typography.h3, { color: colors.text, flex: 1 }]}>{a.title}</Text>
            <StatusBadge
              label={a.status}
              tone={a.status === 'ACTIVE' ? 'danger' : 'success'}
            />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{a.description}</Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            {a.type.replace('_', ' ')} • Raised by {a.raisedBy}
          </Text>
          {a.status === 'ACTIVE' && (
            <SecondaryButton
              label="Mark Resolved"
              leftIcon="CheckCircle2"
              compact
              onPress={() => {
                resolveAlert(a.id);
                showToast('Alert Resolved', `${a.title} marked resolved.`, 'success');
              }}
            />
          )}
        </DataCard>
      ))}

      <FullScreenModal visible={modalOpen} title="Broadcast Emergency Alert" onClose={() => setModalOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>Alert Title</Text>
          <TextInput
            placeholder="e.g. Student missing from night roll call"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
            style={{
              height: 46,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              color: colors.text,
              borderRadius: Radii.md,
              paddingHorizontal: 12,
            }}
          />
          <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>Details & Action Required</Text>
          <TextInput
            placeholder="Include hostel block, room number, and last seen time..."
            placeholderTextColor={colors.textMuted}
            multiline
            value={description}
            onChangeText={setDescription}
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
          <PrimaryButton label="Broadcast Alert Now" variant="danger" leftIcon="ShieldAlert" onPress={handleRaise} />
        </View>
      </FullScreenModal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
