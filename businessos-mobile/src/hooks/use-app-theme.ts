import { useColorScheme } from 'react-native';
import { getThemePalette, hexToRgba, INDUSTRY_COLORS, ThemePalette } from '@/theme/tokens';
import { useThemeStore } from '@/stores/theme.store';
import { useAuthStore } from '@/stores/auth.store';
import { IndustryType, IWhiteLabelBranding } from '@/types/domain';
import { resolveMobileBranding } from '@/utils/branding';

export function useAppTheme(forceSuperAdmin = false): {
  colors: ThemePalette;
  isDark: boolean;
  industryColor: typeof INDUSTRY_COLORS[IndustryType];
  branding: IWhiteLabelBranding | null;
} {
  const systemScheme = useColorScheme();
  const mode = useThemeStore((s) => s.mode);
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);
  const tenants = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);

  const resolvedMode: 'light' | 'dark' =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const isSuperAdmin = forceSuperAdmin || activeRoleId === 'SUPER_ADMIN';
  const activeTenant = tenants.find((t) => t.id === activeTenantId) ?? null;
  const branding = !isSuperAdmin ? resolveMobileBranding(activeTenant) : null;

  const baseBrand = isSuperAdmin
    ? INDUSTRY_COLORS.SUPER_ADMIN
    : INDUSTRY_COLORS[activeIndustry] ?? INDUSTRY_COLORS[IndustryType.EDUCATION];

  const brand =
    branding && branding.enabled
      ? {
          ...baseBrand,
          accent: branding.primaryColor || baseBrand.accent,
          soft: hexToRgba(branding.primaryColor || baseBrand.accent, 0.12),
          softDark: hexToRgba(branding.primaryColor || baseBrand.accent, 0.22),
          label: branding.appName || baseBrand.label,
          badge: branding.terminology.workspaceLabel || baseBrand.badge,
        }
      : baseBrand;

  const colors = getThemePalette(resolvedMode, brand.accent, brand.soft, brand.softDark);

  return {
    colors,
    isDark: resolvedMode === 'dark',
    industryColor: brand,
    branding,
  };
}
