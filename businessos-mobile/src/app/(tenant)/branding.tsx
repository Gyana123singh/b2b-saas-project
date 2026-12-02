import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Image } from 'expo-image';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, ImagePickerField } from '@/components/ui/Inputs';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { WhiteLabelBrandingSchema } from '@/schemas/validation';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';
import { getContrastTextColor, getRelativeLuminance, Spacing, Typography } from '@/theme/tokens';
import { ITenant } from '@/types/domain';
import { MOBILE_BRAND_PRESETS, resolveMobileBranding, resolveMobileEntitlements } from '@/utils/branding';

type BrandingFormValues = z.infer<typeof WhiteLabelBrandingSchema>;

function BrandingFormEditor({ tenant }: { tenant: ITenant }) {
  const { colors } = useAppTheme();
  const plans = useAuthStore((s) => s.plans);
  const updateTenantBranding = useAuthStore((s) => s.updateTenantBranding);
  const verifyCustomDomain = useAuthStore((s) => s.verifyCustomDomain);
  const resetTenantBranding = useAuthStore((s) => s.resetTenantBranding);
  const showToast = useUiStore((s) => s.showToast);

  const initialBranding = resolveMobileBranding(tenant);
  const entitlements = resolveMobileEntitlements(tenant, plans);
  const canCustomDomain = entitlements.featureFlags.customDomainEnabled;
  const canHideBadge = entitlements.featureFlags.hidePlatformBadgeAllowed;
  const [logoUri, setLogoUri] = useState<string | undefined>(initialBranding.logoUri);
  const [pickedPrimary, setPickedPrimary] = useState(initialBranding.primaryColor);
  const [pickedAppName, setPickedAppName] = useState(initialBranding.appName);

  const { control, handleSubmit, reset, setValue, getValues } = useForm<BrandingFormValues>({
    resolver: zodResolver(WhiteLabelBrandingSchema),
    defaultValues: {
      enabled: initialBranding.enabled,
      appName: initialBranding.appName,
      tagline: initialBranding.tagline,
      customDomain: initialBranding.customDomain,
      primaryColor: initialBranding.primaryColor,
      secondaryColor: initialBranding.secondaryColor,
      welcomeHeadline: initialBranding.welcomeHeadline,
      welcomeDescription: initialBranding.welcomeDescription,
      supportEmail: initialBranding.supportEmail,
      footerText: initialBranding.footerText,
      customerLabel: initialBranding.terminology.customerLabel,
      staffLabel: initialBranding.terminology.staffLabel,
      workspaceLabel: initialBranding.terminology.workspaceLabel,
      hidePlatformBadge: Boolean(initialBranding.hidePlatformBadge),
    },
  });

  const onSave = handleSubmit((vals) => {
    setPickedAppName(vals.appName);
    setPickedPrimary(vals.primaryColor);
    updateTenantBranding({
      enabled: vals.enabled,
      appName: vals.appName,
      tagline: vals.tagline,
      customDomain: canCustomDomain ? vals.customDomain : initialBranding.customDomain,
      logoUri,
      primaryColor: vals.primaryColor,
      secondaryColor: vals.secondaryColor,
      welcomeHeadline: vals.welcomeHeadline,
      welcomeDescription: vals.welcomeDescription,
      supportEmail: vals.supportEmail,
      footerText: vals.footerText,
      terminology: {
        customerLabel: vals.customerLabel,
        staffLabel: vals.staffLabel,
        workspaceLabel: vals.workspaceLabel,
      },
      hidePlatformBadge: canHideBadge ? vals.hidePlatformBadge : false,
    });
    showToast('White-Label Branding Applied', `${vals.appName} theme & content updated live.`, 'success');
  });

  const handleVerifyDomain = () => {
    if (!canCustomDomain) {
      showToast('Plan Upgrade Required', `Custom domains are disabled on ${entitlements.planName}.`, 'warning');
      return;
    }
    const domain = getValues('customDomain').trim().toLowerCase();
    if (!domain || !/^(?!-)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(domain)) {
      showToast('Invalid Hostname', 'Enter a valid domain such as portal.company.com first.', 'warning');
      return;
    }
    verifyCustomDomain(domain);
    showToast('Domain Verified (Simulated)', `Bound ${domain} via CNAME -> cname.businessos.io.`, 'success');
  };

  const previewContrast = getContrastTextColor(pickedPrimary);
  const lowContrast = getRelativeLuminance(pickedPrimary) > 0.65;

  return (
    <>
      <DataCard style={{ gap: Spacing.sm, borderLeftWidth: 4, borderLeftColor: pickedPrimary }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
            LIVE CLIENT PORTAL PREVIEW
          </Text>
          <StatusBadge
            label={initialBranding.domainVerified ? 'DNS VERIFIED' : 'PENDING DNS'}
            tone={initialBranding.domainVerified ? 'success' : 'warning'}
          />
        </View>

        <View style={[styles.previewBanner, { backgroundColor: pickedPrimary }]}>
          <View style={[styles.previewLogo, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={styles.previewImg} contentFit="cover" />
            ) : (
              <Text style={{ color: previewContrast, fontWeight: '800', fontSize: 18 }}>
                {pickedAppName.slice(0, 1).toUpperCase() || 'B'}
              </Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: previewContrast, fontWeight: '800', fontSize: 16 }} numberOfLines={1}>
              {pickedAppName}
            </Text>
            <Text style={{ color: previewContrast, opacity: 0.85, fontSize: 12 }} numberOfLines={1}>
              {initialBranding.customDomain || 'default.businessos.io'}
            </Text>
          </View>
        </View>
      </DataCard>

      <DataCard style={{ gap: Spacing.md }}>
        <Controller
          control={control}
          name="enabled"
          render={({ field: { value, onChange } }) => (
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>Enable Client White-Labeling</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Override BusinessOS logo, app name, colors & portal text
                </Text>
              </View>
              <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          )}
        />

        <FormField
          control={control}
          name="appName"
          label="Client App Display Name"
          placeholder="e.g. Beacon Campus Portal"
          maxLength={28}
        />
        <FormField
          control={control}
          name="tagline"
          label="Header Tagline / Subtitle"
          placeholder="Campus Self-Service & Operations"
        />
        <ImagePickerField
          label="Client Brand Logo"
          uri={logoUri}
          onPick={(uri) => setLogoUri(uri)}
          onClear={() => setLogoUri(undefined)}
        />
      </DataCard>

      <DataCard style={{ gap: Spacing.md }}>
        <View style={styles.rowBetween}>
          <Text style={[Typography.h3, { color: colors.text }]}>Custom Domain Mapping</Text>
          <LucideIcon name="Globe" size={18} color={colors.primary} />
        </View>
        <FormField
          control={control}
          name="customDomain"
          label="Portal Custom Hostname"
          placeholder="portal.clientbusiness.com"
          autoCapitalize="none"
        />
        <View style={[styles.dnsBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
          <Text style={[Typography.caption, { color: colors.textSecondary, fontFamily: Typography.mono }]}>
            CNAME  {'->'}  {initialBranding.cnameTarget}{'\n'}
            TXT    {'->'}  {initialBranding.verificationToken}
          </Text>
        </View>
        <SecondaryButton
          label="Verify Custom Domain DNS (Simulated)"
          leftIcon="CheckCircle2"
          onPress={handleVerifyDomain}
        />
      </DataCard>

      <DataCard style={{ gap: Spacing.md }}>
        <Text style={[Typography.h3, { color: colors.text }]}>Accessible Theme Colors</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {MOBILE_BRAND_PRESETS.map((preset) => {
            const active = pickedPrimary.toLowerCase() === preset.primary.toLowerCase();
            return (
              <TouchableOpacity
                key={preset.primary}
                onPress={() => {
                  setPickedPrimary(preset.primary);
                  setValue('primaryColor', preset.primary);
                  setValue('secondaryColor', preset.secondary);
                }}
                style={[
                  styles.swatchChip,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: active ? preset.primary : colors.border,
                    borderWidth: active ? 2 : 1,
                  },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: preset.primary }]} />
                <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>
                  {preset.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <FormField
          control={control}
          name="primaryColor"
          label="Primary Hex Color (#RRGGBB)"
          autoCapitalize="characters"
        />
        {lowContrast ? (
          <Text style={[Typography.caption, { color: colors.warning }]}>
            Light color detected: button text automatically adapts to dark slate (#0F172A) for readability.
          </Text>
        ) : null}
      </DataCard>

      <DataCard style={{ gap: Spacing.md }}>
        <Text style={[Typography.h3, { color: colors.text }]}>Business Content & Role Nouns</Text>
        <FormField control={control} name="welcomeHeadline" label="Portal Welcome Headline" />
        <FormField control={control} name="welcomeDescription" label="Business Description" multiline />
        <FormField control={control} name="supportEmail" label="Branded Support Email" keyboardType="email-address" autoCapitalize="none" />
        <FormField control={control} name="footerText" label="Footer & Receipt Copyright" />

        <View style={styles.splitRow}>
          <View style={{ flex: 1 }}>
            <FormField control={control} name="customerLabel" label="Customer Noun" />
          </View>
          <View style={{ flex: 1 }}>
            <FormField control={control} name="staffLabel" label="Staff Noun" />
          </View>
        </View>
        <FormField control={control} name="workspaceLabel" label="Workspace Unit Noun" />

        <Controller
          control={control}
          name="hidePlatformBadge"
          render={({ field: { value, onChange } }) => (
            <View style={styles.rowBetween}>
              <Text style={[Typography.bodyMedium, { color: canHideBadge ? colors.text : colors.textMuted, flex: 1 }]}>
                Hide Platform &quot;BusinessOS&quot; Badge {!canHideBadge ? `(${entitlements.planCode} locked)` : ''}
              </Text>
              <Switch
                value={canHideBadge ? value : false}
                disabled={!canHideBadge}
                onValueChange={onChange}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          )}
        />
      </DataCard>

      <PrimaryButton label="Save & Publish White-Label Theme" leftIcon="Check" onPress={onSave} />
      <SecondaryButton
        label="Reset Branding to Industry Default"
        leftIcon="RotateCcw"
        onPress={() => {
          resetTenantBranding();
          reset();
          showToast('Branding Reset', 'Restored default industry theme and copy.', 'info');
        }}
      />
    </>
  );
}

export default function TenantBrandingStudioScreen() {
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const activeTenant = tenants.find((t) => t.id === activeTenantId) ?? tenants[0];

  return (
    <ScreenShell
      title="White-Label Studio"
      subtitle="App Name, Custom Domain, Logo, Theme & Client Content"
      showBack
    >
      <SimulatedBanner text="Enterprise White-Label Studio — Live Re-Theming Persists On-Device" />
      <BrandingFormEditor key={`${activeTenant.id}-${activeTenant.branding?.domainVerified ?? 'def'}`} tenant={activeTenant} />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  previewBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14 },
  previewLogo: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  previewImg: { width: '100%', height: '100%' },
  dnsBox: { padding: 12, borderRadius: 10, borderWidth: 1 },
  swatchChip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  splitRow: { flexDirection: 'row', gap: 10 },
});
