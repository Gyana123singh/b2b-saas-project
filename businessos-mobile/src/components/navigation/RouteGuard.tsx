import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { useAuthStore } from '@/stores/auth.store';
import { useAppTheme } from '@/hooks/use-app-theme';
import { isRouteAllowedForRole, ROLE_DEFINITIONS } from '@/config/roles';
import { Radii, Typography } from '@/theme/tokens';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';

export function RouteGuard({
  children,
  requireSuperAdmin = false,
}: {
  children: React.ReactNode;
  requireSuperAdmin?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { colors } = useAppTheme(requireSuperAdmin);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const switchRole = useAuthStore((s) => s.switchRole);

  if (!isAuthenticated) {
    return (
      <View style={[styles.centerWrap, { backgroundColor: colors.background }]}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[Typography.h2, { color: colors.text }]}>Session Required</Text>
          <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
            Sign in with a demo account or register a workspace to continue.
          </Text>
          <PrimaryButton
            label="Go to Sign In"
            onPress={() => router.replace('/(auth)/login')}
            style={{ alignSelf: 'stretch', marginTop: 8 }}
          />
        </View>
      </View>
    );
  }

  const permitted = requireSuperAdmin
    ? activeRoleId === 'SUPER_ADMIN'
    : isRouteAllowedForRole(pathname, activeRoleId);

  if (!permitted) {
    const roleDef = ROLE_DEFINITIONS[activeRoleId];
    return (
      <View style={[styles.centerWrap, { backgroundColor: colors.background }]}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
          <View style={[styles.iconCircle, { backgroundColor: colors.dangerSoft }]}>
            <ShieldAlert size={28} color={colors.danger} />
          </View>
          <Text style={[Typography.h2, { color: colors.text, textAlign: 'center' }]}>
            Access Restricted by Role Guard
          </Text>
          <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
            Active role <Text style={{ fontWeight: '700', color: colors.text }}>{roleDef?.label}</Text> does not
            have authorization for <Text style={{ fontFamily: Typography.mono }}>{pathname}</Text>.
          </Text>
          <PrimaryButton
            label={`Return to ${roleDef?.shortLabel ?? 'My'} Workspace`}
            onPress={() => router.replace((roleDef?.homeRoute ?? '/(tenant)/dashboard') as any)}
            style={{ alignSelf: 'stretch', marginTop: 8 }}
          />
          {requireSuperAdmin ? (
            <SecondaryButton
              label="Switch to Super Admin Role"
              onPress={() => {
                switchRole('SUPER_ADMIN');
                router.replace('/(super-admin)/dashboard');
              }}
              style={{ alignSelf: 'stretch' }}
            />
          ) : null}
        </View>
      </View>
    );
  }

  return <>{children}</>;
}

export function PermissionGuard({
  allowed,
  fallback = null,
  children,
}: {
  allowed: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  return <>{allowed ? children : fallback}</>;
}

const styles = StyleSheet.create({
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    padding: 24,
    borderRadius: Radii.xl,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
