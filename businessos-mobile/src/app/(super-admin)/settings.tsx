import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useThemeStore } from '@/stores/theme.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, ThemeMode, Typography } from '@/theme/tokens';

const PlatformSettingsSchema = z.object({
  brandName: z.string().trim().min(2, 'Brand name required'),
  supportEmail: z.string().trim().email('Valid support email required'),
  sessionTimeoutMins: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 5 && Number(v) <= 1440, 'Enter 5–1440 mins'),
});

type SettingsForm = z.infer<typeof PlatformSettingsSchema>;

export default function SuperAdminSettingsScreen() {
  const { colors, industryColor } = useAppTheme(true);
  const saSettings = usePlatformStore((s) => s.saSettings);
  const updateSaSettings = usePlatformStore((s) => s.updateSaSettings);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const resetDemoWorkspace = useAuthStore((s) => s.resetDemoWorkspace);
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const showToast = useUiStore((s) => s.showToast);
  const openConfirm = useUiStore((s) => s.openConfirm);

  const [mfaEnforced, setMfaEnforced] = useState(saSettings.mfaEnforced);

  const { control, handleSubmit } = useForm<SettingsForm>({
    resolver: zodResolver(PlatformSettingsSchema),
    defaultValues: {
      brandName: saSettings.brandName,
      supportEmail: saSettings.supportEmail,
      sessionTimeoutMins: String(saSettings.sessionTimeoutMins),
    },
  });

  const onSave = handleSubmit((vals) => {
    updateSaSettings({
      brandName: vals.brandName,
      supportEmail: vals.supportEmail,
      mfaEnforced,
      sessionTimeoutMins: Number(vals.sessionTimeoutMins),
    });
    appendAuditLog('PLATFORM_SETTINGS_UPDATED', 'Global Governance', `MFA=${mfaEnforced}, Timeout=${vals.sessionTimeoutMins}m`);
    showToast('Platform Settings Saved', 'Updated branding & session policies locally.', 'success');
  });

  return (
    <ScreenShell
      title="Platform System Settings"
      subtitle="White-Label Identity, MFA Policy & Cache Controls"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="System Preferences & Local Cache Tools" />

      <DataCard style={{ gap: Spacing.md }}>
        <Text style={[Typography.h3, { color: colors.text }]}>Platform Identity & Auth Policy</Text>
        <FormField control={control} name="brandName" label="Platform Brand Name" />
        <FormField control={control} name="supportEmail" label="Governance Support Email" keyboardType="email-address" />
        <FormField control={control} name="sessionTimeoutMins" label="Idle Session Timeout (Minutes)" keyboardType="numeric" />

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>Enforce Hardware MFA / OTP</Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>Require 2FA on owner & super admin roles</Text>
          </View>
          <Switch
            value={mfaEnforced}
            onValueChange={setMfaEnforced}
            trackColor={{ false: colors.border, true: industryColor.accent }}
          />
        </View>

        <PrimaryButton label="Save Global Settings" leftIcon="Check" onPress={onSave} />
      </DataCard>

      <DataCard style={{ gap: Spacing.sm }}>
        <Text style={[Typography.h3, { color: colors.text }]}>Appearance Mode</Text>
        <SegmentedControl
          options={[
            { key: 'light', label: 'Light' },
            { key: 'dark', label: 'Dark' },
            { key: 'system', label: 'System' },
          ]}
          value={mode}
          onChange={(v) => setMode(v as ThemeMode)}
        />
      </DataCard>

      <DataCard style={{ gap: Spacing.sm }}>
        <Text style={[Typography.h3, { color: colors.text }]}>Maintenance & Demo Reset</Text>
        <SecondaryButton
          label="Purge Simulated Redis Edge Cache"
          leftIcon="RefreshCw"
          onPress={() => {
            appendAuditLog('REDIS_CACHE_PURGED', 'Global Cluster', 'Simulated cache invalidation completed.');
            showToast('Edge Cache Purged', 'All simulated tenant caches warmed cleanly.', 'info');
          }}
        />
        <SecondaryButton
          label="Reset All Demo Data to Factory Seed"
          leftIcon="RotateCcw"
          onPress={() => {
            openConfirm({
              title: 'Reset Demo Tenants?',
              message: 'Restores default demo tenants, branches and profiles cleanly.',
              destructive: true,
              confirmLabel: 'Reset Demo',
              onConfirm: () => {
                resetDemoWorkspace();
                showToast('Demo Reset Complete', 'Factory demo tenants restored.', 'success');
              },
            });
          }}
        />
      </DataCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
