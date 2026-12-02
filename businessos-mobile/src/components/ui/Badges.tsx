import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Sparkles,
  XCircle,
} from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { Radii, Typography } from '@/theme/tokens';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary';

export function StatusBadge({
  label,
  tone = 'neutral',
  showIcon = true,
}: {
  label: string;
  tone?: BadgeTone;
  showIcon?: boolean;
}) {
  const { colors } = useAppTheme();

  const toneMap: Record<BadgeTone, { bg: string; fg: string; Icon: any }> = {
    success: { bg: colors.successSoft, fg: colors.success, Icon: CheckCircle2 },
    warning: { bg: colors.warningSoft, fg: colors.warning, Icon: Clock },
    danger: { bg: colors.dangerSoft, fg: colors.danger, Icon: XCircle },
    info: { bg: colors.infoSoft, fg: colors.info, Icon: Info },
    primary: { bg: colors.primarySoft, fg: colors.primary, Icon: Sparkles },
    neutral: { bg: colors.surfaceSubtle, fg: colors.textSecondary, Icon: AlertCircle },
  };

  const { bg, fg, Icon } = toneMap[tone];

  return (
    <View
      accessible
      accessibilityLabel={`Status: ${label}`}
      style={[styles.badge, { backgroundColor: bg }]}
    >
      {showIcon && <Icon size={12} color={fg} strokeWidth={2.4} />}
      <Text style={[Typography.micro, { color: fg }]} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

export function Avatar({
  initials,
  size = 40,
  bgColor,
  textColor,
}: {
  initials: string;
  size?: number;
  bgColor?: string;
  textColor?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size * 0.34,
          backgroundColor: bgColor ?? colors.primarySoft,
        },
      ]}
    >
      <Text
        style={{
          color: textColor ?? colors.primary,
          fontWeight: '700',
          fontSize: Math.max(11, Math.round(size * 0.36)),
        }}
      >
        {initials.slice(0, 2).toUpperCase()}
      </Text>
    </View>
  );
}

export function SimulatedBanner({ text = 'Simulated local demo data — persists on device' }: { text?: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.simBanner, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
      <Sparkles size={14} color={colors.primary} />
      <Text style={[Typography.caption, { color: colors.primary, flex: 1 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.full,
    alignSelf: 'flex-start',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  simBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
});
