import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function SuperAdminAuditLogsScreen() {
  const { colors } = useAppTheme(true);
  const auditLogs = usePlatformStore((s) => s.auditLogs);

  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<'ALL' | 'INFO' | 'WARNING' | 'CRITICAL'>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((l) => {
      const matchSev = severity === 'ALL' || l.severity === severity;
      const matchQ =
        !q ||
        l.action.toLowerCase().includes(q) ||
        l.target.toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q);
      return matchSev && matchQ;
    });
  }, [auditLogs, severity, query]);

  return (
    <ScreenShell
      title="Security Audit Logs"
      subtitle={`${auditLogs.length} Recorded Governance Events`}
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Immutable Local Audit Trail — Updates Live as You Toggle Flags, Tenants or RBAC" />

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search event, actor or target..." />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All' },
          { key: 'INFO', label: 'Info' },
          { key: 'WARNING', label: 'Warn' },
          { key: 'CRITICAL', label: 'Critical' },
        ]}
        value={severity}
        onChange={(v) => setSeverity(v as 'ALL' | 'INFO' | 'WARNING' | 'CRITICAL')}
      />

      {filtered.map((log) => (
        <DataCard key={log.id} style={{ gap: Spacing.xs }}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{log.action}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {log.id} • {log.timestamp} • IP {log.ip}
              </Text>
            </View>
            <StatusBadge
              label={log.severity}
              tone={log.severity === 'CRITICAL' ? 'danger' : log.severity === 'WARNING' ? 'warning' : 'info'}
            />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{log.details}</Text>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>
            Actor: {log.actor} • Target: {log.target}
          </Text>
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
});
