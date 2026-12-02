import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { getRolesForIndustry } from '@/config/roles';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryRoleId, IndustryType } from '@/types/domain';

export default function SuperAdminWorkspacePreviewScreen() {
  const router = useRouter();
  const { colors } = useAppTheme(true);
  const tenants = useAuthStore((s) => s.tenants);
  const switchTenant = useAuthStore((s) => s.switchTenant);
  const switchIndustry = useAuthStore((s) => s.switchIndustry);
  const switchRole = useAuthStore((s) => s.switchRole);
  const showToast = useUiStore((s) => s.showToast);

  const [industry, setIndustry] = useState<IndustryType>(IndustryType.EDUCATION);

  const roles = useMemo(() => getRolesForIndustry(industry), [industry]);
  const matchingTenant = useMemo(
    () => tenants.find((t) => t.industry === industry),
    [tenants, industry],
  );

  const launchPreview = (roleId: IndustryRoleId, homeRoute: string, label: string) => {
    if (matchingTenant) switchTenant(matchingTenant.id);
    else switchIndustry(industry);
    switchRole(roleId);
    showToast('Live Workspace Impersonated', `Signed in as ${label} (${roleId}).`, 'info');
    router.replace(homeRoute as never);
  };

  return (
    <ScreenShell
      title="Workspace Preview"
      subtitle="Impersonate Any Industry & Role Across All 33 Personas"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Zero-Logout Super Admin Impersonation — Return Anytime via Role Pill" />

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

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: INDUSTRY_COLORS[industry].accent, gap: Spacing.xs }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>
            {matchingTenant?.name ?? INDUSTRY_COLORS[industry].label}
          </Text>
          <StatusBadge label={`${roles.length} ROLES`} tone="info" />
        </View>
        <Text style={[Typography.caption, { color: colors.textSecondary }]}>
          Tap any role below to preview its exact bottom tabs, authorized module drawer, and mobile dashboard.
        </Text>
      </DataCard>

      {roles.map((role) => (
        <ListItem
          key={role.id}
          title={role.label}
          subtitle={role.subtitle}
          meta={`Route: ${role.homeRoute} • Scope: ${role.category}`}
          badge={role.badge}
          badgeTone={role.category === 'PORTAL' ? 'primary' : 'info'}
          onPress={() => launchPreview(role.id, role.homeRoute, role.label)}
        />
      ))}

      <PrimaryButton
        label={`Launch ${INDUSTRY_COLORS[industry].label} Owner`}
        leftIcon="Eye"
        onPress={() => {
          const owner = roles[0];
          if (owner) launchPreview(owner.id, owner.homeRoute, owner.label);
        }}
      />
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
});
