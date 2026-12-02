import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { PropertySchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

type PropForm = z.infer<typeof PropertySchema>;

export default function RealEstatePropertiesScreen() {
  const { colors } = useAppTheme();
  const properties = useVerticalsStore((s) => s.properties);
  const addProperty = useVerticalsStore((s) => s.addProperty);
  const togglePropertyStatus = useVerticalsStore((s) => s.togglePropertyStatus);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'ALL' | 'Commercial' | 'Residential' | 'Industrial' | 'Land'>('ALL');
  const [open, setOpen] = useState(false);

  const { control, handleSubmit, reset } = useForm<PropForm>({
    resolver: zodResolver(PropertySchema),
    defaultValues: { title: '', category: 'Commercial', location: '', price: '1250000', areaSqFt: '12000', units: '4', listingType: 'SALE' },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((p) => {
      const mCat = cat === 'ALL' || p.category === cat;
      const mQ = !q || p.title.toLowerCase().includes(q) || p.location.toLowerCase().includes(q);
      return mCat && mQ;
    });
  }, [properties, cat, query]);

  const onAdd = handleSubmit((vals) => {
    addProperty({
      title: vals.title,
      category: vals.category,
      location: vals.location,
      price: Number(vals.price),
      areaSqFt: Number(vals.areaSqFt),
      units: Number(vals.units),
      listingType: vals.listingType,
    });
    showToast('Property Added', `${vals.title} listed in portfolio.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Properties Portfolio"
      subtitle={`${properties.length} Commercial, Industrial & Residential Assets`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="List Asset" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Interactive MLS Portfolio Cards — Tap Status Button to Update Contract Stage" />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search address, district or title..." />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(['ALL', 'Commercial', 'Residential', 'Industrial', 'Land'] as const).map((c) => {
          const active = cat === c;
          return (
            <TouchableOpacity
              key={c}
              onPress={() => setCat(c)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '700' }]}>
                {c}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filtered.map((prop) => (
        <DataCard key={prop.id} style={{ padding: 0, overflow: 'hidden' }}>
          <View style={[styles.visualHeader, { backgroundColor: prop.imageAccent }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.catLabel}>{prop.category.toUpperCase()} • {prop.listingType}</Text>
              <Text style={styles.propPrice}>{formatCurrency(prop.price)}</Text>
            </View>
            <LucideIcon name="Building2" size={26} color="rgba(255,255,255,0.8)" />
          </View>
          <View style={{ padding: 14, gap: Spacing.xs }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text, flex: 1 }]}>{prop.title}</Text>
              <StatusBadge
                label={prop.status.replace('_', ' ')}
                tone={prop.status === 'AVAILABLE' ? 'success' : prop.status === 'UNDER_CONTRACT' ? 'warning' : 'info'}
              />
            </View>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              {prop.location} • {prop.areaSqFt.toLocaleString()} sq ft • {prop.units} Units • Lead: {prop.brokerName}
            </Text>
            <SecondaryButton
              label="Cycle Contract Status"
              compact
              onPress={() => {
                togglePropertyStatus(prop.id);
                showToast('Listing Updated', `Updated availability state for ${prop.title}.`);
              }}
            />
          </View>
        </DataCard>
      ))}

      <BottomSheet visible={open} title="List New Property Asset" subtitle="Validated with Zod PropertySchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="title" label="Property Title" />
          <SelectField
            control={control}
            name="category"
            label="Asset Class"
            options={['Commercial', 'Residential', 'Industrial', 'Land'].map((x) => ({ label: x, value: x }))}
          />
          <FormField control={control} name="location" label="City / Neighborhood" />
          <FormField control={control} name="price" label="Asking Price / Valuation (USD)" keyboardType="numeric" />
          <FormField control={control} name="areaSqFt" label="Floor Area (Sq Ft)" keyboardType="numeric" />
          <FormField control={control} name="units" label="Total Units / Floors" keyboardType="numeric" />
          <SelectField
            control={control}
            name="listingType"
            label="Listing Mode"
            options={[{ label: 'FOR SALE', value: 'SALE' }, { label: 'FOR LEASE', value: 'LEASE' }]}
          />
          <PrimaryButton label="Publish Asset" onPress={onAdd} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  visualHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  catLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  propPrice: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
