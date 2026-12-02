import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAuthStore } from '@/stores/auth.store';
import { ConfirmationDialog, ToastContainer } from '@/components/ui/Feedback';

SplashScreen.preventAutoHideAsync().catch(() => { });

export default function RootLayout() {
  const { colors, isDark } = useAppTheme();
  const isHydrated = useAuthStore((s) => s.isHydrated);

  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => { });
    }, 250);
    return () => clearTimeout(timer);
  }, [isHydrated]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade_from_bottom',
            contentStyle: { backgroundColor: colors.background },
          }}
        />
        <ToastContainer />
        <ConfirmationDialog />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
