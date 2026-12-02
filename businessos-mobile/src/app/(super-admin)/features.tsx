import React, { useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryType, SubscriptionPlanTier } from '@/types/domain';

const FeatureFlagSchema = z.object({
  name: z.string().trim().min(3, 'Feature name required'),
  code: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[A-Z0-9_]+$/, 'Use UPPER_SNAKE_CASE'),
  industry: z.nativeEnum(IndustryType),
  parentModule: z.string().trim().min(2, 'Parent module code required'),
  tier: z.enum([
    SubscriptionPlanTier.STARTER,
    SubscriptionPlanTier.GROWTH,
    SubscriptionPlanTier.ENTERPRISE,
  ]),
});

type FlagValues = z.infer<typeof FeatureFlagSchema>;

export default function SuperAdminFeaturesScreen() {
  const { colors, industryColor } = useAppTheme(true);
  const saFeatures = usePlatformStore((s) => s.saFeatures);
  const toggleSaFeature = usePlatformStore((s) => s.toggleSaFeature);
  const addSaFeature = usePlatformStore((s) => s.addSaFeature);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<FlagValues>({
    resolver: zodResolver(FeatureFlagSchema),
    defaultValues: {
      name: '',
      code: '',
      industry: IndustryType.EDUCATION,
      parentModule: 'EDU_SIS',
      tier: SubscriptionPlanTier.GROWTH,
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return saFeatures;
    return saFeatures.filter(
      (f) => f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q),
    );
  }, [saFeatures, query]);

  const onCreate = handleSubmit((vals) => {
    addSaFeature(vals);
    showToast('Feature Flag Added', `${vals.code} enabled in global catalog.`, 'success');
    reset();
    setSheetOpen(false);
  });

  return (
    <ScreenShell
      title="Feature Registry"
      subtitle="Runtime Entitlements & Plan Tier Gating"
      showBack
      forceSuperAdmin
      floatingSlot={
        <FloatingActionButton icon="Plus" label="New Flag" onPress={() => setSheetOpen(true)} />
      }
    >
      <SimulatedBanner text="Feature Flag State Persisted Locally & Audited Automatically" />

      <SearchBar value={query} onChangeText={setQuery} placeholder="Search flag code or name..." />

      {filtered.map((feat) => (
        <DataCard key={feat.id} style={{ gap: Spacing.xs }}>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{feat.name}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {feat.code} • Module: {feat.parentModule}
              </Text>
              <View style={styles.badges}>
                <StatusBadge label={INDUSTRY_COLORS[feat.industry].label} tone="info" />
                <StatusBadge label={feat.tier} tone={feat.tier === SubscriptionPlanTier.ENTERPRISE ? 'warning' : 'neutral'} />
              </View>
            </View>
            <Switch
              value={feat.enabled}
              onValueChange={() => {
                toggleSaFeature(feat.id);
                showToast('Flag Toggled', `${feat.code} is now ${!feat.enabled ? 'ENABLED' : 'DISABLED'}.`);
              }}
              trackColor={{ false: colors.border, true: industryColor.accent }}
            />
          </View>
        </DataCard>
      ))}

      <BottomSheet
        visible={sheetOpen}
        title="Register Feature Flag"
        subtitle="Controls tier entitlements across mobile & web apps"
        onClose={() => setSheetOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="name" label="Feature Name" placeholder="e.g. Offline Barcode Scan" />
          <FormField control={control} name="code" label="Flag Key" placeholder="FEAT_OFFLINE_SCAN" autoCapitalize="characters" />
          <SelectField
            control={control}
            name="industry"
            label="Industry Vertical"
            options={Object.values(IndustryType).map((i) => ({ label: INDUSTRY_COLORS[i].label, value: i }))}
          />
          <FormField control={control} name="parentModule" label="Parent Module Code" placeholder="e.g. RW_POS" autoCapitalize="characters" />
          <SelectField
            control={control}
            name="tier"
            label="Required Subscription Tier"
            options={[
              { label: 'STARTER', value: SubscriptionPlanTier.STARTER },
              { label: 'GROWTH', value: SubscriptionPlanTier.GROWTH },
              { label: 'ENTERPRISE', value: SubscriptionPlanTier.ENTERPRISE },
            ]}
          />
          <PrimaryButton label="Save Feature Flag" onPress={onCreate} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
});
