import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, IconButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/Feedback';
import { FormField, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';

const WidgetSchema = z.object({
  title: z.string().trim().min(3, 'Widget title required'),
  type: z.enum(['metric', 'chart', 'table']),
  width: z.enum(['1/2', 'full']),
});

type WidgetForm = z.infer<typeof WidgetSchema>;

export default function SuperAdminDashboardBuilderScreen() {
  const { colors } = useAppTheme(true);
  const dashboardWidgets = usePlatformStore((s) => s.dashboardWidgets);
  const addDashboardWidget = usePlatformStore((s) => s.addDashboardWidget);
  const moveDashboardWidget = usePlatformStore((s) => s.moveDashboardWidget);
  const removeDashboardWidget = usePlatformStore((s) => s.removeDashboardWidget);
  const showToast = useUiStore((s) => s.showToast);

  const [industry, setIndustry] = useState<IndustryType>(IndustryType.EDUCATION);
  const [open, setOpen] = useState(false);

  const widgets = dashboardWidgets[industry] ?? [];

  const { control, handleSubmit, reset } = useForm<WidgetForm>({
    resolver: zodResolver(WidgetSchema),
    defaultValues: { title: '', type: 'metric', width: '1/2' },
  });

  const onAdd = handleSubmit((vals) => {
    addDashboardWidget(industry, vals);
    showToast('Widget Added', `${vals.title} pinned to ${INDUSTRY_COLORS[industry].label}.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Dashboard Builder"
      subtitle="Configure KPI Tiles, Charts & Grid Widths"
      showBack
      forceSuperAdmin
      floatingSlot={
        <FloatingActionButton icon="Plus" label="Add Widget" onPress={() => setOpen(true)} />
      }
    >
      <SimulatedBanner text="Mobile Card Grid Layout Editor — Synchronizes Industry Dashboard Widgets" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {Object.values(IndustryType).map((ind) => {
          const active = industry === ind;
          const token = INDUSTRY_COLORS[ind];
          return (
            <TouchableOpacity
              key={ind}
              onPress={() => setIndustry(ind)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? token.accent : colors.surfaceSubtle,
                  borderColor: active ? token.accent : colors.border,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '700' }]}>
                {token.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {widgets.length === 0 ? (
        <EmptyState
          title="No Widgets Configured"
          description="Tap Add Widget to compose this industry dashboard layout."
          icon="LayoutGrid"
        />
      ) : (
        widgets.map((widget, idx) => (
          <DataCard key={widget.id} style={{ gap: Spacing.sm }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{widget.title}</Text>
                <View style={styles.badgeRow}>
                  <StatusBadge label={widget.type.toUpperCase()} tone="info" showIcon={false} />
                  <StatusBadge label={`WIDTH ${widget.width}`} tone="neutral" showIcon={false} />
                  <StatusBadge label={`SLOT #${idx + 1}`} tone="primary" showIcon={false} />
                </View>
              </View>
              <View style={styles.btnGroup}>
                <IconButton icon="ArrowUp" accessibilityLabel="Move up" onPress={() => moveDashboardWidget(industry, widget.id, 'UP')} />
                <IconButton icon="ArrowDown" accessibilityLabel="Move down" onPress={() => moveDashboardWidget(industry, widget.id, 'DOWN')} />
                <IconButton
                  icon="Trash2"
                  accessibilityLabel="Remove widget"
                  onPress={() => {
                    removeDashboardWidget(industry, widget.id);
                    showToast('Widget Removed', `${widget.title} removed from canvas.`);
                  }}
                />
              </View>
            </View>
          </DataCard>
        ))
      )}

      <BottomSheet
        visible={open}
        title="Add Dashboard Widget"
        subtitle={INDUSTRY_COLORS[industry].label}
        onClose={() => setOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="title" label="Widget Heading" placeholder="e.g. Fee Collection Yield" />
          <SelectField
            control={control}
            name="type"
            label="Visualization Type"
            options={[
              { label: 'KPI Metric Tile', value: 'metric' },
              { label: 'SVG Telemetry Chart', value: 'chart' },
              { label: 'Activity / List Card', value: 'table' },
            ]}
          />
          <SelectField
            control={control}
            name="width"
            label="Mobile Grid Span"
            options={[
              { label: 'Half Width (1/2)', value: '1/2' },
              { label: 'Full Width (1/1)', value: 'full' },
            ]}
          />
          <PrimaryButton label="Pin Widget" onPress={onAdd} />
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  btnGroup: {
    flexDirection: 'row',
    gap: 6,
  },
});
