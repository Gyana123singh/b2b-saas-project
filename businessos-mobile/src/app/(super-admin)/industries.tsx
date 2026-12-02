import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { SUPER_ADMIN_ANALYTICS } from '@/mocks/platform';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';
import { formatCurrency } from '@/utils/format';

export default function SuperAdminIndustriesScreen() {
  const router = useRouter();
  const { colors } = useAppTheme(true);
  const showToast = useUiStore((s) => s.showToast);
  const tenants = useAuthStore((s) => s.tenants);
  const switchIndustry = useAuthStore((s) => s.switchIndustry);
  const saModules = usePlatformStore((s) => s.saModules);
  const navBuilderItems = usePlatformStore((s) => s.navBuilderItems);
  const dashboardWidgets = usePlatformStore((s) => s.dashboardWidgets);

  const industryCards = useMemo(() => {
    return SUPER_ADMIN_ANALYTICS.map((row) => {
      const demoTenant = tenants.find((t) => t.industry === row.industry);
      return {
        ...row,
        token: INDUSTRY_COLORS[row.industry],
        modulesCount: saModules.filter((m) => m.industry === row.industry).length,
        navCount: (navBuilderItems[row.industry] ?? []).length,
        widgetCount: (dashboardWidgets[row.industry] ?? []).length,
        demoTenant,
      };
    });
  }, [tenants, saModules, navBuilderItems, dashboardWidgets]);

  const handleLaunchPreview = (industry: IndustryType, label: string) => {
    switchIndustry(industry);
    showToast('Switched to Vertical Workspace', `Previewing ${label} mobile tenant view.`, 'info');
    router.replace('/(tenant)/dashboard' as never);
  };

  return (
    <ScreenShell
      title="Industry Control Hub"
      subtitle="Manage All 6 BusinessOS Core Verticals & Schemas"
      showBack
      forceSuperAdmin
    >
      <SimulatedBanner text="Vertical Governance Registry — Edit Nav, Widgets, Modules & Live Preview" />

      {industryCards.map((item) => (
        <DataCard key={item.industry} style={{ gap: Spacing.md }}>
          <View style={styles.headerRow}>
            <View style={[styles.swatch, { backgroundColor: item.token.accent }]}>
              <LucideIcon name="Layers" size={20} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{item.label}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {item.tenants} live tenants • MRR {formatCurrency(item.mrr)}
              </Text>
            </View>
            <StatusBadge label={`+${item.growthPct}%`} tone="success" />
          </View>

          <View style={styles.metaGrid}>
            <View style={[styles.metaBox, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>Modules</Text>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{item.modulesCount}</Text>
            </View>
            <View style={[styles.metaBox, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>Nav Items</Text>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{item.navCount}</Text>
            </View>
            <View style={[styles.metaBox, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>Widgets</Text>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{item.widgetCount}</Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            {item.industry === IndustryType.EDUCATION && (
              <TouchableOpacity
                onPress={() => router.push('/(super-admin)/education' as never)}
                style={[styles.pillBtn, { backgroundColor: item.token.soft, borderColor: item.token.accent }]}
              >
                <Text style={[styles.pillText, { color: item.token.accent }]}>Edu Hub</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => router.push('/(super-admin)/navigation-builder' as never)}
              style={[styles.pillBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            >
              <Text style={[styles.pillText, { color: colors.text }]}>Edit Nav</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/(super-admin)/dashboard-builder' as never)}
              style={[styles.pillBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            >
              <Text style={[styles.pillText, { color: colors.text }]}>Widgets</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleLaunchPreview(item.industry, item.label)}
              style={[styles.pillBtn, { backgroundColor: item.token.accent, borderColor: item.token.accent }]}
            >
              <Text style={[styles.pillText, { color: '#FFFFFF' }]}>Preview App</Text>
            </TouchableOpacity>
          </View>
        </DataCard>
      ))}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  metaBox: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
