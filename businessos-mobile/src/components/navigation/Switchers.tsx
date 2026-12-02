import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, ShieldAlert } from 'lucide-react-native';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { useAppTheme } from '@/hooks/use-app-theme';
import { INDUSTRY_COLORS, Radii, Typography } from '@/theme/tokens';
import { getRolesForIndustry, ROLE_DEFINITIONS } from '@/config/roles';
import { IndustryRoleId, IndustryType, TenantStatus } from '@/types/domain';
import { BottomSheet } from '@/components/ui/Sheets';
import { StatusBadge } from '@/components/ui/Badges';

export function IndustrySwitcher({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const switchIndustry = useAuthStore((s) => s.switchIndustry);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <BottomSheet
      visible={visible}
      title="Switch Industry Vertical"
      subtitle="Each vertical loads isolated modules, themes & roles"
      onClose={onClose}
    >
      <View style={{ gap: 10 }}>
        {Object.values(IndustryType).map((ind) => {
          const meta = INDUSTRY_COLORS[ind];
          const active = activeIndustry === ind;
          return (
            <Pressable
              key={ind}
              onPress={() => {
                switchIndustry(ind);
                onClose();
                showToast('Switched Industry', `${meta.label} (${meta.badge})`, 'info');
                router.replace('/(tenant)/dashboard');
              }}
              style={[
                styles.cardRow,
                {
                  backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: active ? meta.accent : colors.border,
                },
              ]}
            >
              <View style={[styles.swatch, { backgroundColor: meta.accent }]} />
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{meta.label}</Text>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>{meta.badge}</Text>
              </View>
              {active ? <Check size={18} color={meta.accent} /> : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

export function RoleSwitcher({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const switchRole = useAuthStore((s) => s.switchRole);
  const showToast = useUiStore((s) => s.showToast);

  const industryRoles = getRolesForIndustry(activeIndustry);

  const handleSelectRole = (roleId: IndustryRoleId) => {
    const def = ROLE_DEFINITIONS[roleId];
    switchRole(roleId);
    onClose();
    showToast('Role Switched', def.label, 'info');
    router.replace(def.homeRoute as any);
  };

  return (
    <BottomSheet
      visible={visible}
      title="Switch Active Role"
      subtitle={`33 Industry Roles + Super Admin • ${INDUSTRY_COLORS[activeIndustry].label}`}
      onClose={onClose}
    >
      <View style={{ gap: 10 }}>
        {industryRoles.map((r) => {
          const active = activeRoleId === r.id;
          return (
            <Pressable
              key={r.id}
              onPress={() => handleSelectRole(r.id)}
              style={[
                styles.cardRow,
                {
                  backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{r.label}</Text>
                </View>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>{r.subtitle}</Text>
              </View>
              <StatusBadge label={r.badge} tone={active ? 'primary' : 'neutral'} showIcon={false} />
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => handleSelectRole('SUPER_ADMIN')}
          style={[
            styles.cardRow,
            {
              marginTop: 6,
              backgroundColor: activeRoleId === 'SUPER_ADMIN' ? '#1E293B' : '#0F172A',
              borderColor: '#334155',
            },
          ]}
        >
          <ShieldAlert size={20} color="#818CF8" />
          <View style={{ flex: 1 }}>
            <Text style={[Typography.bodyMedium, { color: '#FFFFFF' }]}>Platform Super Admin</Text>
            <Text style={[Typography.caption, { color: '#94A3B8' }]}>
              Switch to Root Control Plane (19 Modules)
            </Text>
          </View>
          <StatusBadge label="ROOT" tone="info" showIcon={false} />
        </Pressable>
      </View>
    </BottomSheet>
  );
}

export function TenantSwitcher({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const switchTenant = useAuthStore((s) => s.switchTenant);
  const showToast = useUiStore((s) => s.showToast);

  return (
    <BottomSheet
      visible={visible}
      title="Switch Tenant Workspace"
      subtitle="Select an active organization"
      onClose={onClose}
    >
      <View style={{ gap: 10 }}>
        {tenants.map((t) => {
          const active = t.id === activeTenantId;
          const suspended = t.status === TenantStatus.SUSPENDED;
          return (
            <Pressable
              key={t.id}
              disabled={suspended}
              onPress={() => {
                switchTenant(t.id);
                onClose();
                showToast('Tenant Loaded', t.name, 'info');
                router.replace('/(tenant)/dashboard');
              }}
              style={[
                styles.cardRow,
                {
                  opacity: suspended ? 0.5 : 1,
                  backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{t.name}</Text>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {INDUSTRY_COLORS[t.industry].label} • {t.plan}
                </Text>
              </View>
              <StatusBadge
                label={t.status}
                tone={suspended ? 'danger' : active ? 'primary' : 'success'}
              />
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

export function BranchSwitcher({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const branches = useAuthStore((s) => s.branches);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const activeBranchId = useAuthStore((s) => s.activeBranchId);
  const switchBranch = useAuthStore((s) => s.switchBranch);
  const showToast = useUiStore((s) => s.showToast);

  const tenantBranches = branches.filter((b) => b.tenantId === activeTenantId);

  return (
    <BottomSheet
      visible={visible}
      title="Switch Branch / Campus"
      subtitle="Scope operations to a branch location"
      onClose={onClose}
    >
      <View style={{ gap: 10 }}>
        {tenantBranches.map((b) => {
          const active = b.id === activeBranchId;
          return (
            <Pressable
              key={b.id}
              onPress={() => {
                switchBranch(b.id);
                onClose();
                showToast('Branch Selected', `${b.name} (${b.code})`, 'info');
              }}
              style={[
                styles.cardRow,
                {
                  backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{b.name}</Text>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {b.code} • {b.city}
                </Text>
              </View>
              {b.isMainBranch ? <StatusBadge label="HQ" tone="primary" showIcon={false} /> : null}
              {active ? <Check size={18} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  swatch: {
    width: 14,
    height: 36,
    borderRadius: 6,
  },
});
