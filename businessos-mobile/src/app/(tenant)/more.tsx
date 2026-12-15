import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import {
  BranchSwitcher,
  IndustrySwitcher,
  RoleSwitcher,
  TenantSwitcher,
} from '@/components/navigation/Switchers';
import { Avatar, SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { getAuthorizedModules } from '@/config/navigation';
import { ROLE_DEFINITIONS } from '@/config/roles';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useThemeStore } from '@/stores/theme.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { getMobileCustomVisibleFields, resolveMobileEntitlements } from '@/utils/branding';

export default function TenantMoreDirectoryScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const tenants = useAuthStore((s) => s.tenants);
  const plans = useAuthStore((s) => s.plans);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const branches = useAuthStore((s) => s.branches);
  const activeBranchId = useAuthStore((s) => s.activeBranchId);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const setMode = useThemeStore((s) => s.setMode);

  const [query, setQuery] = useState('');
  const [indOpen, setIndOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [tenantOpen, setTenantOpen] = useState(false);
  const [branchOpen, setBranchOpen] = useState(false);

  const roleDef = ROLE_DEFINITIONS[activeRoleId];
  const activeTenant = tenants.find((t) => t.id === activeTenantId);
  const activeBranch = branches.find((b) => b.id === activeBranchId);
  const entitlements = useMemo(
    () => resolveMobileEntitlements(activeTenant, plans),
    [activeTenant, plans],
  );
  const mobileCustomFields = useMemo(
    () => getMobileCustomVisibleFields(activeTenant, 'mobile'),
    [activeTenant],
  );

  const groupedModules = useMemo(() => {
    const allowed = getAuthorizedModules(activeIndustry, activeRoleId, entitlements);
    const q = query.trim().toLowerCase();
    const filtered = allowed.filter(
      (m) => !q || m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q),
    );
    const groups: Record<string, typeof allowed> = {};
    for (const item of filtered) {
      if (!groups[item.group]) groups[item.group] = [];
      groups[item.group].push(item);
    }
    return Object.entries(groups);
  }, [activeIndustry, activeRoleId, entitlements, query]);

  return (
    <ScreenShell
      title="Workspace Directory"
      subtitle={`${INDUSTRY_COLORS[activeIndustry].label} • ${roleDef.shortLabel}`}
    >
      <SimulatedBanner text="Role-Filtered Module Drawer — Switch Context Anytime" />

      {/* Identity & Switcher Card */}
      <DataCard style={{ gap: Spacing.md }}>
        <View style={styles.profileRow}>
          <Avatar initials={user?.avatarInitials ?? 'BO'} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={[Typography.h3, { color: colors.text }]}>
              {user?.firstName} {user?.lastName}
            </Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              {roleDef.label} • {activeTenant?.name}
            </Text>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Branch: {activeBranch?.name ?? 'Main'} • Plan: {entitlements.planName}
            </Text>
            {mobileCustomFields.length > 0 ? (
              <Text style={[Typography.caption, { color: colors.primary, marginTop: 2 }]} numberOfLines={2}>
                {mobileCustomFields.map((f) => `${f.label}: ${f.value}`).join(' • ')}
              </Text>
            ) : null}
          </View>
          <StatusBadge label={roleDef.badge} tone="primary" />
        </View>

        <View style={styles.switchGrid}>
          <TouchableOpacity
            onPress={() => setIndOpen(true)}
            style={[styles.switchTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name="Layers" size={16} color={colors.primary} />
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Industry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setRoleOpen(true)}
            style={[styles.switchTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name="UserCheck" size={16} color={colors.primary} />
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Role</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTenantOpen(true)}
            style={[styles.switchTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name="Building2" size={16} color={colors.primary} />
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Tenant</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setBranchOpen(true)}
            style={[styles.switchTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name="MapPin" size={16} color={colors.primary} />
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Branch</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.switchGrid}>
          <TouchableOpacity
            onPress={() => setMode(isDark ? 'light' : 'dark')}
            style={[styles.switchTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name={isDark ? 'Sun' : 'Moon'} size={16} color={colors.text} />
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/(tenant)/settings' as never)}
            style={[styles.switchTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name="Settings" size={16} color={colors.text} />
            <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Settings</Text>
          </TouchableOpacity>
        </View>
      </DataCard>

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search authorized modules..." />

      {groupedModules.map(([group, items]) => (
        <View key={group} style={{ gap: Spacing.sm }}>
          <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>{group}</Text>
          {items.map((item) => (
            <ListItem
              key={item.id}
              title={item.title}
              subtitle={item.subtitle}
              badge={item.badge}
              badgeTone="primary"
              left={
                <View style={[styles.modIcon, { backgroundColor: colors.primarySoft }]}>
                  <LucideIcon name={item.iconName} size={18} color={colors.primary} />
                </View>
              }
              onPress={() => router.push(item.route as never)}
            />
          ))}
        </View>
      ))}

      <SecondaryButton
        label="Open Barina Jobs Marketplace"
        leftIcon="Briefcase"
        onPress={() => router.push('/(jobs)' as never)}
      />

      <SecondaryButton
        label="Sign Out to Welcome"
        leftIcon="LogOut"
        onPress={() => {
          logout();
          router.replace('/(auth)/welcome' as never);
        }}
      />

      <IndustrySwitcher visible={indOpen} onClose={() => setIndOpen(false)} />
      <RoleSwitcher visible={roleOpen} onClose={() => setRoleOpen(false)} />
      <TenantSwitcher visible={tenantOpen} onClose={() => setTenantOpen(false)} />
      <BranchSwitcher visible={branchOpen} onClose={() => setBranchOpen(false)} />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchTile: {
    flex: 1,
    minWidth: 72,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  modIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
