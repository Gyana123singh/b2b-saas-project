import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { SecondaryButton } from '@/components/ui/Buttons';
import { DataCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/Feedback';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function TenantNotificationsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const notifications = usePlatformStore((s) => s.notifications);
  const markNotificationRead = usePlatformStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = usePlatformStore((s) => s.markAllNotificationsRead);
  const showToast = useUiStore((s) => s.showToast);

  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'APPROVAL' | 'ALERT'>('ALL');

  const items = useMemo(() => {
    return notifications.filter((n) => {
      const relevant = n.industry === 'ALL' || n.industry === activeIndustry || n.category === 'FINANCE';
      if (!relevant) return false;
      if (filter === 'UNREAD') return !n.isRead;
      if (filter === 'APPROVAL') return n.category === 'APPROVAL';
      if (filter === 'ALERT') return n.category === 'ALERT';
      return true;
    });
  }, [notifications, activeIndustry, filter]);

  const unreadCount = items.filter((i) => !i.isRead).length;

  return (
    <ScreenShell
      title="Notifications & Inbox"
      subtitle={`${unreadCount} Unread Alerts in Workspace`}
      rightSlot={
        unreadCount > 0 ? (
          <SecondaryButton
            label="Mark All Read"
            leftIcon="Check"
            compact
            onPress={() => {
              markAllNotificationsRead();
              showToast('Inbox Cleared', 'All alerts marked as read.', 'success');
            }}
          />
        ) : undefined
      }
    >
      <SimulatedBanner text="Simulated Real-Time Notifications & Deep Links" />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All' },
          { key: 'UNREAD', label: `Unread (${unreadCount})` },
          { key: 'APPROVAL', label: 'Approvals' },
          { key: 'ALERT', label: 'Alerts' },
        ]}
        value={filter}
        onChange={(v) => setFilter(v as 'ALL' | 'UNREAD' | 'APPROVAL' | 'ALERT')}
      />

      {items.length === 0 ? (
        <EmptyState
          title="All Caught Up"
          description="No unread notifications match this filter."
          icon="Bell"
        />
      ) : (
        items.map((item) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.85}
            onPress={() => {
              markNotificationRead(item.id);
              if (item.targetRoute) {
                router.push(item.targetRoute as never);
              }
            }}
          >
            <DataCard
              style={[
                { gap: Spacing.xs },
                !item.isRead ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined,
              ]}
            >
              <View style={styles.row}>
                <View style={[styles.iconCircle, { backgroundColor: item.isRead ? colors.surfaceSubtle : colors.primarySoft }]}>
                  <LucideIcon
                    name={item.category === 'ALERT' ? 'AlertTriangle' : item.category === 'APPROVAL' ? 'FileCheck' : 'Bell'}
                    size={18}
                    color={item.isRead ? colors.textMuted : colors.primary}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.titleRow}>
                    <Text style={[Typography.bodyMedium, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {!item.isRead ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
                  </View>
                  <Text style={[Typography.caption, { color: colors.textSecondary }]}>{item.body}</Text>
                </View>
              </View>
              <View style={styles.footerRow}>
                <StatusBadge label={item.category} tone={item.category === 'ALERT' ? 'danger' : 'info'} showIcon={false} />
                <Text style={[Typography.caption, { color: colors.textMuted }]}>{item.timestamp}</Text>
              </View>
            </DataCard>
          </TouchableOpacity>
        ))
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
});
