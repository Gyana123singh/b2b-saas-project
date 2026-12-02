import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, MailCheck } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useUiStore } from '@/stores/ui.store';
import { ForgotPasswordSchema } from '@/schemas/validation';
import { Radii, Typography } from '@/theme/tokens';
import { PrimaryButton } from '@/components/ui/Buttons';
import { FormField } from '@/components/ui/Inputs';

type ForgotValues = z.infer<typeof ForgotPasswordSchema>;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const {
    control,
    handleSubmit,
    formState: { isValid },
  } = useForm<ForgotValues>({
    resolver: zodResolver(ForgotPasswordSchema),
    mode: 'onChange',
    defaultValues: { email: 'director@beaconacademy.edu' },
  });

  const onSubmit = (data: ForgotValues) => {
    showToast('Simulated OTP Dispatched', `Use demo code 123456 for ${data.email}`, 'info');
    router.push({ pathname: '/(auth)/otp-verification', params: { email: data.email } });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))}
            style={styles.backRow}
          >
            <ArrowLeft size={18} color={colors.text} />
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>Back</Text>
          </Pressable>

          <Text style={[Typography.h1, { color: colors.text }]}>Reset Password</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Enter your work email to receive a simulated 6-digit verification code.
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <FormField
              control={control}
              name="email"
              label="Work Email *"
              placeholder="name@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <PrimaryButton
              label="Send Verification Code"
              disabled={!isValid}
              leftIcon={<MailCheck size={18} color="#FFF" />}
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
