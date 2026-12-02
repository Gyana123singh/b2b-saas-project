import { Platform } from 'react-native';
import { IndustryType } from '@/types/domain';

export type ThemeMode = 'light' | 'dark' | 'system';

export const INDUSTRY_COLORS: Record<
  IndustryType | 'SUPER_ADMIN',
  {
    accent: string;
    soft: string;
    softDark: string;
    gradientEnd: string;
    label: string;
    badge: string;
  }
> = {
  [IndustryType.EDUCATION]: {
    accent: '#4F46E5',
    soft: '#EEF2FF',
    softDark: 'rgba(79, 70, 229, 0.18)',
    gradientEnd: '#6366F1',
    label: 'School Management (K-12)',
    badge: 'School OS',
  },
  [IndustryType.RESIDENTIAL_COLLEGE]: {
    accent: '#0F766E',
    soft: '#F0FDFA',
    softDark: 'rgba(15, 118, 110, 0.22)',
    gradientEnd: '#14B8A6',
    label: 'Residential College ERP',
    badge: 'Campus OS',
  },
  [IndustryType.HEALTHCARE]: {
    accent: '#0284C7',
    soft: '#E0F2FE',
    softDark: 'rgba(2, 132, 199, 0.18)',
    gradientEnd: '#0EA5E9',
    label: 'Healthcare & Clinics',
    badge: 'Clinical EHR',
  },
  [IndustryType.REAL_ESTATE]: {
    accent: '#059669',
    soft: '#ECFDF5',
    softDark: 'rgba(5, 150, 105, 0.18)',
    gradientEnd: '#10B981',
    label: 'Real Estate',
    badge: 'PropTech OS',
  },
  [IndustryType.RETAIL_WHOLESALE]: {
    accent: '#2563EB',
    soft: '#EFF6FF',
    softDark: 'rgba(37, 99, 235, 0.18)',
    gradientEnd: '#3B82F6',
    label: 'Retail & Wholesale',
    badge: 'OmniPOS OS',
  },
  [IndustryType.RESTAURANT_HOTEL]: {
    accent: '#D97706',
    soft: '#FEF3C7',
    softDark: 'rgba(217, 119, 6, 0.18)',
    gradientEnd: '#F59E0B',
    label: 'Restaurant & Hotel',
    badge: 'Hospitality OS',
  },
  [IndustryType.SERVICE_AGENCY]: {
    accent: '#7C3AED',
    soft: '#F5F3FF',
    softDark: 'rgba(124, 58, 237, 0.18)',
    gradientEnd: '#8B5CF6',
    label: 'Digital & Service Agency',
    badge: 'Agency OS',
  },
  SUPER_ADMIN: {
    accent: '#0F172A',
    soft: '#E2E8F0',
    softDark: 'rgba(99, 102, 241, 0.22)',
    gradientEnd: '#334155',
    label: 'Super Admin Control Plane',
    badge: 'Root Governance',
  },
};

export interface ThemePalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  tabBarBg: string;
  overlay: string;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return `rgba(79, 70, 229, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getRelativeLuminance(hex: string): number {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return 0.2;
  const channels = [clean.slice(0, 2), clean.slice(2, 4), clean.slice(4, 6)].map((part) => {
    const s = parseInt(part, 16) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function getContrastTextColor(hex: string): '#FFFFFF' | '#0F172A' {
  return getRelativeLuminance(hex) > 0.45 ? '#0F172A' : '#FFFFFF';
}

export function getThemePalette(
  mode: 'light' | 'dark',
  industryAccent: string,
  industrySoftLight: string,
  industrySoftDark: string
): ThemePalette {
  if (mode === 'dark') {
    const primary = industryAccent === '#0F172A' ? '#6366F1' : industryAccent;
    return {
      mode: 'dark',
      background: '#090D16',
      surface: '#111827',
      surfaceElevated: '#1A2234',
      surfaceSubtle: '#161F30',
      text: '#F8FAFC',
      textSecondary: '#CBD5E1',
      textMuted: '#94A3B8',
      border: '#1F2937',
      borderStrong: '#334155',
      primary,
      primarySoft: industrySoftDark,
      primaryText: getContrastTextColor(primary),
      success: '#22C55E',
      successSoft: 'rgba(34, 197, 94, 0.16)',
      warning: '#F59E0B',
      warningSoft: 'rgba(245, 158, 11, 0.16)',
      danger: '#EF4444',
      dangerSoft: 'rgba(239, 68, 68, 0.16)',
      info: '#38BDF8',
      infoSoft: 'rgba(56, 189, 248, 0.16)',
      tabBarBg: '#0F172A',
      overlay: 'rgba(2, 6, 23, 0.72)',
    };
  }

  return {
    mode: 'light',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceSubtle: '#F1F5F9',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    primary: industryAccent,
    primarySoft: industrySoftLight,
    primaryText: getContrastTextColor(industryAccent),
    success: '#16A34A',
    successSoft: '#DCFCE7',
    warning: '#D97706',
    warningSoft: '#FEF3C7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    info: '#2563EB',
    infoSoft: '#DBEAFE',
    tabBarBg: '#FFFFFF',
    overlay: 'rgba(15, 23, 42, 0.45)',
  };
}

export const Spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const Typography = {
  h1: { fontSize: 26, lineHeight: 32, fontWeight: '700' as const, letterSpacing: -0.5 },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 16, lineHeight: 22, fontWeight: '700' as const, letterSpacing: -0.2 },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  bodyMedium: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
  micro: { fontSize: 10, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 0.4 },
  mono: Platform.select({
    ios: 'ui-monospace',
    android: 'monospace',
    default: 'monospace',
  }),
};

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
    },
    android: {
      elevation: 6,
    },
    default: {},
  }),
};

export const TouchTarget = {
  minHeight: 44,
  buttonHeight: 48,
  compactHeight: 44,
};
