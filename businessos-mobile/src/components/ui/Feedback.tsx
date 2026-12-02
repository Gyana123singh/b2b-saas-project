import React, { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { AlertTriangle, CheckCircle2, Inbox, Info, X, XCircle } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useThemeStore } from '@/stores/theme.store';
import { useUiStore } from '@/stores/ui.store';
import { Radii, Shadows, Typography } from '@/theme/tokens';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { renderIconSlot } from './LucideIcon';

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: string | React.ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.stateBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
        {icon ? renderIconSlot(icon, 26, colors.primary) : <Inbox size={26} color={colors.primary} />}
      </View>
      <Text style={[Typography.h3, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <PrimaryButton label={actionLabel} onPress={onAction} compact style={{ marginTop: 8 }} />
      ) : null}
    </View>
  );
}

export function ErrorState({
  title = 'Unable to load view',
  description = 'Something went wrong while rendering local data.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.stateBox, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
      <View style={[styles.iconCircle, { backgroundColor: colors.dangerSoft }]}>
        <AlertTriangle size={26} color={colors.danger} />
      </View>
      <Text style={[Typography.h3, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      <Text style={[Typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
        {description}
      </Text>
      {onRetry ? (
        <SecondaryButton label="Try Again" onPress={onRetry} compact style={{ marginTop: 8 }} />
      ) : null}
    </View>
  );
}

export function LoadingSkeleton({ height = 72, borderRadius = 14 }: { height?: number; borderRadius?: number }) {
  const { colors } = useAppTheme();
  const reducedMotion = useThemeStore((s) => s.reducedMotion);
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    if (!reducedMotion) {
      opacity.value = withRepeat(withTiming(1, { duration: 850 }), -1, true);
    }
  }, [reducedMotion, opacity]);

  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      style={[
        { height, borderRadius, backgroundColor: colors.surfaceSubtle },
        anim,
      ]}
    />
  );
}

export function ProgressIndicator({
  progress,
  label,
  color,
}: {
  progress: number;
  label?: string;
  color?: string;
}) {
  const { colors } = useAppTheme();
  const clamped = Math.max(0, Math.min(100, progress));
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <View style={styles.rowBetween}>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>{label}</Text>
          <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>
            {Math.round(clamped)}%
          </Text>
        </View>
      ) : null}
      <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSubtle }]}>
        <View
          style={[
            styles.progressFill,
            { width: `${clamped}%`, backgroundColor: color ?? colors.primary },
          ]}
        />
      </View>
    </View>
  );
}

export function ToastContainer() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);
  const { colors } = useAppTheme();

  if (toasts.length === 0) return null;

  return (
    <View pointerEvents="box-none" style={styles.toastWrapper}>
      {toasts.map((t) => {
        const iconMap = {
          success: { color: colors.success, Icon: CheckCircle2 },
          warning: { color: colors.warning, Icon: AlertTriangle },
          error: { color: colors.danger, Icon: XCircle },
          info: { color: colors.info, Icon: Info },
        };
        const { color, Icon } = iconMap[t.variant];

        return (
          <Animated.View
            key={t.id}
            entering={FadeInDown.duration(180)}
            exiting={FadeOutUp.duration(150)}
            style={[
              styles.toastCard,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              Shadows.floating,
            ]}
          >
            <Icon size={20} color={color} />
            <View style={{ flex: 1 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{t.title}</Text>
              {t.message ? (
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>{t.message}</Text>
              ) : null}
            </View>
            <Pressable onPress={() => dismiss(t.id)} hitSlop={10} accessibilityLabel="Dismiss notification">
              <X size={16} color={colors.textMuted} />
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

export function ConfirmationDialog() {
  const dialog = useUiStore((s) => s.confirmDialog);
  const close = useUiStore((s) => s.closeConfirm);
  const { colors } = useAppTheme();

  if (!dialog) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={[styles.dialogOverlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.dialogBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[Typography.h3, { color: colors.text }]}>{dialog.title}</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{dialog.message}</Text>
          <View style={styles.dialogActions}>
            <SecondaryButton
              label={dialog.cancelLabel ?? 'Cancel'}
              onPress={close}
              compact
              style={{ flex: 1 }}
            />
            <PrimaryButton
              label={dialog.confirmLabel ?? 'Confirm'}
              variant={dialog.destructive ? 'danger' : 'primary'}
              compact
              style={{ flex: 1 }}
              onPress={() => {
                const fn = dialog.onConfirm;
                close();
                fn();
              }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  stateBox: {
    padding: 24,
    borderRadius: Radii.xl,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTrack: {
    height: 8,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  toastWrapper: {
    position: 'absolute',
    top: 56,
    left: 16,
    right: 16,
    gap: 8,
    zIndex: 999,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  dialogOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialogBox: {
    width: '100%',
    maxWidth: 400,
    padding: 20,
    borderRadius: Radii.xl,
    borderWidth: 1,
    gap: 12,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
});
