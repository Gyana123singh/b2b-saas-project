import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { Avatar, SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryType, ITenant, TenantStatus } from '@/types/domain';
import { formatCurrency } from '@/utils/format';

export default function SuperAdminTenantsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme(true);
  const tenants = useAuthStore((s) => s.tenants);
  const plans = useAuthStore((s) => s.plans);
  const assignTenantPlan = useAuthStore((s) => s.assignTenantPlan);
  const toggleTenantStatus = useAuthStore((s) => s.toggleTenantStatus);
  const migrateTenantIndustry = useAuthStore((s) => s.migrateTenantIndustry);
  const switchTenant = useAuthStore((s) => s.switchTenant);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ITenant | null>(null);
  const [migrateIndustry, setMigrateIndustry] = useState<IndustryType>(IndustryType.EDUCATION);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.industry.toLowerCase().includes(q),
    );
  }, [tenants, query]);

  const activeTenant = useMemo(
    () => (selected ? tenants.find((t) => t.id === selected.id) ?? selected : null),
    [selected, tenants],
  );

  return (
    <ScreenShell
      title="Tenants Directory"
      subtitle={`${tenants.length} Demo Organizations Managed`}
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Tap any tenant to inspect MRR, toggle suspension, migrate industry or preview workspace" />

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search organization name, slug or industry..." />

      {filtered.map((tenant) => (
        <ListItem
          key={tenant.id}
          title={tenant.name}
          subtitle={`${INDUSTRY_COLORS[tenant.industry].label} • ${tenant.usersCount} seats • ${formatCurrency(tenant.mrr)}/mo`}
          meta={`Slug: ${tenant.slug} • Plan: ${tenant.plan}`}
          badge={tenant.status}
          badgeTone={tenant.status === TenantStatus.ACTIVE ? 'success' : 'danger'}
          left={
            <Avatar
              initials={tenant.name.slice(0, 2).toUpperCase()}
              size={42}
              bgColor={INDUSTRY_COLORS[tenant.industry].soft}
              textColor={INDUSTRY_COLORS[tenant.industry].accent}
            />
          }
          onPress={() => {
            setMigrateIndustry(tenant.industry);
            setSelected(tenant);
          }}
        />
      ))}

      <BottomSheet
        visible={Boolean(activeTenant)}
        title={activeTenant?.name ?? 'Tenant'}
        subtitle={activeTenant ? `${INDUSTRY_COLORS[activeTenant.industry].label} • ${activeTenant.plan}` : undefined}
        onClose={() => setSelected(null)}
      >
        {activeTenant ? (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 6 }}>
              <View style={styles.kv}>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>Status</Text>
                <StatusBadge
                  label={activeTenant.status}
                  tone={activeTenant.status === TenantStatus.ACTIVE ? 'success' : 'danger'}
                />
              </View>
              <View style={styles.kv}>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>Monthly MRR</Text>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{formatCurrency(activeTenant.mrr)}</Text>
              </View>
              <View style={styles.kv}>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>Storage Used</Text>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{activeTenant.storageGb} GB</Text>
              </View>
              {activeTenant.statusReason ? (
                <Text style={[Typography.caption, { color: colors.danger }]}>Note: {activeTenant.statusReason}</Text>
              ) : null}
            </DataCard>

            <View style={{ gap: 8 }}>
              <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                Subscription Plan & Module Entitlements
              </Text>
              <View style={styles.chipWrap}>
                {plans.map((p) => {
                  const active = activeTenant.plan === p.tier;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => {
                        assignTenantPlan(activeTenant.id, p.tier);
                        appendAuditLog('TENANT_PLAN_UPDATED', activeTenant.name, `Assigned ${p.name}`, 'INFO');
                        showToast('Plan Assigned', `${activeTenant.name} moved to ${p.name}.`, 'success');
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.text }]}>
                        {p.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                Migrate Vertical Blueprint
              </Text>
              <View style={styles.chipWrap}>
                {Object.values(IndustryType).map((ind) => {
                  const picked = migrateIndustry === ind;
                  return (
                    <TouchableOpacity
                      key={ind}
                      onPress={() => setMigrateIndustry(ind)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: picked ? INDUSTRY_COLORS[ind].accent : colors.surfaceSubtle,
                          borderColor: picked ? INDUSTRY_COLORS[ind].accent : colors.border,
                        },
                      ]}
                    >
                      <Text style={[Typography.caption, { color: picked ? '#FFFFFF' : colors.text }]}>
                        {INDUSTRY_COLORS[ind].label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {migrateIndustry !== activeTenant.industry ? (
                <SecondaryButton
                  label={`Migrate to ${INDUSTRY_COLORS[migrateIndustry].label}`}
                  leftIcon="RefreshCw"
                  onPress={() => {
                    migrateTenantIndustry(activeTenant.id, migrateIndustry);
                    appendAuditLog('TENANT_MIGRATED', activeTenant.name, `Migrated to ${migrateIndustry}`, 'WARNING');
                    showToast('Tenant Migrated', `${activeTenant.name} switched to ${INDUSTRY_COLORS[migrateIndustry].label}.`, 'success');
                  }}
                />
              ) : null}
            </View>

            <View style={{ gap: 10 }}>
              <PrimaryButton
                label="Impersonate & Open App"
                leftIcon="Eye"
                onPress={() => {
                  switchTenant(activeTenant.id);
                  setSelected(null);
                  showToast('Workspace Impersonated', `Signed into ${activeTenant.name}.`, 'info');
                  router.replace('/(tenant)/dashboard' as never);
                }}
              />
              <SecondaryButton
                label={activeTenant.status === TenantStatus.ACTIVE ? 'Suspend Workspace' : 'Reactivate Workspace'}
                leftIcon={activeTenant.status === TenantStatus.ACTIVE ? 'Lock' : 'Unlock'}
                onPress={() => {
                  const wasActive = activeTenant.status === TenantStatus.ACTIVE;
                  toggleTenantStatus(
                    activeTenant.id,
                    wasActive ? 'Suspended by Platform Super Admin' : undefined,
                  );
                  appendAuditLog(
                    'TENANT_STATUS_UPDATED',
                    activeTenant.name,
                    wasActive ? 'Suspended workspace.' : 'Reactivated workspace.',
                    wasActive ? 'CRITICAL' : 'INFO',
                  );
                  showToast(
                    wasActive ? 'Tenant Suspended' : 'Tenant Reactivated',
                    `${activeTenant.name} status updated.`,
                    wasActive ? 'warning' : 'success',
                  );
                }}
              />
            </View>
          </View>
        ) : null}
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kv: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
});
