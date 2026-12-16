'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useStaffDirectoryStore } from '@/store/staff-directory-store';
import { INDUSTRY_ROLES } from '@/config/industry-config';
import { IndustryType, IPublicTenantResolution } from '@businessos/shared';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Layers,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  doesTenantMatchScopedDomain,
  getContrastTextColor,
  getScopedCustomDomainFromBrowser,
  hexToRgba,
  isPlatformRootHostClient,
  normalizeClientHost,
  resolveLoginExperience,
  resolveTenantBranding,
} from '@/lib/white-label';
import { CustomVisibleFieldsBar } from '@/components/branding/CustomVisibleFieldsBar';
import { AuthLeftPanel } from '@/components/auth/AuthLeftPanel';
import { apiClient } from '@/lib/api-client';
import {
  authenticateLocalIndustryAccount,
  resolvePostLoginRoute,
} from '@/lib/unified-auth';

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const domainParam = searchParams.get('domain');
  const tenantParam = searchParams.get('tenant');
  const domainMismatchParam = searchParams.get('domain_mismatch');

  const browserCustomDomain =
    typeof window !== 'undefined' ? getScopedCustomDomainFromBrowser() : null;
  const cleanDomainParam = domainParam ? normalizeClientHost(domainParam) : '';
  const effectiveCustomDomain =
    (cleanDomainParam && !isPlatformRootHostClient(cleanDomainParam) ? cleanDomainParam : '') ||
    browserCustomDomain ||
    '';
  const effectiveSlugScope = !effectiveCustomDomain ? (tenantParam || '').trim().toLowerCase() : '';
  const isDomainScopedPortal = Boolean(effectiveCustomDomain || effectiveSlugScope);

  const {
    activeTenant,
    availableTenants,
    setSession,
    setUserRole,
    hydrateBranding,
    switchTenantByDomain,
    applyResolvedPublicTenant,
  } = useAuthStore();
  const authenticateStaffLogin = useStaffDirectoryStore((s) => s.authenticateStaffLogin);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [seededAdminEmail, setSeededAdminEmail] = useState<string>('superadmin@businessos.io');
  const [resolvedScopedTenant, setResolvedScopedTenant] = useState<IPublicTenantResolution | null>(null);
  const [domainResolutionStatus, setDomainResolutionStatus] = useState<
    'idle' | 'loading' | 'verified' | 'unverified'
  >('idle');

  useEffect(() => {
    if (domainMismatchParam === '1') {
      setLoginError(
        'Your previous session belongs to a different organization or domain. Please sign in with credentials authorized for this portal.'
      );
    }
  }, [domainMismatchParam]);

  useEffect(() => {
    hydrateBranding();
    fetch('/api/auth/super-admin')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json.data?.email) {
          setSeededAdminEmail(json.data.email);
        }
      })
      .catch(() => {});
  }, [hydrateBranding]);

  useEffect(() => {
    const candidate = effectiveCustomDomain || effectiveSlugScope;
    if (!candidate) {
      setResolvedScopedTenant(null);
      setDomainResolutionStatus('idle');
      return;
    }

    let cancelled = false;
    setDomainResolutionStatus('loading');

    apiClient
      .get(`/tenants/public/resolve?host=${encodeURIComponent(candidate)}`)
      .then((res) => {
        if (cancelled) return;
        const resolved = res.data?.success ? (res.data.data as IPublicTenantResolution) : null;
        if (!resolved) {
          setResolvedScopedTenant(null);
          setDomainResolutionStatus('unverified');
          return;
        }

        if (effectiveCustomDomain) {
          const resolvedHost = normalizeClientHost(resolved.branding?.customDomain);
          if (resolvedHost !== effectiveCustomDomain || !resolved.branding?.domainVerified) {
            setResolvedScopedTenant(null);
            setDomainResolutionStatus('unverified');
            return;
          }
        }

        setResolvedScopedTenant(resolved);
        setDomainResolutionStatus('verified');
        applyResolvedPublicTenant(resolved);
      })
      .catch((err: any) => {
        if (cancelled) return;
        // Only fall back to local cache if backend API itself is offline (network error)
        if (!err?.response) {
          const localMatch = switchTenantByDomain(candidate);
          if (
            localMatch &&
            doesTenantMatchScopedDomain(localMatch, effectiveCustomDomain || null, effectiveSlugScope || null) &&
            (!effectiveCustomDomain || Boolean(localMatch.branding?.domainVerified))
          ) {
            setDomainResolutionStatus('verified');
            return;
          }
        }
        setResolvedScopedTenant(null);
        setDomainResolutionStatus('unverified');
      });

    return () => {
      cancelled = true;
    };
  }, [effectiveCustomDomain, effectiveSlugScope, switchTenantByDomain, applyResolvedPublicTenant]);

  const branding = resolveTenantBranding(activeTenant);
  const matchesScopedPortal = doesTenantMatchScopedDomain(
    activeTenant,
    effectiveCustomDomain || null,
    effectiveSlugScope || null
  );
  const useCustom = Boolean(
    branding.enabled &&
      isDomainScopedPortal &&
      matchesScopedPortal &&
      (!effectiveCustomDomain || resolvedScopedTenant || activeTenant?.branding?.domainVerified)
  );
  const canUseCustomLoginLayout =
    useCustom &&
    Boolean(branding.loginExperience) &&
    (activeTenant?.entitlements?.featureFlags?.loginCustomizationEnabled ?? true);
  const loginCfg = resolveLoginExperience(canUseCustomLoginLayout ? branding : undefined);
  const isDarkSurface = loginCfg.themeMode === 'DARK';
  const accentColor = useCustom ? branding.primaryColor : '#2563EB';
  const secondaryColor = useCustom ? branding.secondaryColor : '#0F172A';
  const accentText = getContrastTextColor(accentColor);
  const brandName = useCustom ? branding.appName : 'Barina';
  const featureIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    ShieldCheck,
    Layers,
    Globe,
    Sparkles,
  };
  const outerBgStyle: React.CSSProperties | undefined = canUseCustomLoginLayout
    ? loginCfg.pageBackgroundType === 'IMAGE' && loginCfg.pageBackgroundImageUrl
      ? {
          backgroundImage: `linear-gradient(rgba(15, 23, 42, ${(loginCfg.pageBackgroundOverlayOpacity ?? 50) / 100}), rgba(15, 23, 42, ${(loginCfg.pageBackgroundOverlayOpacity ?? 50) / 100})), url(${loginCfg.pageBackgroundImageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : loginCfg.pageBackgroundType === 'GRADIENT'
        ? { background: loginCfg.pageBackgroundGradient }
        : { backgroundColor: loginCfg.pageBackgroundColor }
    : undefined;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setStatusNotice(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setLoginError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);

    try {
      if (isDomainScopedPortal && domainResolutionStatus === 'unverified') {
        setLoginError(
          `Access denied: Domain '${effectiveCustomDomain || effectiveSlugScope}' is not verified or bound to an active organization.`
        );
        return;
      }

      const isSeededSuperAdmin = normalizedEmail === seededAdminEmail.toLowerCase();

      // 1. Seeded Super Admin: strictly disabled on client white-label domains
      if (isSeededSuperAdmin) {
        if (isDomainScopedPortal) {
          setLoginError(
            `Access denied: Platform Super Admin sign-in is restricted to app.barinatech.online and is not permitted on '${effectiveCustomDomain || effectiveSlugScope}'.`
          );
          return;
        }
        try {
          const liveSa = await apiClient.post('/auth/login', {
            email: normalizedEmail,
            password,
          });
          if (liveSa.data?.success && liveSa.data.data?.user?.isPlatformAdmin) {
            const session = liveSa.data.data;
            setSession({
              user: session.user,
              tokens: session.tokens,
              activeTenant: session.activeTenant,
              activeMembership: session.activeMembership,
              availableTenants: session.availableTenants,
            });
            router.push('/super-admin/dashboard');
            return;
          }
        } catch {
          // Backend unreachable or credentials mismatch -> check .env route below
        }
        try {
          const saRes = await fetch('/api/auth/super-admin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: normalizedEmail, password }),
          });
          if (saRes.ok) {
            const saJson = await saRes.json();
            if (saJson?.success && saJson.data?.user) {
              setSession({
                user: saJson.data.user,
                tokens: {
                  accessToken: 'super-admin-env-session',
                  refreshToken: 'super-admin-env-refresh',
                  expiresIn: 3600,
                },
              });
              router.push('/super-admin/dashboard');
              return;
            }
          } else if (saRes.status === 401) {
            setLoginError('Invalid password for Super Admin account.');
            return;
          }
        } catch {
          // Fallback to backend DB check below
        }
      }

      // 2. Check provisioned Staff & Local Industry accounts BEFORE hitting backend only on root platform portal
      const staffPreCheck = authenticateStaffLogin(normalizedEmail, password);
      const indPreCheck = authenticateLocalIndustryAccount(normalizedEmail, password);
      const hasLocalDemoSeed = staffPreCheck.matched || indPreCheck.matched;

      // 3. Primary authentication via Backend API (always mandatory on white-label custom domains)
      let backendUnavailable = false;
      if (isDomainScopedPortal || !hasLocalDemoSeed) {
        try {
          const res = await apiClient.post('/auth/login', {
            email: normalizedEmail,
            password,
            customDomain: effectiveCustomDomain || undefined,
            tenantSlug: effectiveSlugScope || undefined,
          });
          if (res.data?.success && res.data.data?.user) {
            const session = res.data.data;
            if (
              isDomainScopedPortal &&
              !doesTenantMatchScopedDomain(
                session.activeTenant,
                effectiveCustomDomain || null,
                effectiveSlugScope || null
              )
            ) {
              setLoginError(
                `Access denied: Your account is not authorized for domain '${effectiveCustomDomain || effectiveSlugScope}'.`
              );
              return;
            }
            setSession({
              user: session.user,
              tokens: session.tokens,
              activeTenant: session.activeTenant,
              activeMembership: session.activeMembership,
              availableTenants: session.availableTenants,
            });
            const dest = resolvePostLoginRoute(
              session.user,
              session.activeTenant,
              session.activeMembership
            );
            router.push(dest);
            return;
          }
        } catch (err: any) {
          const status = err?.response?.status;
          if (!status || status >= 500) {
            backendUnavailable = true;
          } else if (status === 401 || status === 403 || status === 404) {
            setLoginError(err?.response?.data?.message || 'Invalid email or password.');
            return;
          }
        }
      }

      // 4. Provisioned Staff / Faculty / Hostel / Finance directory authentication
      const staffAuth = staffPreCheck;
      if (staffAuth.matched) {
        if (!staffAuth.ok || !staffAuth.profile) {
          setLoginError(staffAuth.error || 'Invalid password for staff account.');
          return;
        }
        const prof = staffAuth.profile;
        const tenantPair = availableTenants.find((t) => t.tenant.id === prof.tenantId);
        const targetTenant = tenantPair?.tenant || (!isDomainScopedPortal ? activeTenant || undefined : undefined);
        if (
          isDomainScopedPortal &&
          !doesTenantMatchScopedDomain(
            targetTenant,
            effectiveCustomDomain || null,
            effectiveSlugScope || null
          )
        ) {
          setLoginError(
            `Access denied: Your staff credentials belong to another organization and are not authorized for '${effectiveCustomDomain || effectiveSlugScope}'.`
          );
          return;
        }
        const industryKey = (targetTenant?.industry as IndustryType) || IndustryType.RESIDENTIAL_COLLEGE;
        const roleDef = (INDUSTRY_ROLES[industryKey] || []).find((r) => r.id === prof.previewRoleId);

        setSession({
          user: {
            id: prof.userId,
            email: prof.workEmail,
            firstName: prof.firstName,
            lastName: prof.lastName,
            phone: prof.phone,
            isPlatformAdmin: false,
            isActive: prof.accountStatus === 'ACTIVE',
            mustChangePassword: prof.mustChangePassword,
            createdAt: prof.createdAt,
            updatedAt: prof.updatedAt,
          },
          activeTenant: targetTenant,
          activeMembership: {
            id: `mem-${prof.id}`,
            tenantId: targetTenant?.id || prof.tenantId,
            userId: prof.userId,
            role: prof.baseRole,
            branchIds: [prof.branchId],
            title: prof.designation,
            isActive: true,
            joinedAt: prof.createdAt,
          },
          previewRoleId: prof.previewRoleId,
        });
        setUserRole(prof.baseRole, prof.designation, prof.previewRoleId);
        router.push(roleDef?.href || '/dashboard');
        return;
      }

      // 5. All Industries Seeded Owners / Portals & Self-Registered Workspaces
      const indAuth = indPreCheck;
      if (indAuth.matched) {
        if (!indAuth.ok || !indAuth.account) {
          setLoginError(indAuth.error || 'Invalid credentials.');
          return;
        }
        const acct = indAuth.account;
        const tenantPair =
          acct.tenant
            ? { tenant: acct.tenant, membership: acct.membership! }
            : availableTenants.find((t) => t.tenant.id === acct.tenantId) ||
              availableTenants.find((t) => t.tenant.industry === acct.industry) ||
              availableTenants[0];

        const targetTenant = tenantPair.tenant;
        if (
          isDomainScopedPortal &&
          (!doesTenantMatchScopedDomain(
            targetTenant,
            effectiveCustomDomain || null,
            effectiveSlugScope || null
          ) ||
            (effectiveCustomDomain && !targetTenant?.branding?.domainVerified))
        ) {
          setLoginError(
            `Access denied: Account for '${targetTenant?.name || acct.industryLabel}' (${acct.industry}) is not authorized on white-label domain '${effectiveCustomDomain || effectiveSlugScope}'.`
          );
          return;
        }
        const membership = acct.membership || {
          id: `mem-${acct.id}`,
          tenantId: targetTenant.id,
          userId: acct.id,
          role: acct.baseRole,
          branchIds: ['HQ-01'],
          title: acct.designation,
          isActive: true,
          joinedAt: new Date().toISOString(),
        };
        const loggedInUser = {
          id: acct.id,
          email: acct.email,
          firstName: acct.firstName,
          lastName: acct.lastName,
          isPlatformAdmin: false,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        setSession({
          user: loggedInUser,
          activeTenant: targetTenant,
          activeMembership: membership,
          previewRoleId: acct.previewRoleId,
        });
        setUserRole(acct.baseRole, acct.designation, acct.previewRoleId);
        router.push(
          resolvePostLoginRoute(loggedInUser, targetTenant, membership, acct.previewRoleId)
        );
        return;
      }

      setLoginError(
        backendUnavailable
          ? 'Backend API (port 5000) is currently offline and this email does not match any configured workspace account.'
          : 'Invalid email or password. Please verify your credentials and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formCardContent = (
    <div
      style={
        canUseCustomLoginLayout
          ? {
              backgroundColor:
                loginCfg.layout === 'GLASS_HERO'
                  ? hexToRgba(loginCfg.cardBackgroundColor, 0.88)
                  : loginCfg.cardBackgroundColor,
              color: loginCfg.cardTextColor,
            }
          : undefined
      }
      className={`${
        loginCfg.layout === 'CENTERED'
          ? 'w-full max-w-md mx-auto rounded-3xl border border-slate-200/40 shadow-2xl p-6 sm:p-9 bg-white'
          : 'lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between bg-white'
      } ${loginCfg.layout === 'GLASS_HERO' ? 'backdrop-blur-xl' : ''}`}
    >
      <div>
        <div
          className={`flex items-center justify-between gap-3 pb-5 border-b ${
            isDarkSurface ? 'border-slate-700/60' : 'border-slate-100'
          }`}
        >
          <div
            className={`inline-flex p-1 rounded-xl border ${
              isDarkSurface
                ? 'bg-slate-800/80 border-slate-700/60'
                : 'bg-slate-100 border-slate-200/70'
            }`}
          >
            <span
              style={{ backgroundColor: accentColor, color: accentText }}
              className="px-4 py-1.5 rounded-lg text-xs font-bold shadow-xs"
            >
              {loginCfg.formPillText}
            </span>
          </div>
          {loginCfg.layout === 'CENTERED' && (
            <div className="flex items-center gap-2">
              <div
                style={{ backgroundColor: accentColor, color: accentText }}
                className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs overflow-hidden"
              >
                {useCustom && branding.logoUrl ? (
                  <img src={branding.logoUrl} alt={brandName} className="w-full h-full object-cover" />
                ) : (
                  brandName.slice(0, 1).toUpperCase()
                )}
              </div>
              <span className="text-xs font-extrabold">{brandName}</span>
            </div>
          )}
        </div>

        {loginCfg.announcementBanner && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{loginCfg.announcementBanner}</span>
          </div>
        )}

        <div className="mt-6 mb-6">
          <h2 className="text-2xl font-black tracking-tight">
            {loginCfg.formHeading || `Sign in to ${brandName}`}
          </h2>
          <p className={`text-xs mt-1 ${isDarkSurface ? 'text-slate-300' : 'text-slate-500'}`}>
            {canUseCustomLoginLayout
              ? loginCfg.formSubtitle
              : 'Enter your email and password to access your Super Admin console or industry workspace.'}
          </p>
        </div>

        {statusNotice && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {loginError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{loginError}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={loginCfg.emailPlaceholder}
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-xs transition ${
                  isDarkSurface
                    ? 'border-slate-700 bg-slate-800/70 text-white placeholder:text-slate-400 focus:bg-slate-800'
                    : 'border-slate-200 bg-slate-50/70 text-slate-900 focus:bg-white'
                }`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold">Password</label>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={loginCfg.passwordPlaceholder}
                className={`w-full pl-10 pr-10 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-xs transition ${
                  isDarkSurface
                    ? 'border-slate-700 bg-slate-800/70 text-white placeholder:text-slate-400 focus:bg-slate-800'
                    : 'border-slate-200 bg-slate-50/70 text-slate-900 focus:bg-white'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label
              htmlFor="rememberToggle"
              className={`inline-flex items-center gap-2 text-xs cursor-pointer select-none ${
                isDarkSurface ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              <input
                type="checkbox"
                id="rememberToggle"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Keep session active</span>
            </label>
            <span className="text-[11px] opacity-60">Role detected automatically</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: accentColor, color: accentText }}
            className="w-full py-3 px-4 font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
          >
            <span>{submitting ? 'Authenticating...' : loginCfg.submitButtonText}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      {!useCustom && (
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Barina Jobs Marketplace (Berhampur &amp; Odisha)
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <Link
              href="/jobs"
              className="py-2 px-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-center transition"
            >
              Browse Jobs
            </Link>
            <Link
              href="/job-seeker/dashboard"
              className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center transition"
            >
              Job Seeker
            </Link>
            <Link
              href="/employer/dashboard"
              className="py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-center transition"
            >
              Employer
            </Link>
          </div>
        </div>
      )}

      {(useCustom && branding.footerText) || (loginCfg.supportLinkLabel && loginCfg.supportLinkUrl) ? (
        <div
          className={`mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${
            isDarkSurface ? 'border-slate-700/60 text-slate-300' : 'border-slate-100 text-slate-500'
          }`}
        >
          <span>{useCustom ? branding.footerText : ''}</span>
          {loginCfg.supportLinkLabel && loginCfg.supportLinkUrl && (
            <a
              href={loginCfg.supportLinkUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold hover:underline"
              style={{ color: accentColor }}
            >
              {loginCfg.supportLinkLabel} →
            </a>
          )}
        </div>
      ) : null}
    </div>
  );

  return (
    <div style={outerBgStyle} className="flex-1 flex items-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl w-full mx-auto">
        {loginCfg.layout === 'CENTERED' && canUseCustomLoginLayout ? (
          formCardContent
        ) : (
          <div
            className={`grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border shadow-2xl ${
              loginCfg.layout === 'GLASS_HERO'
                ? 'border-white/25 bg-transparent backdrop-blur-xl'
                : 'border-slate-200/80 shadow-slate-200/60 bg-white'
            }`}
          >
            {/* Left Enterprise Unified Showcase Panel */}
            <AuthLeftPanel
              backgroundStyle={
                useCustom
                  ? `linear-gradient(145deg, ${accentColor} 0%, ${secondaryColor} 120%)`
                  : undefined
              }
            >
              <div style={{ color: loginCfg.leftPanelTextColor }} className="space-y-6 relative z-10">
                <div className="flex items-center justify-between gap-2">
                  {useCustom ? (
                    <div className="flex items-center gap-3">
                      <div
                        style={{ backgroundColor: accentColor, color: accentText }}
                        className="w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg shadow-lg overflow-hidden shrink-0"
                      >
                        {branding.logoUrl ? (
                          <img src={branding.logoUrl} alt={brandName} className="w-full h-full object-cover" />
                        ) : (
                          brandName.slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="font-extrabold text-base tracking-tight">{brandName}</div>
                        {branding.customDomain ? (
                          <div className="text-[11px] font-mono opacity-80">https://{branding.customDomain}</div>
                        ) : (
                          <div className="text-[11px] font-mono opacity-80">Unified Identity Gateway</div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="bg-white rounded-2xl px-3 py-1.5 shadow-lg ring-1 ring-white/30">
                        <img
                          src="/images/barina-logo.png"
                          alt="Barina"
                          className="h-10 w-auto object-contain"
                        />
                      </div>
                    </div>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/15 border border-white/25">
                    <ShieldCheck className="w-3 h-3 text-emerald-300" />
                    {loginCfg.badgeText}
                  </span>
                </div>

                <div className="space-y-2.5 pt-2">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                    {useCustom ? branding.tagline : 'One Common Login for Every Role & Industry.'}
                  </h1>
                  <p className="text-xs sm:text-sm opacity-85 leading-relaxed">
                    {useCustom
                      ? branding.welcomeDescription
                      : 'Sign in once with your email and password. Barina automatically routes Super Admins, Owners, Principals, Staff, Doctors, Managers, Students, and Parents to their exact isolated workspace.'}
                  </p>
                  {useCustom && (
                    <CustomVisibleFieldsBar
                      scope="login"
                      tenant={activeTenant}
                      dark
                      compact
                      className="pt-1"
                    />
                  )}
                </div>

                {useCustom && (branding.addressSummary || branding.supportEmail || branding.supportPhone) && (
                  <div className="p-3 rounded-2xl bg-white/10 border border-white/20 space-y-1.5 text-[11px]">
                    {branding.legalName && (
                      <div className="font-bold flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 opacity-80 shrink-0" />
                        <span>{branding.legalName}</span>
                      </div>
                    )}
                    {branding.addressSummary && (
                      <div className="flex items-start gap-1.5 opacity-80">
                        <MapPin className="w-3.5 h-3.5 opacity-70 shrink-0 mt-0.5" />
                        <span>{branding.addressSummary}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-0.5 opacity-80">
                      {branding.supportEmail && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {branding.supportEmail}
                        </span>
                      )}
                      {branding.supportPhone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {branding.supportPhone}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {loginCfg.showFeatureCards && (
                  <div className="space-y-3 pt-2">
                    {loginCfg.featureCards.map((feat) => {
                      const Icon = featureIconMap[feat.icon || 'ShieldCheck'] || ShieldCheck;
                      return (
                        <div
                          key={feat.title}
                          className="flex items-start gap-3 p-3 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xs"
                        >
                          <div
                            style={useCustom ? { backgroundColor: hexToRgba(accentColor, 0.25) } : undefined}
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              useCustom ? '' : 'bg-white/15 border border-white/20'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold">{feat.title}</div>
                            <div className="text-[11px] opacity-80 leading-snug mt-0.5">{feat.description}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                style={{ color: loginCfg.leftPanelTextColor }}
                className="pt-8 mt-8 border-t border-white/20 flex items-center justify-between text-[11px] opacity-85 relative z-10"
              >
                <span>{loginCfg.footerLeftText}</span>
                <span className="font-mono text-emerald-200">● {loginCfg.footerRightText}</span>
              </div>
            </AuthLeftPanel>

            {/* Right Single Sign-In Card */}
            {formCardContent}
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-slate-500">Loading workspace...</div>}>
      <LoginInner />
    </Suspense>
  );
}
