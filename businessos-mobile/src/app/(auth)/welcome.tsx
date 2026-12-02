import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { ArrowRight, Building2, Layers, ShieldAlert, Sparkles } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Radii, Shadows, Typography } from '@/theme/tokens';
import { IndustryRoleId, IndustryType } from '@/types/domain';
import { ROLE_DEFINITIONS } from '@/config/roles';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';

const QUICK_LAUNCH_ROLES: { roleId: IndustryRoleId; tag: string }[] = [
  { roleId: 'EDU_OWNER', tag: 'Education Owner' },
  { roleId: 'EDU_TEACHER', tag: 'Subject Teacher' },
  { roleId: 'MED_DOCTOR', tag: 'Physician / Doctor' },
  { roleId: 'RE_AGENT', tag: 'Real Estate Agent' },
  { roleId: 'RW_CASHIER', tag: 'POS Cashier' },
  { roleId: 'RH_CHEF', tag: 'Kitchen KDS Chef' },
  { roleId: 'SA_CREATIVE', tag: 'Agency Creative' },
  { roleId: 'SUPER_ADMIN', tag: 'Super Admin Plane' },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors, branding } = useAppTheme();
  const loginDemoAccount = useAuthStore((s) => s.loginDemoAccount);
  const showToast = useUiStore((s) => s.showToast);

  const handleQuickLaunch = (roleId: IndustryRoleId) => {
    loginDemoAccount(roleId);
    const def = ROLE_DEFINITIONS[roleId];
    showToast('Demo Session Active', def.label, 'success');
    router.replace(def.homeRoute as any);
  };

  const useCustom = Boolean(branding?.enabled);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.heroHeader}>
          <View style={[styles.logoBox, { backgroundColor: colors.primary, overflow: 'hidden' }]}>
            {useCustom && branding?.logoUri ? (
              <Image source={{ uri: branding.logoUri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            ) : (
              <Text style={[styles.logoText, { color: colors.primaryText }]}>
                {useCustom ? branding?.appName.slice(0, 1).toUpperCase() || 'B' : 'B'}
              </Text>
            )}
          </View>
          <StatusBadge
            label={
              useCustom && branding?.customDomain
                ? branding.customDomain
                : 'Mobile v1.0 • 6 Verticals • 34 Roles'
            }
            tone="primary"
          />
          <Text style={[Typography.h1, { color: colors.text, marginTop: 8 }]}>
            {useCustom ? branding?.welcomeHeadline : 'One Platform. Every Business. Configured Your Way.'}
          </Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            {useCustom
              ? branding?.welcomeDescription
              : 'Modular enterprise SaaS mobile workspace across Education, Healthcare, Real Estate, Retail POS, Hospitality & Service Agencies.'}
          </Text>
        </View>

        <SimulatedBanner text="Offline-ready Demo Edition: All actions run locally via Zustand & AsyncStorage without backend APIs." />

        <View style={styles.ctaGroup}>
          <PrimaryButton
            label="Sign In or Pick Any of 34 Demo Roles"
            rightIcon={<ArrowRight size={18} color="#FFF" />}
            onPress={() => router.push('/(auth)/login')}
          />
          <SecondaryButton
            label="Create New Business Workspace"
            leftIcon={<Building2 size={18} color={colors.text} />}
            onPress={() => router.push('/(auth)/register')}
          />
        </View>

        <View style={{ gap: 10 }}>
          <View style={styles.sectionHeader}>
            <Sparkles size={16} color={colors.primary} />
            <Text style={[Typography.h3, { color: colors.text }]}>Instant 1-Tap Role Preview</Text>
          </View>

          <View style={styles.quickGrid}>
            {QUICK_LAUNCH_ROLES.map((item) => {
              const def = ROLE_DEFINITIONS[item.roleId];
              const accent =
                def.industry === 'PLATFORM'
                  ? INDUSTRY_COLORS.SUPER_ADMIN.accent
                  : INDUSTRY_COLORS[def.industry as IndustryType].accent;

              return (
                <Pressable
                  key={item.roleId}
                  onPress={() => handleQuickLaunch(item.roleId)}
                  style={({ pressed }) => [
                    styles.quickCard,
                    {
                      backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
                      borderColor: colors.border,
                    },
                    Shadows.card,
                  ]}
                >
                  <View style={[styles.colorStripe, { backgroundColor: accent }]} />
                  <Text style={[Typography.bodyMedium, { color: colors.text }]} numberOfLines={1}>
                    {item.tag}
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                    {def.subtitle}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.pillarsBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.pillarRow}>
            <Layers size={18} color={colors.primary} />
            <Text style={[Typography.bodyMedium, { color: colors.text, flex: 1 }]}>
              Dynamic Role-Based Navigation & Access Guard
            </Text>
          </View>
          <View style={styles.pillarRow}>
            <ShieldAlert size={18} color={colors.primary} />
            <Text style={[Typography.bodyMedium, { color: colors.text, flex: 1 }]}>
              Complete 19-Module Super Admin Control Plane
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40, gap: 18 },
  heroHeader: { gap: 8, paddingTop: 10 },
  logoBox: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  logoText: { color: '#FFFFFF', fontSize: 26, fontWeight: '800' },
  ctaGroup: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickCard: {
    width: '48%',
    flexGrow: 1,
    padding: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 6,
  },
  colorStripe: { width: 28, height: 5, borderRadius: 3 },
  pillarsBox: { padding: 14, borderRadius: Radii.lg, borderWidth: 1, gap: 10 },
  pillarRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
