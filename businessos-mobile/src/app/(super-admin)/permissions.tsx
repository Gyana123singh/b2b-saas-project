import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { getRolesForIndustry } from '@/config/roles';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';

const ACTIONS = [
  { key: 'view_dashboard', label: 'View Dashboards & Metrics' },
  { key: 'create_records', label: 'Create & Edit Records' },
  { key: 'approve_requests', label: 'Approve Workflows & Leave' },
  { key: 'export_reports', label: 'Export PDF / Financial Reports' },
  { key: 'manage_billing', label: 'Billing & Settlements Access' },
];

export default function SuperAdminPermissionsScreen() {
  const { colors, industryColor } = useAppTheme(true);
  const permissionsMatrix = usePlatformStore((s) => s.permissionsMatrix);
  const togglePermission = usePlatformStore((s) => s.togglePermission);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);

  const [industry, setIndustry] = useState<IndustryType>(IndustryType.EDUCATION);

  const roles = useMemo(() => getRolesForIndustry(industry), [industry]);
  const industryPerms = permissionsMatrix[industry] ?? {};

  return (
    <ScreenShell
      title="RBAC Permissions Matrix"
      subtitle="All 33 Industry Roles x Action Governance Toggles"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Role-Based Access Control Matrix — Every Toggle Logged to Security Audit Trail" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {Object.values(IndustryType).map((ind) => {
          const active = industry === ind;
          const token = INDUSTRY_COLORS[ind];
          return (
            <TouchableOpacity
              key={ind}
              onPress={() => setIndustry(ind)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? token.accent : colors.surfaceSubtle,
                  borderColor: active ? token.accent : colors.border,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '700' }]}>
                {token.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {roles.map((role) => (
        <DataCard key={role.id} style={{ gap: Spacing.sm }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{role.label}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {role.id} • Scope: {role.allRoutes ? 'Full Workspace' : `${role.allowedRoutes.length} routes`}
              </Text>
            </View>
            <StatusBadge label={role.category} tone={role.category === 'ADMIN' ? 'success' : 'info'} />
          </View>

          {ACTIONS.map((act) => {
            const composite = `${role.id}:${act.key}`;
            const defaultAllowed = role.category === 'ADMIN' || (role.category === 'STAFF' && act.key !== 'manage_billing');
            const enabled = industryPerms[composite] ?? defaultAllowed;
            return (
              <View key={act.key} style={[styles.permRow, { borderTopColor: colors.border }]}>
                <Text style={[Typography.body, { color: colors.textSecondary, flex: 1 }]}>{act.label}</Text>
                <Switch
                  value={enabled}
                  onValueChange={() => {
                    togglePermission(industry, role.id, act.key);
                    appendAuditLog(
                      'RBAC_PERMISSION_MODIFIED',
                      `${role.id} (${act.key})`,
                      `Toggled ${act.label} to ${!enabled}`,
                      'WARNING',
                    );
                  }}
                  trackColor={{ false: colors.border, true: industryColor.accent }}
                />
              </View>
            );
          })}
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
