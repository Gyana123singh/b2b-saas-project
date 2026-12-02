import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useUiStore } from '@/stores/ui.store';
import { OtpResetSchema } from '@/schemas/validation';
import { Radii, Typography } from '@/theme/tokens';
import { PrimaryButton } from '@/components/ui/Buttons';
import { FormField } from '@/components/ui/Inputs';

type OtpValues = z.infer<typeof OtpResetSchema>;

export default function OtpVerificationScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const {
    control,
    handleSubmit,
    formState: { isValid },
  } = useForm<OtpValues>({
    resolver: zodResolver(OtpResetSchema),
    mode: 'onChange',
    defaultValues: { otp: '123456', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = () => {
    showToast('Password Updated (Simulated)', 'You can now sign in to your workspace.', 'success');
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/forgot-password'))}
            style={styles.backRow}
          >
            <ArrowLeft size={18} color={colors.text} />
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>Back</Text>
          </Pressable>

          <Text style={[Typography.h1, { color: colors.text }]}>Verify OTP & Reset</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Simulated verification for {email || 'your account'} (demo code: 123456).
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <FormField
              control={control}
              name="otp"
              label="6-Digit OTP Code *"
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={6}
            />
            <FormField
              control={control}
              name="newPassword"
              label="New Password *"
              placeholder="8+ chars, 1 uppercase, 1 number"
              secureTextEntry
              autoCapitalize="none"
            />
            <FormField
              control={control}
              name="confirmPassword"
              label="Confirm Password *"
              placeholder="Re-enter password"
              secureTextEntry
              autoCapitalize="none"
            />
            <PrimaryButton
              label="Verify & Reset Password"
              disabled={!isValid}
              leftIcon={<ShieldCheck size={18} color="#FFF" />}
              onPress={handleSubmit(onSubmit)}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 18, gap: 14 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 },
  card: { padding: 16, borderRadius: Radii.xl, borderWidth: 1, gap: 14 },
});
