import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useAppTheme } from '@/hooks/use-app-theme';
import { Radii, TouchTarget, Typography } from '@/theme/tokens';
import { SecondaryButton } from './Buttons';

export function BottomSheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetRoot}
      >
        <Pressable
          style={[styles.backdrop, { backgroundColor: colors.overlay }]}
          onPress={onClose}
        />
        <View style={[styles.sheetBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{title}</Text>
              {subtitle ? (
                <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeTap}
              accessibilityRole="button"
              accessibilityLabel="Close sheet"
            >
              <X size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function FullScreenModal({
  visible,
  title,
  onClose,
  rightAction,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={[styles.fsHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <Pressable
            onPress={onClose}
            style={styles.closeTap}
            accessibilityRole="button"
            accessibilityLabel="Close modal"
          >
            <X size={22} color={colors.text} />
          </Pressable>
          <Text style={[Typography.h3, { color: colors.text, flex: 1 }]} numberOfLines={1}>
            {title}
          </Text>
          {rightAction}
        </View>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {children}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export function FilterSheet({
  visible,
  title = 'Filter Options',
  options,
  selectedValue,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title?: string;
  options: { label: string; value: string }[];
  selectedValue: string;
  onSelect: (val: string) => void;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <View style={{ gap: 8 }}>
        {options.map((opt) => {
          const active = opt.value === selectedValue;
          return (
            <Pressable
              key={opt.value}
              onPress={() => {
                onSelect(opt.value);
                onClose();
              }}
              style={[
                styles.optionRow,
                {
                  backgroundColor: active ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  Typography.bodyMedium,
                  { color: active ? colors.primary : colors.text },
                ]}
              >
                {opt.label}
              </Text>
              {active ? <Check size={18} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

export function SortSheet(props: {
  visible: boolean;
  options: { label: string; value: string }[];
  selectedValue: string;
  onSelect: (val: string) => void;
  onClose: () => void;
}) {
  return <FilterSheet {...props} title="Sort By" />;
}

export function TabBar({
  tabs,
  activeKey,
  onChange,
}: {
  tabs: { key: string; label: string; badge?: string }[];
  activeKey: string;
  onChange: (key: string) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tabScroll}
    >
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(tab.key)}
            style={[
              styles.tabPill,
              {
                backgroundColor: active ? colors.primary : colors.surface,
                borderColor: active ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                Typography.caption,
                { color: active ? colors.primaryText : colors.textSecondary, fontWeight: '700' },
              ]}
            >
              {tab.label}
            </Text>
            {tab.badge ? (
              <View
                style={[
                  styles.tabBadge,
                  { backgroundColor: active ? 'rgba(255,255,255,0.22)' : colors.surfaceSubtle },
                ]}
              >
                <Text
                  style={[
                    Typography.micro,
                    { color: active ? colors.primaryText : colors.textMuted },
                  ]}
                >
                  {tab.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SegmentedControl({
  options,
  value,
  onChange,
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.segmentWrap, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            style={[
              styles.segmentItem,
              active && { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text
              style={[
                Typography.caption,
                { color: active ? colors.primary : colors.textSecondary, fontWeight: '700' },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.paginationRow}>
      <SecondaryButton
        label="Prev"
        compact
        disabled={page <= 1}
        leftIcon={<ChevronLeft size={16} color={colors.text} />}
        onPress={() => onPageChange(Math.max(1, page - 1))}
      />
      <Text style={[Typography.caption, { color: colors.textSecondary }]}>
        Page {page} of {Math.max(1, totalPages)}
      </Text>
      <SecondaryButton
        label="Next"
        compact
        disabled={page >= totalPages}
        rightIcon={<ChevronRight size={16} color={colors.text} />}
        onPress={() => onPageChange(Math.min(totalPages, page + 1))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheetBox: {
    maxHeight: '86%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  closeTap: {
    width: TouchTarget.minHeight,
    height: TouchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  tabScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  tabBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 38,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
});
