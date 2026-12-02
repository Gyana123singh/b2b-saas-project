import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Image } from 'expo-image';
import {
  ArrowLeft,
  Fingerprint,
  Globe,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { LoginSchema } from '@/schemas/validation';
import { DEMO_ACCOUNTS } from '@/mocks/tenants';
import { ROLE_DEFINITIONS } from '@/config/roles';
import { IndustryRoleId, IndustryType } from '@/types/domain';
import { INDUSTRY_COLORS, Radii, Typography, getContrastTextColor, hexToRgba } from '@/theme/tokens';
import { PrimaryButton } from '@/components/ui/Buttons';
import { FormField, SearchBar } from '@/components/ui/Inputs';
import { StatusBadge } from '@/components/ui/Badges';
import { TabBar } from '@/components/ui/Sheets';

type LoginValues = z.infer<typeof LoginSchema>;

export default function LoginScreen() {
  const router = useRouter();
  const { colors, branding } = useAppTheme();
  const loginWithCredentials = useAuthStore((s) => s.loginWithCredentials);
  const loginDemoAccount = useAuthStore((s) => s.loginDemoAccount);
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const switchTenantByDomain = useAuthStore((s) => s.switchTenantByDomain);
  const showToast = useUiStore((s) => s.showToast);

  const [submitting, setSubmitting] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [filterGroup, setFilterGroup] = useState<string>('ALL');
  const [demoQuery, setDemoQuery] = useState('');

  const {
    control,
    handleSubmit,
    setValue,
    formState: { isValid },
  } = useForm<LoginValues>({
    resolver: zodResolver(LoginSchema),
    mode: 'onChange',
    defaultValues: {
      email: 'director@beaconacademy.edu',
      password: 'Password123',
    },
  });

  const filteredDemos = useMemo(() => {
    return DEMO_ACCOUNTS.filter((acc) => {
      const def = ROLE_DEFINITIONS[acc.roleId];
      const matchesGroup =
        filterGroup === 'ALL' ||
        (filterGroup === 'PLATFORM' && acc.roleId === 'SUPER_ADMIN') ||
        def.industry === filterGroup;
      const matchesQuery =
        !demoQuery.trim() ||
        acc.label.toLowerCase().includes(demoQuery.toLowerCase()) ||
        acc.email.toLowerCase().includes(demoQuery.toLowerCase()) ||
        acc.roleId.toLowerCase().includes(demoQuery.toLowerCase());
      return matchesGroup && matchesQuery;
    });
  }, [filterGroup, demoQuery]);

  const onSubmit = (data: LoginValues) => {
    setSubmitting(true);
    setAuthError(null);
    setTimeout(() => {
      const res = loginWithCredentials(data.email, data.password);
      setSubmitting(false);
      if (!res.ok || !res.roleId) {
        setAuthError(res.error ?? 'Authentication failed');
        return;
      }
      showToast('Signed In (Demo Mode)', ROLE_DEFINITIONS[res.roleId].label, 'success');
      router.replace('/(auth)/context-switcher');
    }, 300);
  };

  const handleQuickDemo = (roleId: IndustryRoleId) => {
    const acc = DEMO_ACCOUNTS.find((a) => a.roleId === roleId);
    if (!acc) return;
    setValue('email', acc.email, { shouldValidate: true });
    setValue('password', acc.password, { shouldValidate: true });
    loginDemoAccount(roleId);
    showToast('Demo Account Loaded', `${acc.label}`, 'success');
    router.replace(ROLE_DEFINITIONS[roleId].homeRoute as any);
  };

  const handleSimulatedSso = (provider: string) => {
    const targetRole: IndustryRoleId = 'EDU_OWNER';
    const acc = DEMO_ACCOUNTS.find((a) => a.roleId === targetRole);
    if (!acc) return;
    setValue('email', acc.email, { shouldValidate: true });
    setValue('password', acc.password, { shouldValidate: true });
    showToast(`${provider} SSO (Simulated)`, `Credentials staged for ${acc.email}`, 'info');
  };

  const brandName = branding?.enabled ? branding.appName : 'BusinessOS';
  const primaryContrast = getContrastTextColor(colors.primary);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Navigation + Auth Mode Switcher */}
          <View style={styles.topNavRow}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'))}
              style={styles.backRow}
              accessibilityRole="button"
            >
              <ArrowLeft size={18} color={colors.text} />
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>Back</Text>
            </Pressable>

            <View style={[styles.modePill, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <View style={[styles.modeTabActive, { backgroundColor: colors.primary }]}>
                <Text style={[Typography.caption, { color: primaryContrast, fontWeight: '800' }]}>Sign In</Text>
              </View>
              <Pressable
                onPress={() => router.replace('/(auth)/register')}
                style={styles.modeTab}
                accessibilityRole="button"
              >
                <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                  Sign Up
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Branded Hero Header Card */}
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: hexToRgba(colors.primary, 0.08),
                borderColor: hexToRgba(colors.primary, 0.22),
              },
            ]}
          >
            <View style={styles.heroHeaderRow}>
              <View style={[styles.brandTile, { backgroundColor: colors.primary }]}>
                {branding?.enabled && branding.logoUri ? (
                  <Image source={{ uri: branding.logoUri }} style={styles.brandImg} contentFit="cover" />
                ) : (
                  <Text style={[Typography.h2, { color: primaryContrast, fontWeight: '900' }]}>
                    {brandName.slice(0, 1).toUpperCase()}
                  </Text>
                )}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.trustRow}>
                  <ShieldCheck size={13} color={colors.primary} />
                  <Text style={[Typography.micro, { color: colors.primary, fontWeight: '800' }]}>
                    ZERO-TRUST TENANT PORTAL • DEMO
                  </Text>
                </View>
                <Text style={[Typography.h1, { color: colors.text }]}>Welcome back</Text>
              </View>
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              {branding?.enabled
                ? branding.welcomeDescription
                : `Sign in to ${brandName} with your work credentials, simulated SSO, or any of 34 demo roles.`}
            </Text>
          </View>

          {/* White-Label Client Domain Switcher */}
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Globe size={13} color={colors.textMuted} />
              <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
                CLIENT WHITE-LABEL DOMAIN
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {tenants
                .filter((t) => t.customDomain)
                .map((t) => {
                  const selected = t.id === activeTenantId;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => {
                        if (t.customDomain) {
                          switchTenantByDomain(t.customDomain);
                          showToast('Client Domain Active', `${t.customDomain} (${t.name})`, 'info');
                        }
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 999,
                        borderWidth: 1,
                        backgroundColor: selected ? colors.primary : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      }}
                    >
                      <Text
                        style={[
                          Typography.caption,
                          { color: selected ? primaryContrast : colors.textSecondary, fontWeight: '700' },
                        ]}
                      >
                        {t.customDomain}
                      </Text>
                    </Pressable>
                  );
                })}
            </ScrollView>
          </View>

          {/* Elevated Form Card */}
          <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <FormField
              control={control}
              name="email"
              label="Work Email"
              placeholder="name@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Mail size={16} color={colors.textMuted} />}
            />
            <FormField
              control={control}
              name="password"
              label="Password"
              placeholder="Minimum 6 characters"
              secureTextEntry
              autoCapitalize="none"
              leftIcon={<Lock size={16} color={colors.textMuted} />}
            />

            {authError ? (
              <View style={[styles.errorBanner, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
                <Text style={[Typography.caption, { color: colors.danger, fontWeight: '700' }]}>{authError}</Text>
              </View>
            ) : null}

            <View style={styles.optionsRow}>
              <View style={styles.rememberRow}>
                <Switch
                  value={rememberSession}
                  onValueChange={setRememberSession}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>Keep signed in</Text>
              </View>
              <Pressable onPress={() => router.push('/(auth)/forgot-password')} style={{ paddingVertical: 4 }}>
                <Text style={[Typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                  Forgot Password?
                </Text>
              </Pressable>
            </View>

            <PrimaryButton
              label={`Sign In to ${brandName}`}
              loading={submitting}
              disabled={!isValid}
              leftIcon={<LogIn size={18} color={primaryContrast} />}
              onPress={handleSubmit(onSubmit)}
            />

            {/* Divider + Enterprise SSO / Passkey Shortcuts */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <Text style={[Typography.micro, { color: colors.textMuted, fontWeight: '700' }]}>
                OR CONTINUE WITH (SIMULATED)
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </View>

            <View style={styles.ssoRow}>
              <Pressable
                onPress={() => handleSimulatedSso('Google Workspace')}
                style={[styles.ssoBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
              >
                <Sparkles size={15} color={colors.primary} />
                <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Google</Text>
              </Pressable>
              <Pressable
                onPress={() => handleSimulatedSso('SAML SSO')}
                style={[styles.ssoBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
              >
                <ShieldCheck size={15} color={colors.primary} />
                <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>SAML SSO</Text>
              </Pressable>
              <Pressable
                onPress={() => handleQuickDemo('EDU_OWNER')}
                style={[styles.ssoBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
              >
                <Fingerprint size={15} color={colors.primary} />
                <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Passkey</Text>
              </Pressable>
            </View>

            <Pressable onPress={() => router.push('/(auth)/register')} style={{ alignSelf: 'center', paddingTop: 4 }}>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                New to {brandName}?{' '}
                <Text style={{ color: colors.primary, fontWeight: '800' }}>Create Workspace →</Text>
              </Text>
            </Pressable>
          </View>

          {/* 34-ROLE DEMO ACCOUNT PICKER */}
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <KeyRound size={16} color={colors.primary} />
              <Text style={[Typography.h3, { color: colors.text }]}>
                Instant 1-Tap Role Access ({filteredDemos.length} / 34)
              </Text>
            </View>

            <SearchBar
              value={demoQuery}
              onChangeText={setDemoQuery}
              placeholder="Search role, email or persona..."
            />

            <TabBar
              activeKey={filterGroup}
              onChange={setFilterGroup}
              tabs={[
                { key: 'ALL', label: 'All (34)' },
                { key: 'PLATFORM', label: 'Super Admin' },
                { key: IndustryType.EDUCATION, label: 'Education (8)' },
                { key: IndustryType.HEALTHCARE, label: 'Healthcare (5)' },
                { key: IndustryType.REAL_ESTATE, label: 'Real Estate (5)' },
                { key: IndustryType.RETAIL_WHOLESALE, label: 'Retail (5)' },
                { key: IndustryType.RESTAURANT_HOTEL, label: 'Hospitality (5)' },
                { key: IndustryType.SERVICE_AGENCY, label: 'Agency (5)' },
              ]}
            />

            <View style={{ gap: 8 }}>
              {filteredDemos.map((acc) => {
                const def = ROLE_DEFINITIONS[acc.roleId];
                const accent =
                  acc.roleId === 'SUPER_ADMIN'
                    ? INDUSTRY_COLORS.SUPER_ADMIN.accent
                    : INDUSTRY_COLORS[acc.industry].accent;
                return (
                  <Pressable
                    key={acc.id}
                    onPress={() => handleQuickDemo(acc.roleId)}
                    style={({ pressed }) => [
                      styles.demoRow,
                      {
                        backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.demoBar, { backgroundColor: accent }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[Typography.bodyMedium, { color: colors.text }]}>{acc.label}</Text>
                      <Text style={[Typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                        {acc.user.firstName} {acc.user.lastName} • {acc.email}
                      </Text>
                    </View>
                    <StatusBadge label={def.badge} tone="primary" showIcon={false} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 18, paddingBottom: 40, gap: 16 },
  topNavRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  modeTabActive: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  modeTab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  heroCard: { padding: 16, borderRadius: Radii.xl, borderWidth: 1, gap: 10 },
  heroHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandTile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  brandImg: { width: 48, height: 48 },
  trustRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  formCard: { padding: 16, borderRadius: Radii.xl, borderWidth: 1, gap: 12 },
  errorBanner: { padding: 10, borderRadius: Radii.md, borderWidth: 1 },
  optionsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 },
  dividerLine: { flex: 1, height: 1 },
  ssoRow: { flexDirection: 'row', gap: 8 },
  ssoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  demoBar: { width: 5, height: 34, borderRadius: 3 },
});
