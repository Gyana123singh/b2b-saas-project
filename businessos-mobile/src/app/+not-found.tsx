import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Compass } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { ROLE_DEFINITIONS } from '@/config/roles';
import { Radii, Typography } from '@/theme/tokens';
import { PrimaryButton } from '@/components/ui/Buttons';

export default function NotFoundScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);

  const destination = isAuthenticated
    ? ROLE_DEFINITIONS[activeRoleId]?.homeRoute ?? '/(tenant)/dashboard'
    : '/(auth)/welcome';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
          <Compass size={32} color={colors.primary} />
        </View>
        <Text style={[Typography.h2, { color: colors.text }]}>Screen Not Found</Text>
        <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
          This BusinessOS route does not exist or has moved within your active workspace.
        </Text>
        <PrimaryButton
          label="Return to Active Workspace"
          onPress={() => router.replace(destination as any)}
          style={{ alignSelf: 'stretch', marginTop: 8 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 380, padding: 24, borderRadius: Radii.xl, borderWidth: 1, alignItems: 'center', gap: 10 },
  iconBox: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
