import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { TabBar } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function SuperAdminFeatureRequestsScreen() {
  const { colors } = useAppTheme(true);
  const featureRequests = usePlatformStore((s) => s.featureRequests);
  const updateFeatureRequestStage = usePlatformStore((s) => s.updateFeatureRequestStage);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState('ALL');

  const filtered = useMemo(() => {
    if (tab === 'ALL') return featureRequests;
    return featureRequests.filter((r) => r.stage === tab);
  }, [featureRequests, tab]);

  const stageTone = (stage: string) => {
    if (stage === 'APPROVED') return 'success' as const;
    if (stage === 'IN_DEVELOPMENT') return 'info' as const;
    if (stage === 'REJECTED') return 'danger' as const;
    return 'warning' as const;
  };

  return (
    <ScreenShell
      title="Custom Feature Requests"
      subtitle="Tenant Engineering Intakes, Quotes & Sprint Approvals"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Enterprise Custom Engineering Intake Queue — Approve or Reject Sprints" />

      <TabBar
        tabs={[
          { key: 'ALL', label: 'All', badge: String(featureRequests.length) },
          { key: 'SUBMITTED', label: 'New' },
          { key: 'UNDER_REVIEW', label: 'Review' },
          { key: 'APPROVED', label: 'Approved' },
          { key: 'IN_DEVELOPMENT', label: 'In Dev' },
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {filtered.map((req) => (
        <DataCard key={req.id} style={{ gap: Spacing.sm }}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{req.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {req.id} • {req.tenantName} • {INDUSTRY_COLORS[req.industry].label}
              </Text>
            </View>
            <StatusBadge label={req.stage.replace('_', ' ')} tone={stageTone(req.stage)} />
          </View>

          <Text style={[Typography.body, { color: colors.textSecondary }]}>{req.description}</Text>

          <View style={[styles.quoteBox, { backgroundColor: colors.surfaceSubtle }]}>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              Requester: {req.requester}
            </Text>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>
              {formatCurrency(req.quoteUsd)} • {req.sprintDays}d sprint
            </Text>
          </View>

          <View style={styles.btnRow}>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Approve & Queue"
                compact
                leftIcon="Check"
                onPress={() => {
                  updateFeatureRequestStage(req.id, 'APPROVED');
                  appendAuditLog('FEATURE_REQUEST_APPROVED', req.id, req.title);
                  showToast('Sprint Approved', `${req.id} moved to APPROVED.`, 'success');
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <SecondaryButton
                label="Start Dev"
                compact
                leftIcon="Sparkles"
                onPress={() => {
                  updateFeatureRequestStage(req.id, 'IN_DEVELOPMENT');
                  appendAuditLog('FEATURE_REQUEST_IN_DEV', req.id, req.title);
                  showToast('Moved to In Development', `${req.id} assigned to engineering sprint.`, 'info');
                }}
              />
            </View>
          </View>
        </DataCard>
      ))}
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
  quoteBox: {
    padding: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
  },
});
