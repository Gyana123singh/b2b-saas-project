import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, IconButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField } from '@/components/ui/Inputs';
import { BottomSheet, FullScreenModal } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { INDUSTRY_COLORS, Spacing, Typography } from '@/theme/tokens';
import { IndustryType } from '@/types/domain';

const AddNavItemSchema = z.object({
  label: z.string().trim().min(2, 'Navigation label required'),
  route: z.string().trim().min(2, 'Route path required').startsWith('/', 'Route must start with /'),
  group: z.string().trim().min(2, 'Group name required'),
});

type NavFormValues = z.infer<typeof AddNavItemSchema>;

export default function SuperAdminNavigationBuilderScreen() {
  const { colors, industryColor } = useAppTheme(true);
  const navBuilderItems = usePlatformStore((s) => s.navBuilderItems);
  const toggleNavItemEnabled = usePlatformStore((s) => s.toggleNavItemEnabled);
  const moveNavItem = usePlatformStore((s) => s.moveNavItem);
  const addNavItem = usePlatformStore((s) => s.addNavItem);
  const appendAuditLog = usePlatformStore((s) => s.appendAuditLog);
  const showToast = useUiStore((s) => s.showToast);

  const [industry, setIndustry] = useState<IndustryType>(IndustryType.EDUCATION);
  const [addOpen, setAddOpen] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);

  const items = navBuilderItems[industry] ?? [];

  const { control, handleSubmit, reset } = useForm<NavFormValues>({
    resolver: zodResolver(AddNavItemSchema),
    defaultValues: { label: '', route: '/(tenant)/', group: 'OPERATIONS' },
  });

  const onAdd = handleSubmit((vals) => {
    addNavItem(industry, { ...vals, group: vals.group.toUpperCase() });
    appendAuditLog('NAV_ITEM_ADDED', INDUSTRY_COLORS[industry].label, `Added nav item ${vals.label}`);
    showToast('Menu Item Added', `${vals.label} appended to ${INDUSTRY_COLORS[industry].label}.`, 'success');
    reset();
    setAddOpen(false);
  });

  return (
    <ScreenShell
      title="Navigation Builder"
      subtitle="Reorder, Toggle & Export Industry Menus"
      showBack
      forceSuperAdmin
      rightSlot={
        <SecondaryButton label="JSON" leftIcon="FileText" compact onPress={() => setJsonOpen(true)} />
      }
      floatingSlot={
        <FloatingActionButton icon="Plus" label="Add Route" onPress={() => setAddOpen(true)} />
      }
    >
      <SimulatedBanner text="Dynamic Sidebar & Tab Blueprint Editor — Persists Locally Per Industry" />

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

      {items.map((item, idx) => (
        <DataCard key={item.id} style={{ gap: Spacing.xs }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <View style={styles.titleLine}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{item.label}</Text>
                <StatusBadge label={item.group} tone="info" showIcon={false} />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted, fontFamily: Typography.mono }]}>
                {item.route}
              </Text>
            </View>
            <Switch
              value={item.enabled}
              onValueChange={() => toggleNavItemEnabled(industry, item.id)}
              trackColor={{ false: colors.border, true: industryColor.accent }}
            />
          </View>

          <View style={styles.reorderRow}>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              Position #{idx + 1} of {items.length}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <IconButton
                icon="ArrowUp"
                accessibilityLabel="Move up"
                onPress={() => moveNavItem(industry, item.id, 'UP')}
              />
              <IconButton
                icon="ArrowDown"
                accessibilityLabel="Move down"
                onPress={() => moveNavItem(industry, item.id, 'DOWN')}
              />
            </View>
          </View>
        </DataCard>
      ))}

      <PrimaryButton
        label={`Publish ${INDUSTRY_COLORS[industry].label} Schema`}
        leftIcon="CheckCircle2"
        onPress={() => {
          appendAuditLog('NAV_SCHEMA_PUBLISHED', INDUSTRY_COLORS[industry].label, `${items.length} routes saved.`);
          showToast('Navigation Published', `Synced ${items.filter((i) => i.enabled).length} visible routes.`, 'success');
        }}
      />

      <BottomSheet
        visible={addOpen}
        title="Add Navigation Route"
        subtitle={INDUSTRY_COLORS[industry].label}
        onClose={() => setAddOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="label" label="Menu Label" placeholder="e.g. Alumni Network" />
          <FormField control={control} name="route" label="Target App Route" placeholder="/(tenant)/education/alumni" />
          <FormField control={control} name="group" label="Section Group" placeholder="ACADEMICS" autoCapitalize="characters" />
          <PrimaryButton label="Add Menu Item" onPress={onAdd} />
        </View>
      </BottomSheet>

      <FullScreenModal visible={jsonOpen} title="Compiled Navigation JSON" onClose={() => setJsonOpen(false)}>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <DataCard>
            <Text style={[Typography.caption, { color: colors.text, fontFamily: Typography.mono }]}>
              {JSON.stringify({ industry, items }, null, 2)}
            </Text>
          </DataCard>
        </ScrollView>
      </FullScreenModal>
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
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  reorderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
});
