import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { ArrowLeft, ChevronDown, Moon, Sun } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useThemeStore } from '@/stores/theme.store';
import { ROLE_DEFINITIONS } from '@/config/roles';
import { Radii, TouchTarget, Typography } from '@/theme/tokens';
import { IndustrySwitcher, RoleSwitcher } from './Switchers';

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  showContextPills = true,
  rightSlot,
  forceSuperAdmin = false,
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  showContextPills?: boolean;
  rightSlot?: React.ReactNode;
  forceSuperAdmin?: boolean;
}) {
  const router = useRouter();
  const { colors, isDark, industryColor, branding } = useAppTheme(forceSuperAdmin);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const setMode = useThemeStore((s) => s.setMode);

  const [industryOpen, setIndustryOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  const activeTenant = tenants.find((t) => t.id === activeTenantId) ?? tenants[0];
  const roleDef = ROLE_DEFINITIONS[activeRoleId];

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <View style={styles.topRow}>
        {showBack ? (
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={colors.text} />
          </Pressable>
        ) : (
          <View style={[styles.brandMark, { backgroundColor: colors.primary, overflow: 'hidden' }]}>
            {!forceSuperAdmin && branding?.enabled && branding.logoUri ? (
              <Image source={{ uri: branding.logoUri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            ) : (
              <Text style={[styles.brandText, { color: colors.primaryText }]}>
                {forceSuperAdmin
                  ? 'B'
                  : branding?.enabled
                    ? branding.appName.slice(0, 1).toUpperCase() || 'B'
                    : 'B'}
              </Text>
            )}
          </View>
        )}

        <View style={{ flex: 1 }}>
          <Text style={[Typography.h3, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[Typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
            {subtitle ??
              (forceSuperAdmin
                ? 'Universal Platform Control Plane'
                : branding?.enabled && branding.customDomain
                  ? `${branding.appName} • ${branding.customDomain}`
                  : activeTenant?.name)}
          </Text>
        </View>

        <View style={styles.rightActions}>
          {rightSlot}
          <Pressable
            onPress={() => setMode(isDark ? 'light' : 'dark')}
            accessibilityRole="button"
            accessibilityLabel="Toggle dark or light theme"
            style={[styles.themeBtn, { backgroundColor: colors.surfaceSubtle }]}
          >
            {isDark ? <Sun size={18} color={colors.warning} /> : <Moon size={18} color={colors.textSecondary} />}
          </Pressable>
        </View>
      </View>

      {showContextPills ? (
        <View style={styles.pillsRow}>
          <Pressable
            onPress={() => setIndustryOpen(true)}
            style={[styles.contextPill, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}
          >
            <View style={[styles.dot, { backgroundColor: industryColor.accent }]} />
            <Text style={[Typography.micro, { color: colors.primary }]} numberOfLines={1}>
              {forceSuperAdmin ? 'PLATFORM CONTROL' : industryColor.badge.toUpperCase()}
            </Text>
            <ChevronDown size={13} color={colors.primary} />
          </Pressable>

          <Pressable
            onPress={() => setRoleOpen(true)}
            style={[styles.contextPill, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          >
            <Text style={[Typography.micro, { color: colors.text }]} numberOfLines={1}>
              {roleDef?.shortLabel ?? activeRoleId}
            </Text>
            <ChevronDown size={13} color={colors.textMuted} />
          </Pressable>
        </View>
      ) : null}

      <IndustrySwitcher visible={industryOpen} onClose={() => setIndustryOpen(false)} />
      <RoleSwitcher visible={roleOpen} onClose={() => setRoleOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: TouchTarget.minHeight,
    height: TouchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
