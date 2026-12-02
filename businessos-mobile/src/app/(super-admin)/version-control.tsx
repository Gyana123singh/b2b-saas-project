import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';

export default function SuperAdminVersionControlScreen() {
  const { colors } = useAppTheme(true);
  const versionHistory = usePlatformStore((s) => s.versionHistory);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const openConfirm = useUiStore((s) => s.openConfirm);
  const showToast = useUiStore((s) => s.showToast);

  const [selected, setSelected] = useState<(typeof versionHistory)[number] | null>(null);

  return (
    <ScreenShell
      title="Version Control"
      subtitle="Schema Releases, Diffs & Rollback Snapshots"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Immutable Industry Schema Release Ledger (Simulated Git-Style Rollback)" />

      {versionHistory.map((ver) => (
        <DataCard key={ver.id} onPress={() => setSelected(ver)} style={{ gap: Spacing.xs }}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>
                {INDUSTRY_COLORS[ver.industry].label} • {ver.version}
              </Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {ver.date} • {ver.author}
              </Text>
            </View>
            <StatusBadge
              label={ver.isCurrent ? 'ACTIVE PROD' : 'ARCHIVED'}
              tone={ver.isCurrent ? 'success' : 'neutral'}
            />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{ver.summary}</Text>
          <View style={[styles.diffBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
            <Text style={[Typography.caption, { color: colors.text, fontFamily: Typography.mono }]}>
              {ver.diff}
            </Text>
          </View>
        </DataCard>
      ))}

      <BottomSheet
        visible={Boolean(selected)}
        title={selected ? `${selected.version} Release Snapshot` : 'Release'}
        subtitle={selected ? INDUSTRY_COLORS[selected.industry].label : undefined}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <View style={{ gap: Spacing.md }}>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>{selected.summary}</Text>
            <View style={[styles.diffBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <Text style={[Typography.caption, { color: colors.text, fontFamily: Typography.mono }]}>
                {selected.diff}
              </Text>
            </View>
            <SecondaryButton
              label={selected.isCurrent ? 'Re-Verify Active Checksum' : `Simulate Rollback to ${selected.version}`}
              leftIcon="RefreshCw"
              onPress={() => {
                openConfirm({
                  title: selected.isCurrent ? 'Verify Release Checksum' : `Rollback to ${selected.version}?`,
                  message: 'This simulates updating the active tenant schema target in local state.',
                  confirmLabel: 'Confirm',
                  onConfirm: () => {
                    appendAuditLog('SCHEMA_RELEASE_TARGETED', `${selected.industry} ${selected.version}`, selected.summary, 'WARNING');
                    showToast('Schema Target Applied', `${selected.version} marked active (simulated).`, 'success');
                    setSelected(null);
                  },
                });
              }}
            />
          </View>
        ) : null}
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  diffBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginTop: 4,
  },
});
