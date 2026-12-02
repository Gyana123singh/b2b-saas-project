import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { DataCard } from '@/components/ui/Cards';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useVerticalsStore } from '@/stores/verticals.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatCurrency } from '@/utils/format';

export default function RealEstateCommissionsScreen() {
  const { colors } = useAppTheme();
  const brokers = useVerticalsStore((s) => s.brokers);

  const [dealVal, setDealVal] = useState('2450000');
  const [grossPct, setGrossPct] = useState(3.0);
  const [agentSplitPct, setAgentSplitPct] = useState(70);

  const calc = useMemo(() => {
    const val = Number(dealVal.replace(/[^0-9.]/g, '')) || 0;
    const gross = val * (grossPct / 100);
    const agentPayout = gross * (agentSplitPct / 100);
    const houseRetained = gross - agentPayout;
    return { val, gross, agentPayout, houseRetained };
  }, [dealVal, grossPct, agentSplitPct]);

  return (
    <ScreenShell title="Broker Commissions & Split" subtitle="Interactive Payout Calculator & Ledger" showBack>
      <SimulatedBanner text="Calculate Real-Time Brokerage & Agent Splits on Any Property Closing" />

      <DataCard style={{ gap: Spacing.md }}>
        <Text style={[Typography.h3, { color: colors.text }]}>Closing Commission Calculator</Text>
        <View style={{ gap: 6 }}>
          <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
            Transaction Value (USD)
          </Text>
          <TextInput
            value={dealVal}
            onChangeText={setDealVal}
            keyboardType="numeric"
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceSubtle }]}
          />
        </View>

        <View style={{ gap: 6 }}>
          <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
            Gross Brokerage Fee Rate
          </Text>
          <View style={styles.chipRow}>
            {[2.0, 2.5, 3.0, 4.0, 5.0].map((rate) => (
              <TouchableOpacity
                key={rate}
                onPress={() => setGrossPct(rate)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: grossPct === rate ? colors.primary : colors.surfaceSubtle,
                    borderColor: grossPct === rate ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[Typography.caption, { color: grossPct === rate ? '#FFFFFF' : colors.text, fontWeight: '700' }]}>
                  {rate}%
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={[Typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>
            Agent Split Tier ({agentSplitPct}% Agent / {100 - agentSplitPct}% Brokerage)
          </Text>
          <View style={styles.chipRow}>
            {[60, 70, 75, 80, 85].map((sp) => (
              <TouchableOpacity
                key={sp}
                onPress={() => setAgentSplitPct(sp)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: agentSplitPct === sp ? colors.primary : colors.surfaceSubtle,
                    borderColor: agentSplitPct === sp ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[Typography.caption, { color: agentSplitPct === sp ? '#FFFFFF' : colors.text, fontWeight: '700' }]}>
                  {sp}/{100 - sp}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.resultBox, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
          <View style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>Gross Fee ({grossPct}%)</Text>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>{formatCurrency(calc.gross)}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={[Typography.bodyMedium, { color: colors.primary }]}>Agent Net Payout ({agentSplitPct}%)</Text>
            <Text style={[Typography.h2, { color: colors.primary }]}>{formatCurrency(calc.agentPayout)}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>Brokerage Retained</Text>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>{formatCurrency(calc.houseRetained)}</Text>
          </View>
        </View>
      </DataCard>

      <Text style={[Typography.h3, { color: colors.text }]}>Year-to-Date Broker Payout Ledger</Text>
      {brokers.map((b) => {
        const ytdComm = Math.round(b.closedVolume * (b.commissionRatePct / 100));
        return (
          <DataCard key={b.id} style={{ gap: 4 }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>{b.name}</Text>
              <StatusBadge label={formatCurrency(ytdComm)} tone="success" />
            </View>
            <Text style={[Typography.caption, { color: colors.textMuted }]}>
              {b.dealsClosed} Deals • Closed {formatCurrency(b.closedVolume)} @ {b.commissionRatePct}%
            </Text>
          </DataCard>
        );
      })}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 46, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, fontSize: 16, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  resultBox: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
