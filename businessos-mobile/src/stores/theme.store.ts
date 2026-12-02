import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ThemeMode } from '@/theme/tokens';

interface ThemeState {
  mode: ThemeMode;
  reducedMotion: boolean;
  setMode: (mode: ThemeMode) => void;
  setReducedMotion: (val: boolean) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'light',
      reducedMotion: false,
      setMode: (mode) => set({ mode }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
    }),
    {
      name: 'businessos-theme-prefs',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
