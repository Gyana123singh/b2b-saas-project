'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IPublicTenantResolution } from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { resolveTenantBranding, getContrastTextColor } from '@/lib/white-label';

export function PublicBrandShell({
  initialResolved,
  children,
}: {
  initialResolved?: IPublicTenantResolution | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { activeTenant, applyResolvedPublicTenant, hydrateBranding, isAuthenticated, user } =
    useAuthStore();

  useEffect(() => {
    hydrateBranding();
    if (initialResolved) {
      applyResolvedPublicTenant(initialResolved);
    }
  }, [initialResolved, applyResolvedPublicTenant, hydrateBranding]);

  // Dedicated Barina Jobs routes render their own full Marketplace / Portal navigation shell
  if (
    pathname?.startsWith('/jobs') ||
    pathname?.startsWith('/job-seeker') ||
    pathname?.startsWith('/employer') ||
    pathname?.startsWith('/career-advice') ||
    pathname?.startsWith('/about/jobs') ||
    pathname?.startsWith('/contact/jobs')
  ) {
    return <>{children}</>;
  }

  const resolvedBranding = initialResolved?.branding || resolveTenantBranding(activeTenant);
  const useCustomBrand =
    Boolean(initialResolved?.branding?.enabled) ||
    Boolean(
      activeTenant?.branding?.enabled &&
        typeof window !== 'undefined' &&
        (window.location.search.includes('domain=') || window.location.search.includes('tenant='))
    );
  const hideNavbar = useCustomBrand && Boolean(resolvedBranding.loginExperience?.hidePlatformNavbar);

  const brandName = useCustomBrand ? resolvedBranding.appName : 'Barina';
  const accentColor = useCustomBrand ? resolvedBranding.primaryColor : '#2563EB';
  const accentText = getContrastTextColor(accentColor);
  const hideBadge =
    Boolean(resolvedBranding.hidePlatformBadge) &&
    (initialResolved?.allowHidePlatformBadge ??
      activeTenant?.entitlements?.featureFlags?.hidePlatformBadgeAllowed ??
      false);

  return (
    <div className={`min-h-screen flex flex-col justify-between ${hideNavbar ? '' : 'bg-slate-50'}`}>
      {!hideNavbar && (
        <header className="border-b border-slate-200 bg-white/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2.5">
            {useCustomBrand ? (
              <>
                <div
                  style={{ backgroundColor: accentColor, color: accentText }}
                  className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-lg shadow-sm overflow-hidden"
                >
                  {resolvedBranding.logoUrl ? (
                    <img src={resolvedBranding.logoUrl} alt={brandName} className="w-full h-full object-cover" />
                  ) : (
                    brandName.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div>
                  <span className="font-extrabold text-lg tracking-tight text-slate-900">
                    {brandName}
                  </span>
                  {resolvedBranding.customDomain && (
                    <div className="text-[10px] font-mono text-slate-400 leading-none">
                      {resolvedBranding.customDomain}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/barina-logo.png"
                  alt="Barina"
                  className="h-11 w-auto object-contain"
                />
              </div>
            )}
          </Link>

          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-slate-600">
            {isAuthenticated && (
              <Link href="/dashboard" className="hover:text-blue-600 transition">Workspace</Link>
            )}
            {!useCustomBrand && (
              <>
                <Link href="/jobs" className="hover:text-indigo-600 transition font-semibold text-indigo-600">Barina Jobs</Link>
                <Link href="/job-seeker/dashboard" className="hover:text-blue-600 transition">Job Seeker</Link>
                <Link href="/employer/dashboard" className="hover:text-blue-600 transition">Employer</Link>
                <Link href="/industry" className="hover:text-blue-600 transition">Industries</Link>
                {isAuthenticated && user?.isPlatformAdmin && (
                  <Link href="/super-admin/dashboard" className="hover:text-red-600 transition text-red-500 font-semibold">Super Admin</Link>
                )}
              </>
            )}
            {isAuthenticated && (
              <Link href="/portal" className="hover:text-indigo-600 transition text-indigo-600 font-semibold">
                {useCustomBrand ? `${resolvedBranding.terminology.customerLabel} Portal` : 'Customer Portal'}
              </Link>
            )}
          </nav>

          <div className="flex items-center space-x-3">
            <Link
              href="/login"
              style={{ backgroundColor: accentColor, color: accentText }}
              className="text-sm font-semibold px-4 py-2 rounded-lg shadow-sm transition hover:opacity-90"
            >
              Sign In
            </Link>
          </div>
        </div>
        </header>
      )}

      <main className="flex-1 flex flex-col">{children}</main>

      {useCustomBrand && (
        <footer className="border-t border-slate-200 bg-white py-6">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>{resolvedBranding.footerText}</span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              {resolvedBranding.supportEmail && <span>{resolvedBranding.supportEmail}</span>}
              {resolvedBranding.supportPhone && <span>• {resolvedBranding.supportPhone}</span>}
              {!hideBadge && <span className="text-slate-400">Powered by Barina</span>}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
