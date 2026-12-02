import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { IconButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IRetailOrder } from '@/mocks/verticals';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RetailPosTerminalScreen() {
  const { colors } = useAppTheme();
  const products = useVerticalsStore((s) => s.products);
  const posCart = useVerticalsStore((s) => s.posCart);
  const posDiscountPct = useVerticalsStore((s) => s.posDiscountPct);
  const posCustomerName = useVerticalsStore((s) => s.posCustomerName);
  const addToPosCart = useVerticalsStore((s) => s.addToPosCart);
  const updatePosQty = useVerticalsStore((s) => s.updatePosQty);
  const removePosItem = useVerticalsStore((s) => s.removePosItem);
  const clearPosCart = useVerticalsStore((s) => s.clearPosCart);
  const setPosDiscountPct = useVerticalsStore((s) => s.setPosDiscountPct);
  const setPosCustomerName = useVerticalsStore((s) => s.setPosCustomerName);
  const completePosCheckout = useVerticalsStore((s) => s.completePosCheckout);
  const showToast = useUiStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('ALL');
  const [cartOpen, setCartOpen] = useState(false);
  const [receipt, setReceipt] = useState<IRetailOrder | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const mCat = cat === 'ALL' || p.category === cat;
      const mQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q);
      return mCat && mQ;
    });
  }, [products, cat, query]);

  const totals = useMemo(() => {
    const rawSubtotal = posCart.reduce((acc, l) => acc + l.product.price * l.qty, 0);
    const discountAmt = rawSubtotal * (posDiscountPct / 100);
    const discounted = rawSubtotal - discountAmt;
    const tax = discounted * 0.08;
    const grandTotal = discounted + tax;
    const count = posCart.reduce((acc, l) => acc + l.qty, 0);
    return { rawSubtotal, discountAmt, tax, grandTotal, count };
  }, [posCart, posDiscountPct]);

  const handleCheckout = (method: 'CASH' | 'CARD' | 'UPI') => {
    const order = completePosCheckout(method);
    if (!order) return;
    setCartOpen(false);
    setReceipt(order);
    showToast('POS Order Completed (Simulated)', `${order.orderNo} paid via ${method}.`, 'success');
  };

  return (
    <ScreenShell
      title="Mobile POS Terminal"
      subtitle="Tap SKUs to Ring Up • Cash / Card / UPI"
      showBack
      scrollable={false}
      rightSlot={
        <SecondaryButton
          label="Scan"
          leftIcon="Barcode"
          compact
          onPress={() => {
            const firstMatch = filtered[0] ?? products[0];
            if (firstMatch) {
              addToPosCart(firstMatch);
              showToast('Barcode Scanned', `${firstMatch.name} (+1)`, 'info');
            }
          }}
        />
      }
    >
      <View style={{ padding: 16, paddingBottom: 8, gap: 10 }}>
        <SimulatedBanner text="Live Stock Deduction • 8% Sales Tax • Simulated Payment Modal" />
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search SKU, barcode or product..." />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {['ALL', 'Beverages', 'Electronics', 'Medical', 'Supplies'].map((c) => {
            const active = cat === c;
            return (
              <TouchableOpacity
                key={c}
                onPress={() => setCat(c)}
                style={[
                  styles.catChip,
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
      </View>

      <FlashList
        data={filtered}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 150 }}
        renderItem={({ item }) => {
          const inCart = posCart.find((l) => l.product.id === item.id);
          return (
            <View style={{ flex: 1, padding: 4 }}>
              <DataCard
                onPress={() => addToPosCart(item)}
                style={[
                  { gap: 6, minHeight: 130, justifyContent: 'space-between' },
                  inCart ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined,
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[Typography.micro, { color: colors.textMuted }]}>{item.sku}</Text>
                  <StatusBadge
                    label={inCart ? `x${inCart.qty}` : `${item.stock} LEFT`}
                    tone={inCart ? 'primary' : item.stock <= item.lowStockThreshold ? 'warning' : 'neutral'}
                    showIcon={false}
                  />
                </View>
                <Text style={[Typography.bodyMedium, { color: colors.text }]} numberOfLines={2}>
                  {item.name}
                </Text>
                <View style={styles.rowBetween}>
                  <Text style={[Typography.h3, { color: colors.primary }]}>{formatCurrency(item.price)}</Text>
                  <View style={[styles.plusCircle, { backgroundColor: colors.primarySoft }]}>
                    <LucideIcon name="Plus" size={16} color={colors.primary} />
                  </View>
                </View>
              </DataCard>
            </View>
          );
        }}
      />

      {/* Sticky Checkout Dock above Bottom Nav */}
      {totals.count > 0 ? (
        <View style={[styles.cartDock, { backgroundColor: colors.primary }]}>
          <TouchableOpacity onPress={() => setCartOpen(true)} style={styles.cartDockInner}>
            <View>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '700' }}>
                {totals.count} ITEMS IN REGISTER
              </Text>
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>
                {formatCurrency(totals.grandTotal)} (incl. tax)
              </Text>
            </View>
            <View style={styles.payPill}>
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '800' }}>Review & Pay</Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* POS Cart & Payment Sheet */}
      <BottomSheet
        visible={cartOpen}
        title="Checkout Basket"
        subtitle={`${totals.count} items • Tax 8% • Discount ${posDiscountPct}%`}
        onClose={() => setCartOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <View style={{ gap: 6 }}>
            <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>Customer Name</Text>
            <TextInput
              value={posCustomerName}
              onChangeText={setPosCustomerName}
              placeholder="Walk-in Guest"
              placeholderTextColor={colors.textMuted}
              style={[styles.custInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceSubtle }]}
            />
          </View>

          {posCart.map((line) => (
            <DataCard key={line.product.id} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>{line.product.name}</Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>
                    {formatCurrency(line.product.price)} each
                  </Text>
                </View>
                <Text style={[Typography.h3, { color: colors.text }]}>
                  {formatCurrency(line.product.price * line.qty)}
                </Text>
              </View>
              <View style={styles.stepperRow}>
                <IconButton icon="Minus" accessibilityLabel="Decrease" onPress={() => updatePosQty(line.product.id, -1)} />
                <Text style={[Typography.h3, { color: colors.text, minWidth: 28, textAlign: 'center' }]}>{line.qty}</Text>
                <IconButton icon="Plus" accessibilityLabel="Increase" onPress={() => updatePosQty(line.product.id, 1)} />
                <View style={{ flex: 1 }} />
                <IconButton icon="Trash2" accessibilityLabel="Remove item" onPress={() => removePosItem(line.product.id)} />
              </View>
            </DataCard>
          ))}

          <View style={{ gap: 6 }}>
            <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>Order Discount %</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[0, 5, 10, 15].map((pct) => (
                <TouchableOpacity
                  key={pct}
                  onPress={() => setPosDiscountPct(pct)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: posDiscountPct === pct ? colors.primary : colors.surfaceSubtle,
                      borderColor: posDiscountPct === pct ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[Typography.caption, { color: posDiscountPct === pct ? '#FFFFFF' : colors.text, fontWeight: '700' }]}>
                    {pct}%
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <DataCard style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>Subtotal</Text>
              <Text style={[Typography.body, { color: colors.text }]}>{formatCurrency(totals.rawSubtotal)}</Text>
            </View>
            {totals.discountAmt > 0 ? (
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.success }]}>Discount ({posDiscountPct}%)</Text>
                <Text style={[Typography.body, { color: colors.success }]}>-{formatCurrency(totals.discountAmt)}</Text>
              </View>
            ) : null}
            <View style={styles.rowBetween}>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>Sales Tax (8%)</Text>
              <Text style={[Typography.body, { color: colors.text }]}>{formatCurrency(totals.tax)}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>Grand Total</Text>
              <Text style={[Typography.h2, { color: colors.primary }]}>{formatCurrency(totals.grandTotal)}</Text>
            </View>
          </DataCard>

          <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>
            Select Simulated Payment Mode
          </Text>
          <View style={styles.payRow}>
            <View style={{ flex: 1 }}>
              <PrimaryButton label="Cash" compact onPress={() => handleCheckout('CASH')} />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton label="Card" compact onPress={() => handleCheckout('CARD')} />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton label="UPI" compact onPress={() => handleCheckout('UPI')} />
            </View>
          </View>
          <SecondaryButton label="Clear Basket" leftIcon="Trash2" onPress={clearPosCart} />
        </View>
      </BottomSheet>

      {/* Thermal Receipt Preview Sheet */}
      <BottomSheet
        visible={Boolean(receipt)}
        title={`POS Receipt • ${receipt?.orderNo ?? ''}`}
        subtitle="Simulated Thermal Invoice Preview"
        onClose={() => setReceipt(null)}
      >
        {receipt ? (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ gap: 6, borderStyle: 'dashed' }}>
              <Text style={[Typography.h3, { color: colors.text, textAlign: 'center' }]}>BUSINESSOS RETAIL POS</Text>
              <Text style={[Typography.caption, { color: colors.textMuted, textAlign: 'center' }]}>
                Order {receipt.orderNo} • {receipt.date} • Customer: {receipt.customerName}
              </Text>
              <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 6 }} />
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>Items Sold</Text>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{receipt.itemsCount}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>Subtotal</Text>
                <Text style={[Typography.body, { color: colors.text }]}>{formatCurrency(receipt.subtotal)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>Tax (8%)</Text>
                <Text style={[Typography.body, { color: colors.text }]}>{formatCurrency(receipt.tax)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text }]}>Paid ({receipt.paymentMethod})</Text>
                <Text style={[Typography.h2, { color: colors.success }]}>{formatCurrency(receipt.total)}</Text>
              </View>
            </DataCard>
            <PrimaryButton label="New Sale" leftIcon="Check" onPress={() => setReceipt(null)} />
          </View>
        ) : null}
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  catChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  plusCircle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cartDock: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 84,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    zIndex: 25,
  },
  cartDockInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  payPill: { backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  custInput: { minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 14 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  payRow: { flexDirection: 'row', gap: 8 },
});
