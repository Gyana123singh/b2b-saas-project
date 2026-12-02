import React, { useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { BranchSchema } from '@/schemas/validation';
import { useAuthStore } from '@/stores/auth.store';
import { useThemeStore } from '@/stores/theme.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, ThemeMode, Typography } from '@/theme/tokens';

const OrgProfileSchema = z.object({
  name: z.string().trim().min(2, 'Organization name required'),
  currency: z.string().trim().min(3, 'ISO currency required').max(5),
  timezone: z.string().trim().min(2, 'Timezone required'),
  website: z.string().optional(),
});

type OrgValues = z.infer<typeof OrgProfileSchema>;
type BranchValues = z.infer<typeof BranchSchema>;

export default function TenantSettingsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const branches = useAuthStore((s) => s.branches);
  const activeBranchId = useAuthStore((s) => s.activeBranchId);
  const updateTenantProfile = useAuthStore((s) => s.updateTenantProfile);
  const addBranch = useAuthStore((s) => s.addBranch);
  const switchBranch = useAuthStore((s) => s.switchBranch);
  const resetDemoWorkspace = useAuthStore((s) => s.resetDemoWorkspace);

  const mode = useThemeStore((s) => s.mode);
  const reducedMotion = useThemeStore((s) => s.reducedMotion);
  const setMode = useThemeStore((s) => s.setMode);
  const setReducedMotion = useThemeStore((s) => s.setReducedMotion);
  const showToast = useUiStore((s) => s.showToast);
  const openConfirm = useUiStore((s) => s.openConfirm);

  const [branchSheetOpen, setBranchSheetOpen] = useState(false);

  const tenant = useMemo(
    () => tenants.find((t) => t.id === activeTenantId) ?? tenants[0],
    [tenants, activeTenantId],
  );
  const tenantBranches = useMemo(
    () => branches.filter((b) => b.tenantId === tenant.id),
    [branches, tenant.id],
  );

  const orgForm = useForm<OrgValues>({
    resolver: zodResolver(OrgProfileSchema),
    defaultValues: {
      name: tenant.name,
      currency: tenant.currency,
      timezone: tenant.timezone,
      website: tenant.website ?? '',
    },
  });

  const branchForm = useForm<BranchValues>({
    resolver: zodResolver(BranchSchema),
    defaultValues: { name: '', code: '', city: '', address: '', phone: '' },
  });

  const onSaveOrg = orgForm.handleSubmit((vals) => {
    updateTenantProfile(vals);
    showToast('Workspace Profile Saved', `${vals.name} preferences updated locally.`, 'success');
  });

  const onCreateBranch = branchForm.handleSubmit((vals) => {
    addBranch(vals);
    showToast('Branch Created', `${vals.name} (${vals.code}) added to organization.`, 'success');
    branchForm.reset();
    setBranchSheetOpen(false);
  });

  return (
    <ScreenShell title="Workspace Settings" subtitle="Organization Profile, Branches & Theme Preferences" showBack>
      <SimulatedBanner text="Changes Persist Locally to Device AsyncStorage" />

      <DataCard style={{ borderLeftWidth: 4, borderLeftColor: colors.primary, gap: Spacing.sm }}>
        <Text style={[Typography.h3, { color: colors.text }]}>White-Label Branding & Custom Domain</Text>
        <Text style={[Typography.caption, { color: colors.textSecondary }]}>
          Customize this workspace&apos;s app name, logo, portal domain ({tenant.customDomain || 'portal.company.com'}), theme colors, and business terminology.
        </Text>
        <PrimaryButton
          label="Open White-Label Studio"
          leftIcon="Sliders"
          onPress={() => router.push('/(tenant)/branding' as never)}
        />
      </DataCard>

      <DataCard style={{ gap: Spacing.md }}>
        <Text style={[Typography.h3, { color: colors.text }]}>Organization Profile</Text>
        <FormField control={orgForm.control} name="name" label="Organization Name" />
        <View style={styles.splitRow}>
          <View style={{ flex: 1 }}>
            <FormField control={orgForm.control} name="currency" label="Currency" autoCapitalize="characters" />
          </View>
          <View style={{ flex: 1 }}>
            <FormField control={orgForm.control} name="timezone" label="Timezone" />
          </View>
        </View>
        <FormField control={orgForm.control} name="website" label="Website (Optional)" autoCapitalize="none" />
        <PrimaryButton label="Save Workspace Profile" leftIcon="Check" onPress={onSaveOrg} />
      </DataCard>

      <DataCard style={{ gap: Spacing.sm }}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[Typography.h3, { color: colors.text }]}>Branches & Locations ({tenantBranches.length})</Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>Tap a branch to make it active</Text>
          </View>
          <SecondaryButton label="+ Add" compact onPress={() => setBranchSheetOpen(true)} />
        </View>

        {tenantBranches.map((br) => {
          const isCurrent = br.id === activeBranchId;
          return (
            <ListItem
              key={br.id}
              title={br.name}
              subtitle={`${br.city} • ${br.code} • ${br.phone}`}
              badge={isCurrent ? 'ACTIVE' : br.isMainBranch ? 'HQ' : 'BRANCH'}
              badgeTone={isCurrent ? 'success' : 'neutral'}
              onPress={() => {
                switchBranch(br.id);
                showToast('Active Branch Switched', `Switched context to ${br.name}.`, 'info');
              }}
            />
          );
        })}
      </DataCard>

      <DataCard style={{ gap: Spacing.md }}>
        <Text style={[Typography.h3, { color: colors.text }]}>Appearance & Accessibility</Text>
        <SegmentedControl
          options={[
            { key: 'light', label: 'Light' },
            { key: 'dark', label: 'Dark' },
            { key: 'system', label: 'System' },
          ]}
          value={mode}
          onChange={(v) => setMode(v as ThemeMode)}
        />
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>Reduced Motion</Text>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>Minimize spring animations across controls</Text>
          </View>
          <Switch
            value={reducedMotion}
            onValueChange={setReducedMotion}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>
      </DataCard>

      <SecondaryButton
        label="Reset Demo Workspace to Initial Seed"
        leftIcon="RotateCcw"
        onPress={() => {
          openConfirm({
            title: 'Reset Local Demo Data?',
            message: 'Restores default demo tenants, branches and profiles.',
            destructive: true,
            confirmLabel: 'Reset Demo',
            onConfirm: () => {
              resetDemoWorkspace();
              showToast('Demo Restored', 'Initial BusinessOS workspace seed restored.', 'success');
            },
          });
        }}
      />

      <BottomSheet visible={branchSheetOpen} title="Add Organization Branch" onClose={() => setBranchSheetOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={branchForm.control} name="name" label="Branch Name" placeholder="e.g. North Innovation Wing" />
          <FormField control={branchForm.control} name="code" label="Branch Code" placeholder="e.g. BR-NORTH" autoCapitalize="characters" />
          <FormField control={branchForm.control} name="city" label="City" />
          <FormField control={branchForm.control} name="address" label="Street Address" />
          <FormField control={branchForm.control} name="phone" label="Phone" keyboardType="phone-pad" />
          <PrimaryButton label="Create Branch" leftIcon="Check" onPress={onCreateBranch} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  splitRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
