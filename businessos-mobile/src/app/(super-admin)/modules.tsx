import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/Feedback';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { SuperAdminModuleSchema } from '@/schemas/validation';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryType, SubscriptionPlanTier } from '@/types/domain';

type FormValues = z.infer<typeof SuperAdminModuleSchema>;

const INDUSTRY_FILTER_OPTS = [
  { label: 'All Industries', value: 'ALL' },
  ...Object.values(IndustryType).map((ind) => ({
    label: INDUSTRY_COLORS[ind].label,
    value: ind,
  })),
];

export default function SuperAdminModulesScreen() {
  const { colors } = useAppTheme(true);
  const saModules = usePlatformStore((s) => s.saModules);
  const addSaModule = usePlatformStore((s) => s.addSaModule);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<FormValues>({
    resolver: zodResolver(SuperAdminModuleSchema),
    defaultValues: {
      name: '',
      code: '',
      industry: IndustryType.EDUCATION,
      tier: SubscriptionPlanTier.GROWTH,
      description: '',
    },
  });

  const filtered = useMemo(() => {
    return saModules.filter((m) => {
      const matchIndustry = industryFilter === 'ALL' || m.industry === industryFilter;
      const q = query.trim().toLowerCase();
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return matchIndustry && matchSearch;
    });
  }, [saModules, industryFilter, query]);

  const onSubmit = handleSubmit((values) => {
    addSaModule(values);
    showToast('Module Published', `${values.name} (${values.code}) registered in v1.0.0.`, 'success');
    reset();
    setCreateOpen(false);
  });

  return (
    <ScreenShell
      title="Module Registry"
      subtitle={`${saModules.length} Versioned SaaS Modules Across All Verticals`}
      showBack
      forceSuperAdmin
      floatingSlot={
        <FloatingActionButton
          icon="Plus"
          label="Register Module"
          onPress={() => setCreateOpen(true)}
        />
      }
    >
      <SimulatedBanner text="Module Catalog & Version Registry — Instant Publish to Platform Store" />

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Search module name, code or description..."
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {INDUSTRY_FILTER_OPTS.map((opt) => {
          const active = industryFilter === opt.value;
          return (
            <TouchableOpacity
              key={opt.value}
              onPress={() => setIndustryFilter(opt.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? '#FFFFFF' : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filtered.length === 0 ? (
        <EmptyState
          title="No modules match filter"
          description="Try clearing the search query or switch industry filter."
          icon="Layers"
        />
      ) : (
        filtered.map((mod) => (
          <DataCard key={mod.id} style={{ gap: Spacing.xs }}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{mod.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {mod.code} • v{mod.version} • {INDUSTRY_COLORS[mod.industry].label}
                </Text>
              </View>
              <StatusBadge label={mod.tier} tone={mod.tier === SubscriptionPlanTier.ENTERPRISE ? 'primary' : 'info'} />
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>{mod.description}</Text>
            <ListItem
              title={`${mod.tenantsActive} Active Tenant Installations`}
              badge={mod.status}
              badgeTone="success"
              showChevron={false}
              style={{ paddingVertical: 8, paddingHorizontal: 10 }}
            />
          </DataCard>
        ))
      )}

      <BottomSheet
        visible={createOpen}
        title="Register Platform Module"
        subtitle="Validated with Zod SuperAdminModuleSchema"
        onClose={() => setCreateOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <FormField
            control={control}
            name="name"
            label="Module Display Name"
            placeholder="e.g. Alumni Placement Portal"
          />
          <FormField
            control={control}
            name="code"
            label="System Code (UPPER_SNAKE_CASE)"
            placeholder="e.g. EDU_ALUMNI_CRM"
            autoCapitalize="characters"
          />
          <SelectField
            control={control}
            name="industry"
            label="Target Industry"
            options={Object.values(IndustryType).map((ind) => ({
              label: INDUSTRY_COLORS[ind].label,
              value: ind,
            }))}
          />
          <SelectField
            control={control}
            name="tier"
            label="Minimum Plan Tier"
            options={[
              { label: 'STARTER', value: SubscriptionPlanTier.STARTER },
              { label: 'GROWTH', value: SubscriptionPlanTier.GROWTH },
              { label: 'ENTERPRISE', value: SubscriptionPlanTier.ENTERPRISE },
            ]}
          />
          <FormField
            control={control}
            name="description"
            label="Functional Description"
            placeholder="Describe capabilities exposed by this module..."
            multiline
          />
          <PrimaryButton label="Publish Module" leftIcon="Check" onPress={onSubmit} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
});
