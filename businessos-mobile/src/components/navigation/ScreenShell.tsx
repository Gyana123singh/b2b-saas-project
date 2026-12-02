import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/hooks/use-app-theme';
import { AppHeader } from './AppHeader';
import { BottomNavigation } from './BottomNavigation';

export function ScreenShell({
  title,
  subtitle,
  showBack = false,
  showBottomNav = true,
  showContextPills = true,
  scrollable = true,
  forceSuperAdmin = false,
  rightSlot,
  floatingSlot,
  contentStyle,
  children,
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  showBottomNav?: boolean;
  showContextPills?: boolean;
  scrollable?: boolean;
  forceSuperAdmin?: boolean;
  rightSlot?: React.ReactNode;
  floatingSlot?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme(forceSuperAdmin);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <AppHeader
        title={title}
        subtitle={subtitle}
        showBack={showBack}
        showContextPills={showContextPills}
        rightSlot={rightSlot}
        forceSuperAdmin={forceSuperAdmin}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {scrollable ? (
          <ScrollView
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scrollContent, contentStyle]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
        )}
      </KeyboardAvoidingView>

      {floatingSlot}
      {showBottomNav ? <BottomNavigation forceSuperAdmin={forceSuperAdmin} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
});
