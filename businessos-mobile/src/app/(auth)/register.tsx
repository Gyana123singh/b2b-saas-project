import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Globe,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { RegisterSchema } from '@/schemas/validation';
import { IndustryType } from '@/types/domain';
import { INDUSTRY_COLORS, Radii, Typography, getContrastTextColor, hexToRgba } from '@/theme/tokens';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { FormField, SearchBar } from '@/components/ui/Inputs';

type RegisterValues = z.infer<typeof RegisterSchema>;

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ['Too Weak', 'Weak', 'Fair', 'Strong', 'Enterprise Ready'];
  return { score, label: labels[score] };
}

export default function RegisterScreen() {
  const router = useRouter();
  const { colors, branding } = useAppTheme();
  const registerBusiness = useAuthStore((s) => s.registerBusiness);
  const showToast = useUiStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [indQuery, setIndQuery] = useState('');

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { isValid, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(RegisterSchema),
    mode: 'onChange',
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      businessName: '',
      industry: IndustryType.EDUCATION,
      password: '',
      confirmPassword: '',
    },
  });

  const selectedIndustry = watch('industry');
  const businessName = watch('businessName');
  const password = watch('password');

  const workspaceSlug = useMemo(() => {
    const clean = (businessName || 'your-business')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return clean || 'your-business';
  }, [businessName]);

  const strength = useMemo(() => getPasswordStrength(password || ''), [password]);

  const industries = useMemo(() => {
    return Object.values(IndustryType).filter((id) =>
      INDUSTRY_COLORS[id].label.toLowerCase().includes(indQuery.toLowerCase())
    );
  }, [indQuery]);

  const goNextStep = async () => {
    if (step === 1) {
      const ok = await trigger(['firstName', 'lastName', 'email', 'phone']);
      if (ok) setStep(2);
    } else if (step === 2) {
      const ok = await trigger(['businessName', 'industry']);
      if (ok) setStep(3);
    }
  };

  const onSubmit = (data: RegisterValues) => {
    registerBusiness({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      businessName: data.businessName,
      industry: data.industry,
    });
    showToast('Workspace Created (Demo)', `${data.businessName} provisioned locally`, 'success');
    router.replace('/(auth)/context-switcher');
  };

  const primaryContrast = getContrastTextColor(colors.primary);
  const activeIndMeta = INDUSTRY_COLORS[selectedIndustry];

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
              <Pressable onPress={() => router.replace('/(auth)/login')} style={styles.modeTab} accessibilityRole="button">
                <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>Sign In</Text>
              </Pressable>
              <View style={[styles.modeTabActive, { backgroundColor: colors.primary }]}>
                <Text style={[Typography.caption, { color: primaryContrast, fontWeight: '800' }]}>Sign Up</Text>
              </View>
            </View>
          </View>

          {/* Hero Banner */}
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: hexToRgba(colors.primary, 0.08),
                borderColor: hexToRgba(colors.primary, 0.22),
              },
            ]}
          >
            <View style={styles.trustRow}>
              <ShieldCheck size={14} color={colors.primary} />
              <Text style={[Typography.micro, { color: colors.primary, fontWeight: '800' }]}>
                STEP {step} OF 3 • ISOLATED WORKSPACE PROVISIONING
              </Text>
            </View>
            <Text style={[Typography.h1, { color: colors.text }]}>
              {branding?.enabled ? `Join ${branding.appName}` : 'Launch Your Workspace'}
            </Text>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Configure your owner profile, industry vertical template, and security credentials in under 60 seconds.
            </Text>

            {/* 3-Step Interactive Progress Bar */}
            <View style={styles.stepperRow}>
              {[
                { num: 1 as const, label: 'Founder' },
                { num: 2 as const, label: 'Workspace' },
                { num: 3 as const, label: 'Security' },
              ].map((item) => {
                const done = step > item.num;
                const current = step === item.num;
                return (
                  <Pressable
                    key={item.num}
                    onPress={() => {
                      if (item.num < step) setStep(item.num);
                    }}
                    style={[
                      styles.stepChip,
                      {
                        backgroundColor: current
                          ? colors.primary
                          : done
                          ? hexToRgba(colors.success, 0.16)
                          : colors.surface,
                        borderColor: current ? colors.primary : done ? colors.success : colors.border,
                      },
                    ]}
                  >
                    {done ? (
                      <CheckCircle2 size={14} color={colors.success} />
                    ) : (
                      <Text
                        style={[
                          Typography.micro,
                          { color: current ? primaryContrast : colors.textMuted, fontWeight: '800' },
                        ]}
                      >
                        {item.num}
                      </Text>
                    )}
                    <Text
                      style={[
                        Typography.caption,
                        {
                          color: current ? primaryContrast : done ? colors.success : colors.textSecondary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {step === 1 ? (
              <>
                <Text style={[Typography.h3, { color: colors.text }]}>1. Owner & Contact Details</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <FormField
                      control={control}
                      name="firstName"
                      label="First Name *"
                      placeholder="Alistair"
                      leftIcon={<User size={16} color={colors.textMuted} />}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <FormField control={control} name="lastName" label="Last Name *" placeholder="Vance" />
                  </View>
                </View>

                <FormField
                  control={control}
                  name="email"
                  label="Work Email *"
                  placeholder="owner@business.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon={<Mail size={16} color={colors.textMuted} />}
                />
                <FormField
                  control={control}
                  name="phone"
                  label="Phone Number *"
                  placeholder="+1 555-234-8900"
                  keyboardType="phone-pad"
                  leftIcon={<Phone size={16} color={colors.textMuted} />}
                />

                <PrimaryButton
                  label="Continue to Workspace & Industry"
                  rightIcon={<ArrowRight size={18} color={primaryContrast} />}
                  onPress={goNextStep}
                />
              </>
            ) : null}

            {step === 2 ? (
              <>
                <Text style={[Typography.h3, { color: colors.text }]}>2. Organization & Vertical Template</Text>
                <FormField
                  control={control}
                  name="businessName"
                  label="Business / Institution Name *"
                  placeholder="Beacon Academy"
                  leftIcon={<Building2 size={16} color={colors.textMuted} />}
                />

                {/* Live Subdomain Preview */}
                <View
                  style={[
                    styles.domainPreview,
                    { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  ]}
                >
                  <Globe size={15} color={activeIndMeta.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={[Typography.micro, { color: colors.textMuted, fontWeight: '700' }]}>
                      PROVISIONED WORKSPACE URL
                    </Text>
                    <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]} numberOfLines={1}>
                      https://{workspaceSlug}.businessos.app
                    </Text>
                  </View>
                </View>

                <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
                  Select Industry Vertical Template *
                </Text>
                <SearchBar value={indQuery} onChangeText={setIndQuery} placeholder="Filter industries..." />
                <View style={{ gap: 8 }}>
                  {industries.map((ind) => {
                    const meta = INDUSTRY_COLORS[ind];
                    const active = selectedIndustry === ind;
                    return (
                      <Pressable
                        key={ind}
                        onPress={() => setValue('industry', ind, { shouldValidate: true })}
                        style={[
                          styles.indRow,
                          {
                            backgroundColor: active ? hexToRgba(meta.accent, 0.1) : colors.surfaceSubtle,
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

                <View style={styles.navBtnRow}>
                  <SecondaryButton label="Back" onPress={() => setStep(1)} style={{ flex: 1 }} />
                  <PrimaryButton
                    label="Continue"
                    onPress={goNextStep}
                    rightIcon={<ArrowRight size={17} color={primaryContrast} />}
                    style={{ flex: 2 }}
                  />
                </View>
              </>
            ) : null}

            {step === 3 ? (
              <>
                <Text style={[Typography.h3, { color: colors.text }]}>3. Security & Launch</Text>

                <FormField
                  control={control}
                  name="password"
                  label="Password *"
                  placeholder="8+ chars, 1 uppercase, 1 number"
                  secureTextEntry
                  autoCapitalize="none"
                  leftIcon={<Lock size={16} color={colors.textMuted} />}
                />

                {/* 4-Bar Live Password Strength Meter */}
                <View style={{ gap: 6 }}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3, 4].map((bar) => {
                      const active = strength.score >= bar;
                      const barColor =
                        strength.score <= 1
                          ? colors.danger
                          : strength.score === 2
                          ? colors.warning
                          : colors.success;
                      return (
                        <View
                          key={bar}
                          style={[
                            styles.strengthBar,
                            { backgroundColor: active ? barColor : colors.border },
                          ]}
                        />
                      );
                    })}
                  </View>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                    Strength: <Text style={{ fontWeight: '700', color: colors.text }}>{strength.label}</Text> • Requires
                    8+ chars, uppercase & number
                  </Text>
                </View>

                <FormField
                  control={control}
                  name="confirmPassword"
                  label="Confirm Password *"
                  placeholder="Re-enter password"
                  secureTextEntry
                  autoCapitalize="none"
                  leftIcon={<Lock size={16} color={colors.textMuted} />}
                />

                {/* Provisioning Summary */}
                <View
                  style={[
                    styles.summaryBox,
                    {
                      backgroundColor: hexToRgba(activeIndMeta.accent, 0.08),
                      borderColor: hexToRgba(activeIndMeta.accent, 0.25),
                    },
                  ]}
                >
                  <Text style={[Typography.caption, { color: colors.text, fontWeight: '800' }]}>
                    Ready to Provision
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                    • Workspace: {businessName || 'New Organization'} ({activeIndMeta.label})
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                    • Domain: https://{workspaceSlug}.businessos.app • HQ Branch (HQ-01)
                  </Text>
                </View>

                <View style={styles.navBtnRow}>
                  <SecondaryButton label="Back" onPress={() => setStep(2)} style={{ flex: 1 }} />
                  <PrimaryButton
                    label="Launch Workspace"
                    disabled={!isValid}
                    loading={isSubmitting}
                    leftIcon={<Building2 size={18} color={primaryContrast} />}
                    onPress={handleSubmit(onSubmit)}
                    style={{ flex: 2 }}
                  />
                </View>
              </>
            ) : null}

            <Pressable onPress={() => router.replace('/(auth)/login')} style={{ alignSelf: 'center', paddingTop: 4 }}>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                Already have an account?{' '}
                <Text style={{ color: colors.primary, fontWeight: '800' }}>Sign In →</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 18, paddingBottom: 40, gap: 14 },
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
  trustRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  stepperRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  stepChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  card: { padding: 16, borderRadius: Radii.xl, borderWidth: 1, gap: 12 },
  domainPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  indRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: Radii.md, borderWidth: 1 },
  swatch: { width: 12, height: 28, borderRadius: 4 },
  navBtnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  strengthBars: { flexDirection: 'row', gap: 6 },
  strengthBar: { flex: 1, height: 5, borderRadius: 999 },
  summaryBox: { padding: 12, borderRadius: Radii.md, borderWidth: 1, gap: 4 },
});
