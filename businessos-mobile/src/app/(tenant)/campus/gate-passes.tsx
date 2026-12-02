import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { FullScreenModal, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useCampusStore } from '@/stores/campus.store';
import { GatePassStatus, IGatePass } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function GatePassesScreen() {
  const { colors } = useAppTheme();
  const gatePasses = useCampusStore((s) => s.gatePasses);
  const [filter, setFilter] = useState<'ACTIVE' | 'USED' | 'EXPIRED'>('ACTIVE');
  const [previewPass, setPreviewPass] = useState<IGatePass | null>(null);

  const filtered = useMemo(
    () => gatePasses.filter((g) => g.status === filter),
    [gatePasses, filter],
  );

  return (
    <ScreenShell title="QR Gate Passes" subtitle="Active, Used & Expired Student Outing Passes" showBack>
      <SegmentedControl
        options={[
          { key: 'ACTIVE', label: 'Active' },
          { key: 'USED', label: 'Used (Outside)' },
          { key: 'EXPIRED', label: 'Expired' },
        ]}
        value={filter}
        onChange={(v) => setFilter(v as 'ACTIVE' | 'USED' | 'EXPIRED')}
      />

      {filtered.length === 0 ? (
        <DataCard>
          <Text style={[Typography.body, { color: colors.textMuted, textAlign: 'center' }]}>
            No {filter.toLowerCase()} gate passes.
          </Text>
        </DataCard>
      ) : (
        filtered.map((gp) => (
          <DataCard key={gp.id} style={{ gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{gp.studentName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {gp.rollNo} • {gp.buildingName} Room {gp.roomNumber}
                </Text>
              </View>
              <StatusBadge
                label={gp.status}
                tone={gp.status === GatePassStatus.ACTIVE ? 'success' : gp.status === GatePassStatus.USED ? 'info' : 'neutral'}
              />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Destination: {gp.destination}{'\n'}Purpose: {gp.purpose}
            </Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              Valid: {gp.validFrom.slice(0, 10)} → {gp.validUntil.slice(0, 10)}
            </Text>
            <SecondaryButton
              label="View QR Code & Verification"
              leftIcon="QrCode"
              compact
              onPress={() => setPreviewPass(gp)}
            />
          </DataCard>
        ))
      )}

      <FullScreenModal visible={Boolean(previewPass)} title="Digital QR Gate Pass" onClose={() => setPreviewPass(null)}>
        {previewPass && (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xl }}>
              <View style={[styles.qrBox, { borderColor: colors.primary, backgroundColor: `${colors.primary}10` }]}>
                <LucideIcon name="QrCode" size={96} color={colors.primary} />
              </View>
              <Text style={[{ fontFamily: Typography.mono, fontSize: 13 }, { color: colors.text, fontWeight: '700' }]}>
                {previewPass.qrData}
              </Text>
              <StatusBadge label={`PASS ${previewPass.status}`} tone="success" />
            </DataCard>

            <DataCard style={{ gap: 6 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{previewPass.studentName}</Text>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>
                Roll No: {previewPass.rollNo}{'\n'}
                Hostel: {previewPass.buildingName}, Room {previewPass.roomNumber}{'\n'}
                Destination: {previewPass.destination}{'\n'}
                Parent: {previewPass.parentName} ({previewPass.parentPhone}){'\n'}
                Approved By: {previewPass.approvedByWarden}
              </Text>
              {previewPass.exitTime && (
                <Text style={[Typography.caption, { color: colors.info }]}>
                  Exited: {previewPass.exitTime} (by {previewPass.exitVerifiedBy})
                </Text>
              )}
              {previewPass.returnTime && (
                <Text style={[Typography.caption, { color: colors.success }]}>
                  Returned: {previewPass.returnTime} (by {previewPass.returnVerifiedBy})
                </Text>
              )}
            </DataCard>
          </View>
        )}
      </FullScreenModal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  qrBox: { padding: Spacing.lg, borderRadius: Radii.xl, borderWidth: 2 },
});
