import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { FormField, ImagePickerField, SearchBar, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { ProductSchema } from '@/schemas/validation';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

type ProdForm = z.infer<typeof ProductSchema>;

export default function RetailProductsScreen() {
  const { colors } = useAppTheme();
  const products = useVerticalsStore((s) => s.products);
  const addProduct = useVerticalsStore((s) => s.addProduct);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | undefined>();

  const { control, handleSubmit, reset } = useForm<ProdForm>({
    resolver: zodResolver(ProductSchema),
    defaultValues: {
      sku: '',
      name: '',
      category: 'Beverages',
      price: '24.50',
      stock: '30',
      lowStockThreshold: '10',
      warehouse: 'Metro Store #01',
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [products, query]);

  const onSave = handleSubmit((vals) => {
    addProduct({
      sku: vals.sku.toUpperCase(),
      name: vals.name,
      category: vals.category,
      price: Number(vals.price),
      stock: Number(vals.stock),
      lowStockThreshold: Number(vals.lowStockThreshold),
      warehouse: vals.warehouse,
    });
    showToast('Product Added', `${vals.name} (${vals.sku}) added to POS.`, 'success');
    reset();
    setPhotoUri(undefined);
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Products Catalog"
      subtitle={`${products.length} Active Retail SKUs`}
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="Add Product" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="SKU Pricing, Barcode Registry & Safety Thresholds" />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search SKU or item name..." />

      {filtered.map((p) => {
        const isLow = p.stock <= p.lowStockThreshold;
        return (
          <DataCard key={p.id} style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h3, { color: colors.text }]}>{p.name}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {p.sku} • {p.category} • {p.warehouse}
                </Text>
              </View>
              <StatusBadge label={isLow ? 'LOW STOCK' : `${p.stock} IN STOCK`} tone={isLow ? 'warning' : 'success'} />
            </View>
            <View style={styles.rowBetween}>
              <Text style={[Typography.caption, { color: colors.textMuted, fontFamily: Typography.mono }]}>
                EAN: {p.barcode}
              </Text>
              <Text style={[Typography.h3, { color: colors.primary }]}>{formatCurrency(p.price)}</Text>
            </View>
          </DataCard>
        );
      })}

      <BottomSheet visible={open} title="Add Retail Product" subtitle="Validated with Zod ProductSchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="sku" label="SKU Code" placeholder="SKU-4401" autoCapitalize="characters" />
          <FormField control={control} name="name" label="Product Name" />
          <SelectField
            control={control}
            name="category"
            label="Category"
            options={['Beverages', 'Electronics', 'Apparel', 'Medical', 'Supplies'].map((c) => ({ label: c, value: c }))}
          />
          <FormField control={control} name="price" label="Unit Price (USD)" keyboardType="decimal-pad" />
          <FormField control={control} name="stock" label="Initial Stock Qty" keyboardType="numeric" />
          <FormField control={control} name="lowStockThreshold" label="Low Stock Alert Threshold" keyboardType="numeric" />
          <FormField control={control} name="warehouse" label="Assigned Store / Warehouse" />
          <ImagePickerField label="Product Photo (Optional)" uri={photoUri} onPick={setPhotoUri} onClear={() => setPhotoUri(undefined)} />
          <PrimaryButton label="Save Product" onPress={onSave} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
