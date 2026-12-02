import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { FloatingActionButton, PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { ProgressIndicator } from '@/components/ui/Feedback';
import { FormField, SelectField } from '@/components/ui/Inputs';
import { BottomSheet } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { DealSchema } from '@/schemas/validation';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

type DealForm = z.infer<typeof DealSchema>;

export default function CrmDealsScreen() {
  const { colors } = useAppTheme();
  const deals = usePlatformStore((s) => s.deals);
  const addDeal = usePlatformStore((s) => s.addDeal);
  const advanceDealStage = usePlatformStore((s) => s.advanceDealStage);
  const deleteDeal = usePlatformStore((s) => s.deleteDeal);
  const showToast = useUiStore((s) => s.showToast);

  const [open, setOpen] = useState(false);

  const metrics = useMemo(() => {
    const total = deals.reduce((acc, d) => acc + d.amount, 0);
    const weighted = Math.round(deals.reduce((acc, d) => acc + d.amount * (d.probability / 100), 0));
    return { total, weighted };
  }, [deals]);

  const { control, handleSubmit, reset } = useForm<DealForm>({
    resolver: zodResolver(DealSchema),
    defaultValues: {
      title: '',
      company: '',
      amount: '45000',
      stage: 'QUALIFIED',
      closeDate: '2026-12-30',
    },
  });

  const onAdd = handleSubmit((vals) => {
    addDeal({
      title: vals.title,
      company: vals.company,
      amount: Number(vals.amount),
      stage: vals.stage,
      closeDate: vals.closeDate,
    });
    showToast('Deal Created', `${vals.title} added to forecast.`, 'success');
    reset();
    setOpen(false);
  });

  return (
    <ScreenShell
      title="Deals Pipeline"
      subtitle="Weighted Revenue Forecast & Stage Velocity"
      showBack
      floatingSlot={<FloatingActionButton icon="Plus" label="New Deal" onPress={() => setOpen(true)} />}
    >
      <SimulatedBanner text="Tap Advance Stage on Any Deal to Move Toward Closed Won" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Open Pipeline" value={formatCurrency(metrics.total)} trend={`${deals.length} active deals`} trendTone="info" icon="DollarSign" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard label="Weighted Forecast" value={formatCurrency(metrics.weighted)} trend="Probability adjusted" trendTone="success" icon="TrendingUp" />
        </View>
      </View>

      {deals.map((deal) => (
        <DataCard key={deal.id} style={{ gap: Spacing.sm }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{deal.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {deal.company} • Close {deal.closeDate} • {deal.owner}
              </Text>
            </View>
            <StatusBadge label={deal.stage} tone={deal.stage === 'WON' ? 'success' : 'primary'} />
          </View>

          <Text style={[Typography.h2, { color: colors.primary }]}>{formatCurrency(deal.amount)}</Text>

          <ProgressIndicator
            progress={deal.probability}
            label={`Win Probability (${deal.probability}%)`}
          />

          <View style={styles.btnRow}>
            {deal.stage !== 'WON' ? (
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Advance Stage"
                  compact
                  leftIcon="ArrowUp"
                  onPress={() => {
                    advanceDealStage(deal.id);
                    showToast('Stage Advanced', `${deal.title} moved forward.`, 'success');
                  }}
                />
              </View>
            ) : null}
            <SecondaryButton
              label="Remove"
              compact
              leftIcon="Trash2"
              onPress={() => {
                deleteDeal(deal.id);
                showToast('Deal Removed', deal.title);
              }}
            />
          </View>
        </DataCard>
      ))}

      <BottomSheet visible={open} title="Create Revenue Deal" subtitle="Validated with Zod DealSchema" onClose={() => setOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={control} name="title" label="Deal Title" placeholder="e.g. Multi-Branch POS Upgrade" />
          <FormField control={control} name="company" label="Account / Company" />
          <FormField control={control} name="amount" label="Amount (USD)" keyboardType="numeric" />
          <SelectField
            control={control}
            name="stage"
            label="Initial Stage"
            options={[
              { label: 'DISCOVERY', value: 'DISCOVERY' },
              { label: 'QUALIFIED', value: 'QUALIFIED' },
              { label: 'PROPOSAL', value: 'PROPOSAL' },
              { label: 'NEGOTIATION', value: 'NEGOTIATION' },
              { label: 'WON', value: 'WON' },
            ]}
          />
          <FormField control={control} name="closeDate" label="Target Close Date" placeholder="2026-12-30" />
          <PrimaryButton label="Create Deal" onPress={onAdd} />
        </View>
      </BottomSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  btnRow: { flexDirection: 'row', gap: 10 },
});
