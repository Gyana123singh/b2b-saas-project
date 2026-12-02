import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { getBottomTabsForRole } from '@/config/roles';
import { Typography } from '@/theme/tokens';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { triggerHaptic } from '@/utils/format';

export function BottomNavigation({ forceSuperAdmin = false }: { forceSuperAdmin?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme(forceSuperAdmin);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const unreadCount = usePlatformStore(
    (s) => s.notifications.filter((n) => !n.isRead).length
  );

  const tabs = getBottomTabsForRole(forceSuperAdmin ? 'SUPER_ADMIN' : activeRoleId, activeIndustry);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {tabs.map((tab) => {
        const cleanTab = tab.route.replace(/\/\((tenant|portals|super-admin)\)/g, '');
        const cleanPath = pathname.replace(/\/\((tenant|portals|super-admin)\)/g, '');
        const isActive =
          cleanPath === cleanTab ||
          (tab.key !== 'home' && cleanPath.startsWith(`${cleanTab}/`));
        const tint = isActive ? colors.primary : colors.textMuted;

        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: isActive }}
            onPress={() => {
              triggerHaptic('light');
              if (cleanPath !== cleanTab) {
                router.replace(tab.route as any);
              }
            }}
            style={styles.tabItem}
          >
            <View style={styles.iconWrap}>
              <LucideIcon name={tab.iconName} size={21} color={tint} strokeWidth={isActive ? 2.4 : 1.9} />
              {tab.key === 'notifications' && !forceSuperAdmin && unreadCount > 0 ? (
                <View style={[styles.badge, { backgroundColor: colors.danger }]}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              ) : null}
            </View>
            <Text
              style={[
                Typography.micro,
                { color: tint, fontWeight: isActive ? '700' : '600', textTransform: 'none' },
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  tabItem: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
