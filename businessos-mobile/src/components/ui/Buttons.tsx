import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useThemeStore } from '@/stores/theme.store';
import { Radii, Shadows, TouchTarget, Typography } from '@/theme/tokens';
import { triggerHaptic } from '@/utils/format';
import { renderIconSlot } from './LucideIcon';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface BaseBtnProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: string | React.ReactNode;
  rightIcon?: string | React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  variant?: 'primary' | 'danger' | 'success';
  compact?: boolean;
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
  leftIcon,
  rightIcon,
  style,
  accessibilityHint,
  variant = 'primary',
  compact = false,
}: BaseBtnProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useThemeStore((s) => s.reducedMotion);
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bgColor =
    variant === 'danger' ? colors.danger : variant === 'success' ? colors.success : colors.primary;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      disabled={disabled || loading}
      onPressIn={() => {
        if (!reducedMotion) scale.set(withSpring(0.97));
      }}
      onPressOut={() => {
        if (!reducedMotion) scale.set(withSpring(1));
      }}
      onPress={() => {
        triggerHaptic('light');
        onPress();
      }}
      style={[
        styles.baseBtn,
        {
          backgroundColor: bgColor,
          minHeight: compact ? TouchTarget.compactHeight : TouchTarget.buttonHeight,
          opacity: disabled ? 0.5 : 1,
        },
        animStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primaryText} size="small" />
      ) : (
        <View style={styles.row}>
          {renderIconSlot(leftIcon, 16, colors.primaryText)}
          <Text style={[styles.primaryText, { color: colors.primaryText }]}>{label}</Text>
          {renderIconSlot(rightIcon, 16, colors.primaryText)}
        </View>
      )}
    </AnimatedPressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled,
  loading,
  leftIcon,
  rightIcon,
  style,
  accessibilityHint,
  compact = false,
}: Omit<BaseBtnProps, 'variant'>) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled || loading) }}
      disabled={disabled || loading}
      onPress={() => {
        triggerHaptic('light');
        onPress();
      }}
      style={({ pressed }) => [
        styles.baseBtn,
        {
          backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
          borderColor: colors.borderStrong,
          borderWidth: 1,
          minHeight: compact ? TouchTarget.compactHeight : TouchTarget.buttonHeight,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} size="small" />
      ) : (
        <View style={styles.row}>
          {renderIconSlot(leftIcon, 16, colors.text)}
          <Text style={[styles.primaryText, { color: colors.text }]}>{label}</Text>
          {renderIconSlot(rightIcon, 16, colors.text)}
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  style,
  filled = false,
}: {
  icon: string | React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  filled?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        triggerHaptic('light');
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          backgroundColor: filled
            ? colors.primarySoft
            : pressed
            ? colors.surfaceSubtle
            : colors.surface,
          borderColor: colors.border,
          borderWidth: filled ? 0 : 1,
        },
        style,
      ]}
    >
      {renderIconSlot(icon, 18, filled ? colors.primary : colors.text)}
    </Pressable>
  );
}

export function FloatingActionButton({
  icon,
  label,
  onPress,
}: {
  icon: string | React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        triggerHaptic('medium');
        onPress();
      }}
      style={({ pressed }) => [
        styles.fab,
        {
          backgroundColor: colors.primary,
          opacity: pressed ? 0.9 : 1,
        },
        Shadows.floating,
      ]}
    >
      {renderIconSlot(icon, 18, colors.primaryText)}
      <Text style={[Typography.bodyMedium, { color: colors.primaryText }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  baseBtn: {
    borderRadius: Radii.md,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  iconBtn: {
    width: TouchTarget.minHeight,
    height: TouchTarget.minHeight,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 50,
    paddingHorizontal: 18,
    borderRadius: Radii.full,
    zIndex: 20,
  },
});
