import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { useUiStore } from '@/stores/ui.store';
import { GatePassStatus } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function GateVerifyScreen() {
  const router = useRouter();
  const { passId } = useLocalSearchParams<{ passId?: string }>();
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const gatePasses = useCampusStore((s) => s.gatePasses);
  const verifyAndConfirmExit = useCampusStore((s) => s.verifyAndConfirmExit);
  const confirmReturn = useCampusStore((s) => s.confirmReturn);

  const pass = useMemo(
    () => gatePasses.find((g) => g.id === passId) ?? gatePasses[0],
    [gatePasses, passId],
  );

  if (!pass) {
    return (
      <ScreenShell title="Gate Verification" subtitle="No pass selected" showBack>
        <DataCard>
          <Text style={[Typography.body, { color: colors.textMuted }]}>No gate pass found.</Text>
        </DataCard>
      </ScreenShell>
    );
  }

  const canExit = pass.status === GatePassStatus.ACTIVE;
  const canReturn = pass.status === GatePassStatus.USED && !pass.returnTime;

  return (
    <ScreenShell title="Pass Verification" subtitle="Confirm Student Identity & Approvals" showBack>
      <DataCard
        style={{
          borderWidth: 2,
          borderColor: canExit ? colors.success : canReturn ? colors.warning : colors.border,
          gap: Spacing.sm,
        }}
      >
        <View style={styles.rowBetween}>
          <View style={[styles.avatar, { backgroundColor: `${colors.primary}20` }]}>
            <LucideIcon name="UserCheck" size={28} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[Typography.h2, { color: colors.text }]}>{pass.studentName}</Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              {pass.rollNo} • {pass.buildingName} Room {pass.roomNumber}
            </Text>
          </View>
          <StatusBadge
            label={pass.status}
            tone={pass.status === GatePassStatus.ACTIVE ? 'success' : pass.status === GatePassStatus.USED ? 'warning' : 'neutral'}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <Text style={[Typography.body, { color: colors.textSecondary }]}>
          Destination: {pass.destination}{'\n'}
          Purpose: {pass.purpose}{'\n'}
          Valid: {pass.validFrom.slice(0, 10)} → {pass.validUntil.slice(0, 10)}{'\n'}
          Parent: {pass.parentName} ({pass.parentPhone}){'\n'}
          Warden Approval: {pass.approvedByWarden}
        </Text>

        <View style={styles.badgeRow}>
          <StatusBadge label="PARENT APPROVED" tone="success" />
          <StatusBadge label="WARDEN APPROVED" tone="success" />
        </View>
      </DataCard>

      {canExit && (
        <PrimaryButton
          label="CONFIRM STUDENT EXIT"
          leftIcon="LogOut"
          onPress={() => {
            verifyAndConfirmExit(pass.id, 'Raju Singh (Watchman)');
            showToast('Exit Confirmed', `${pass.studentName} marked OUTSIDE CAMPUS.`, 'success');
            router.back();
          }}
        />
      )}

      {canReturn && (
        <PrimaryButton
          label="CONFIRM STUDENT RETURN"
          leftIcon="LogIn"
          onPress={() => {
            confirmReturn(pass.id, 'Raju Singh (Watchman)');
            showToast('Return Confirmed', `${pass.studentName} marked INSIDE CAMPUS.`, 'success');
            router.back();
          }}
        />
      )}

      {!canExit && !canReturn && (
        <DataCard>
          <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center' }]}>
            This gate pass has already completed its exit & return cycle ({pass.status}).
          </Text>
        </DataCard>
      )}

      <SecondaryButton
        label="Scan Another Pass"
        leftIcon="QrCode"
        onPress={() => router.replace('/(tenant)/gate/qr-scanner' as never)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 52, height: 52, borderRadius: Radii.full, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, marginVertical: 4 },
  badgeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
