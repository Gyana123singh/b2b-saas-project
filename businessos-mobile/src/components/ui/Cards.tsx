import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { Radii, Shadows, Typography } from '@/theme/tokens';
import { StatusBadge, BadgeTone } from './Badges';
import { renderIconSlot } from './LucideIcon';

export function StatCard({
  label,
  value,
  trend,
  trendTone = 'success',
  icon,
  style,
}: {
  label: string;
  value: string;
  trend?: string;
  trendTone?: BadgeTone;
  icon?: string | React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  const trendColor =
    trendTone === 'danger'
      ? colors.danger
      : trendTone === 'warning'
      ? colors.warning
      : trendTone === 'info'
      ? colors.info
      : colors.success;

  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
        Shadows.card,
        style,
      ]}
    >
      <View style={styles.rowBetween}>
        <Text style={[Typography.caption, { color: colors.textMuted, flex: 1 }]} numberOfLines={1}>
          {label}
        </Text>
        {renderIconSlot(icon, 18, colors.primary)}
      </View>
      <Text style={[Typography.h2, { color: colors.text, marginTop: 8 }]} numberOfLines={1}>
        {value}
      </Text>
      {trend ? (
        <Text style={[Typography.caption, { color: trendColor, marginTop: 4 }]} numberOfLines={1}>
          {trend}
        </Text>
      ) : null}
    </View>
  );
}

export function DataCard({
  children,
  onPress,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.dataCard,
          {
            backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
            borderColor: colors.border,
          },
          Shadows.card,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View
      style={[
        styles.dataCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
        Shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  meta,
  left,
  badge,
  badgeTone = 'neutral',
  right,
  onPress,
  showChevron = true,
  style,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  left?: React.ReactNode;
  badge?: string;
  badgeTone?: BadgeTone;
  right?: React.ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'none'}
      style={({ pressed }) => [
        styles.listItem,
        {
          backgroundColor: pressed && onPress ? colors.surfaceSubtle : colors.surface,
          borderColor: colors.border,
        },
        Shadows.card,
        style,
      ]}
    >
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[Typography.bodyMedium, { color: colors.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[Typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
        {meta ? (
          <Text style={[Typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      <View style={styles.listRight}>
        {badge ? <StatusBadge label={badge} tone={badgeTone} /> : null}
        {right}
        {onPress && showChevron ? <ChevronRight size={18} color={colors.textMuted} /> : null}
      </View>
    </Pressable>
  );
}

export function KanbanCard({
  title,
  subtitle,
  amountOrTag,
  priority,
  footerLeft,
  footerRight,
  onPress,
}: {
  title: string;
  subtitle: string;
  amountOrTag?: string;
  priority?: string;
  footerLeft?: string;
  footerRight?: React.ReactNode;
  onPress?: () => void;
}) {
  const { colors } = useAppTheme();
  const priorityTone: BadgeTone =
    priority === 'URGENT' || priority === 'HIGH'
      ? 'danger'
      : priority === 'MEDIUM'
      ? 'warning'
      : 'info';

  return (
    <DataCard onPress={onPress} style={{ gap: 8 }}>
      <View style={styles.rowBetween}>
        <Text style={[Typography.caption, { color: colors.primary, fontWeight: '700' }]} numberOfLines={1}>
          {subtitle}
        </Text>
        {priority ? <StatusBadge label={priority} tone={priorityTone} showIcon={false} /> : null}
      </View>
      <Text style={[Typography.bodyMedium, { color: colors.text }]}>{title}</Text>
      {amountOrTag ? (
        <Text style={[Typography.h3, { color: colors.text }]}>{amountOrTag}</Text>
      ) : null}
      {(footerLeft || footerRight) && (
        <View style={[styles.rowBetween, { paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }]}>
          <Text style={[Typography.caption, { color: colors.textMuted }]}>{footerLeft}</Text>
          {footerRight}
        </View>
      )}
    </DataCard>
  );
}

export function Timeline({
  items,
}: {
  items: { id: string; title: string; subtitle: string; timestamp: string; badge?: string }[];
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 14 }}>
      {items.map((item, idx) => (
        <View key={item.id} style={styles.timelineRow}>
          <View style={styles.timelineRail}>
            <View style={[styles.timelineDot, { backgroundColor: colors.primary }]} />
            {idx < items.length - 1 ? (
              <View style={[styles.timelineLine, { backgroundColor: colors.borderStrong }]} />
            ) : null}
          </View>
          <View
            style={[
              styles.timelineCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[Typography.bodyMedium, { color: colors.text, flex: 1 }]}>{item.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>{item.timestamp}</Text>
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
              {item.subtitle}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  statCard: {
    flex: 1,
    minWidth: 148,
    padding: 14,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  dataCard: {
    padding: 14,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radii.lg,
    borderWidth: 1,
    minHeight: 68,
  },
  listRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRail: {
    alignItems: 'center',
    width: 14,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 6,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  timelineCard: {
    flex: 1,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
});
