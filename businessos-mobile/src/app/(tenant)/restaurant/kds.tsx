import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/Feedback';
import { TabBar } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IKdsTicket } from '@/mocks/verticals';
import { useVerticalsStore } from '@/stores/verticals.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';
import { formatTimer } from '@/utils/format';

export default function RestaurantKdsScreen() {
  const { colors } = useAppTheme();
  const kdsTickets = useVerticalsStore((s) => s.kdsTickets);
  const advanceKdsTicket = useVerticalsStore((s) => s.advanceKdsTicket);
  const bumpKdsTicket = useVerticalsStore((s) => s.bumpKdsTicket);
  const tickKdsTimers = useVerticalsStore((s) => s.tickKdsTimers);
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState<'ALL' | IKdsTicket['status']>('ALL');

  useEffect(() => {
    const timer = setInterval(() => {
      tickKdsTimers();
    }, 1000);
    return () => clearInterval(timer);
  }, [tickKdsTimers]);

  const filtered = useMemo(() => {
    if (tab === 'ALL') return kdsTickets.filter((t) => t.status !== 'COMPLETED');
    return kdsTickets.filter((t) => t.status === tab);
  }, [kdsTickets, tab]);

  const statusTone = (status: IKdsTicket['status']) => {
    if (status === 'NEW') return 'danger' as const;
    if (status === 'PREPARING') return 'warning' as const;
    if (status === 'READY') return 'info' as const;
    return 'success' as const;
  };

  return (
    <ScreenShell
      title="Kitchen Display System"
      subtitle="Live Prep Timers, Course Notes & Bump Controls"
      showBack
      rightSlot={
        <StatusBadge
          label={`${kdsTickets.filter((k) => k.status !== 'COMPLETED').length} ACTIVE`}
          tone="danger"
        />
      }
    >
      <SimulatedBanner text="Simulated Kitchen Display — Live 1s Timers & Instant Pass/Bump State" />

      <TabBar
        tabs={[
          { key: 'ALL', label: 'Queue', badge: String(kdsTickets.filter((t) => t.status !== 'COMPLETED').length) },
          { key: 'NEW', label: 'New' },
          { key: 'PREPARING', label: 'Cooking' },
          { key: 'READY', label: 'Ready' },
          { key: 'COMPLETED', label: 'Bumped' },
        ]}
        activeKey={tab}
        onChange={(v) => setTab(v as 'ALL' | IKdsTicket['status'])}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="Kitchen Screen Clear"
          description="No active tickets in this lane right now."
          icon="Flame"
        />
      ) : (
        filtered.map((tkt) => {
          const isOverdue = tkt.elapsedSeconds >= 600 && tkt.status !== 'COMPLETED';
          return (
            <DataCard
              key={tkt.id}
              style={[
                { gap: Spacing.sm },
                isOverdue ? { borderColor: colors.danger, borderWidth: 1.5 } : undefined,
              ]}
            >
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[Typography.h2, { color: colors.text }]}>
                    {tkt.ticketNo} • {tkt.tableLabel}
                  </Text>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>
                    {tkt.orderType.replace('_', ' ')} • Server: {tkt.serverName}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <StatusBadge label={tkt.status} tone={statusTone(tkt.status)} />
                  <Text
                    style={[
                      Typography.bodyMedium,
                      {
                        color: isOverdue ? colors.danger : colors.primary,
                        fontFamily: Typography.mono,
                      },
                    ]}
                  >
                    {formatTimer(tkt.elapsedSeconds)}
                  </Text>
                </View>
              </View>

              <View style={[styles.dishBox, { backgroundColor: colors.surfaceSubtle }]}>
                {tkt.items.map((item, idx) => (
                  <View key={idx} style={{ gap: 2 }}>
                    <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                      {item.qty}x  {item.name}
                    </Text>
                    {item.note ? (
                      <Text style={[Typography.caption, { color: colors.danger, fontWeight: '700' }]}>
                        NOTE: {item.note}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>

              {tkt.status !== 'COMPLETED' ? (
                <View style={styles.btnRow}>
                  <View style={{ flex: 1 }}>
                    <PrimaryButton
                      label={
                        tkt.status === 'NEW'
                          ? 'Mark Preparing'
                          : tkt.status === 'PREPARING'
                            ? 'Mark Ready'
                            : 'Complete Pickup'
                      }
                      variant={tkt.status === 'READY' ? 'success' : 'primary'}
                      leftIcon="Flame"
                      onPress={() => {
                        advanceKdsTicket(tkt.id);
                        showToast('KDS Status Updated', `${tkt.ticketNo} advanced.`, 'success');
                      }}
                    />
                  </View>
                  <SecondaryButton
                    label="Bump"
                    leftIcon="Check"
                    onPress={() => {
                      bumpKdsTicket(tkt.id);
                      showToast('Ticket Bumped', `${tkt.ticketNo} moved to Completed.`, 'info');
                    }}
                  />
                </View>
              ) : null}
            </DataCard>
          );
        })
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  dishBox: { padding: 12, borderRadius: 12, gap: 8 },
  btnRow: { flexDirection: 'row', gap: 10 },
});
