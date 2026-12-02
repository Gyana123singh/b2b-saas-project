import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { IndustrySwitcher, RoleSwitcher } from '@/components/navigation/Switchers';
import { SimulatedBanner } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { SUPER_ADMIN_MODULES } from '@/config/navigation';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useThemeStore } from '@/stores/theme.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function SuperAdminMoreScreen() {
  const router = useRouter();
  const { colors, isDark } = useAppTheme(true);
  const logout = useAuthStore((s) => s.logout);
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);

  const [query, setQuery] = useState('');
  const [roleOpen, setRoleOpen] = useState(false);
  const [indOpen, setIndOpen] = useState(false);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = SUPER_ADMIN_MODULES.filter(
      (m) => !q || m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q),
    );
    const groups: Record<string, typeof SUPER_ADMIN_MODULES> = {};
    for (const item of list) {
      if (!groups[item.group]) groups[item.group] = [];
      groups[item.group].push(item);
    }
    return Object.entries(groups);
  }, [query]);

  return (
    <ScreenShell
      title="Control Plane Directory"
      subtitle="All 19 Super Admin Modules & Workspace Switchers"
      forceSuperAdmin
    >
      <SimulatedBanner text="Super Admin Root Context — Switch Role/Industry Anytime" />

      <DataCard style={{ gap: Spacing.sm }}>
        <View style={styles.switchRow}>
          <TouchableOpacity
            onPress={() => setIndOpen(true)}
            style={[styles.switchBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name="Layers" size={16} color={colors.text} />
            <Text style={[Typography.caption, { color: colors.text }]}>Switch Industry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setRoleOpen(true)}
            style={[styles.switchBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name="UserCheck" size={16} color={colors.text} />
            <Text style={[Typography.caption, { color: colors.text }]}>Impersonate Role</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode(isDark ? 'light' : 'dark')}
            style={[styles.switchBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <LucideIcon name={isDark ? 'Sun' : 'Moon'} size={16} color={colors.text} />
            <Text style={[Typography.caption, { color: colors.text }]}>Theme: {mode}</Text>
          </TouchableOpacity>
        </View>
      </DataCard>

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search all 19 Super Admin modules..." />

      {grouped.map(([group, items]) => (
        <View key={group} style={{ gap: Spacing.sm }}>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>{group}</Text>
          {items.map((item) => (
            <ListItem
              key={item.id}
              title={item.title}
              subtitle={item.subtitle}
              badge={item.badge}
              badgeTone="info"
              left={
                <View style={[styles.iconBox, { backgroundColor: colors.surfaceSubtle }]}>
                  <LucideIcon name={item.iconName} size={18} color={colors.text} />
                </View>
              }
              onPress={() => router.push(item.route as never)}
            />
          ))}
        </View>
      ))}

      <SecondaryButton
        label="Sign Out to Welcome"
        leftIcon="LogOut"
        onPress={() => {
          logout();
          router.replace('/(auth)/welcome' as never);
        }}
      />

      <RoleSwitcher visible={roleOpen} onClose={() => setRoleOpen(false)} />
      <IndustrySwitcher visible={indOpen} onClose={() => setIndOpen(false)} />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchBtn: {
    flex: 1,
    minWidth: 105,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
