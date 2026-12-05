'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useStaffDirectoryStore } from '@/store/staff-directory-store';
import { INDUSTRY_ROLES } from '@/config/industry-config';
import { IndustryType } from '@businessos/shared';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getContrastTextColor, hexToRgba, resolveTenantBranding } from '@/lib/white-label';
import { CustomVisibleFieldsBar } from '@/components/branding/CustomVisibleFieldsBar';
import { AuthLeftPanel } from '@/components/auth/AuthLeftPanel';
import { apiClient } from '@/lib/api-client';
import {
  authenticateLocalIndustryAccount,
  resolvePostLoginRoute,
  SEEDED_INDUSTRY_ACCOUNTS,
} from '@/lib/unified-auth';

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const domainParam = searchParams.get('domain');

  const {
    activeTenant,
    availableTenants,
    setSession,
    setUserRole,
    hydrateBranding,
    switchTenantByDomain,
    applyResolvedPublicTenant,
  } = useAuthStore();
  const staffProfiles = useStaffDirectoryStore((s) => s.profiles);
  const authenticateStaffLogin = useStaffDirectoryStore((s) => s.authenticateStaffLogin);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showSeededHelper, setShowSeededHelper] = useState(false);
  const [seededAdminEmail, setSeededAdminEmail] = useState<string>('superadmin@businessos.io');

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
    const candidate =
      domainParam ||
      (typeof window !== 'undefined' &&
      window.location.hostname &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
        ? window.location.hostname
        : '');

    if (!candidate) return;

    const localMatch = switchTenantByDomain(candidate);
    if (!localMatch) {
      apiClient
        .get(`/tenants/public/resolve?host=${encodeURIComponent(candidate)}`)
        .then((res) => {
          if (res.data?.success && res.data.data) {
            applyResolvedPublicTenant(res.data.data);
          }
        })
        .catch(() => {
          // Standalone frontend mode fallback
        });
    }
  }, [domainParam, switchTenantByDomain, applyResolvedPublicTenant]);

  const branding = resolveTenantBranding(activeTenant);
  const useCustom = Boolean(
    branding.enabled &&
      (domainParam ||
        (typeof window !== 'undefined' &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1'))
  );
  const accentColor = useCustom ? branding.primaryColor : '#2563EB';
  const secondaryColor = useCustom ? branding.secondaryColor : '#0F172A';
  const accentText = getContrastTextColor(accentColor);
  const brandName = useCustom ? branding.appName : 'BusinessOS';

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
      const isSeededSuperAdmin = normalizedEmail === seededAdminEmail.toLowerCase();

      // 1. Direct Super Admin verification against .env (avoids unnecessary backend 503 when port 5000 is offline)
      if (isSeededSuperAdmin) {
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

      // 2. Check provisioned Staff & Local Industry accounts BEFORE hitting backend if offline-seeded
      const staffPreCheck = authenticateStaffLogin(normalizedEmail, password);
      const indPreCheck = authenticateLocalIndustryAccount(normalizedEmail, password);
      const hasLocalDemoSeed = staffPreCheck.matched || indPreCheck.matched;

      // 3. Primary authentication via Backend API (for DB-registered users or when backend is up)
      let backendUnavailable = false;
      if (!hasLocalDemoSeed) {
        try {
          const res = await apiClient.post('/auth/login', {
            email: normalizedEmail,
            password,
          });
          if (res.data?.success && res.data.data?.user) {
            const session = res.data.data;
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
          } else if (status === 401 || status === 403) {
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
        const tenantPair =
          availableTenants.find((t) => t.tenant.id === prof.tenantId) ||
          availableTenants.find((t) => t.tenant.id === activeTenant?.id) ||
          availableTenants[0];
        const targetTenant = tenantPair?.tenant || activeTenant || undefined;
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
          ? 'Backend API (port 5000) is currently offline and this email does not match any seeded workspace account. Start the backend server or use a quick demo account below.'
          : 'Invalid email or password. Please verify your credentials and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200/80 shadow-2xl shadow-slate-200/60 bg-white">
        {/* Left Enterprise Unified Showcase Panel */}
        <AuthLeftPanel
          backgroundStyle={
            useCustom
              ? `linear-gradient(145deg, ${accentColor} 0%, ${secondaryColor} 120%)`
              : undefined
          }
        >
          <div className="space-y-6 relative z-10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  style={useCustom ? { backgroundColor: accentColor, color: accentText } : undefined}
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg shadow-lg overflow-hidden shrink-0 ${
                    useCustom ? '' : 'bg-white text-blue-700 ring-1 ring-white/30'
                  }`}
                >
                  {useCustom && branding.logoUrl ? (
                    <img src={branding.logoUrl} alt={brandName} className="w-full h-full object-cover" />
                  ) : (
                    brandName.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="font-extrabold text-base tracking-tight">{brandName}</div>
                  {useCustom && branding.customDomain ? (
                    <div className="text-[11px] font-mono text-white/80">https://{branding.customDomain}</div>
                  ) : (
                    <div className="text-[11px] font-mono text-white/80">Unified Identity Gateway</div>
                  )}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/15 border border-white/25 text-white">
                <ShieldCheck className="w-3 h-3 text-emerald-300" />
                Single Sign-In
              </span>
            </div>

            <div className="space-y-2.5 pt-2">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                {useCustom ? branding.tagline : 'One Common Login for Every Role & Industry.'}
              </h1>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                {useCustom
                  ? branding.welcomeDescription
                  : 'Sign in once with your email and password. BusinessOS automatically routes Super Admins, Owners, Principals, Staff, Doctors, Managers, Students, and Parents to their exact isolated workspace.'}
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
              <div className="p-3 rounded-2xl bg-white/10 border border-white/20 space-y-1.5 text-[11px] text-white/90">
                {branding.legalName && (
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-white/80 shrink-0" />
                    <span>{branding.legalName}</span>
                  </div>
                )}
                {branding.addressSummary && (
                  <div className="flex items-start gap-1.5 text-white/80">
                    <MapPin className="w-3.5 h-3.5 text-white/70 shrink-0 mt-0.5" />
                    <span>{branding.addressSummary}</span>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-0.5 text-white/80">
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

            <div className="space-y-3 pt-2">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Automatic Role & Industry Routing',
                  desc: 'Your credentials resolve your company, industry blueprint, and role permissions automatically.',
                },
                {
                  icon: Layers,
                  title: 'All Verticals & Staff Portals',
                  desc: 'Residential Colleges, Schools, Real Estate, Retail, Healthcare, Hospitality & Agencies.',
                },
                {
                  icon: Globe,
                  title: 'White-Label Domain Aware',
                  desc: 'Works seamlessly on custom domains with per-organization theme, logo, and fields.',
                },
              ].map((feat) => {
                const Icon = feat.icon;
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
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{feat.title}</div>
                      <div className="text-[11px] text-white/80 leading-snug mt-0.5">{feat.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-8 mt-8 border-t border-white/20 flex items-center justify-between text-[11px] text-white/80 relative z-10">
            <span>Unified Credential Auth</span>
            <span className="font-mono text-emerald-200">● All Portals Connected</span>
          </div>
        </AuthLeftPanel>

        {/* Right Single Sign-In Card */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 pb-6 border-b border-slate-100">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70">
                <span
                  style={{ backgroundColor: accentColor, color: accentText }}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold shadow-xs"
                >
                  Common Sign In
                </span>
                <Link
                  href="/register"
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
                >
                  Create Workspace
                </Link>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">
                <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                Super Admin & All Industries
              </span>
            </div>

            <div className="mt-6 mb-6">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Sign in to {brandName}</h2>
              <p className="text-xs text-slate-500 mt-1">
                Enter your email and password to access your Super Admin console or industry workspace.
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
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@organization.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-xs text-slate-900 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">Password</label>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-xs text-slate-900 transition"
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
                  className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none"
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
                <span className="text-[11px] text-slate-400">Role detected automatically</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: accentColor, color: accentText }}
                className="w-full py-3 px-4 font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
              >
                <span>{submitting ? 'Authenticating...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Collapsible Seeded Accounts Helper for Multi-Industry Testing */}
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/80 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowSeededHelper((prev) => !prev)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100/70 transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Seeded Accounts Reference (All Industries & Super Admin)</span>
                </span>
                {showSeededHelper ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {showSeededHelper && (
                <div className="px-4 pb-4 pt-1 space-y-3 border-t border-slate-200/70">
                  <div className="p-2.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-emerald-400">Super Admin (.env):</span>{' '}
                      <span className="font-mono">{seededAdminEmail}</span>
                      <span className="text-slate-400 ml-1.5">(password configured in .env)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(seededAdminEmail);
                        setPassword('');
                        setLoginError(null);
                        setStatusNotice('Super Admin email prefilled. Enter the password configured in .env.');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white transition"
                    >
                      Use Email
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <span>Seeded Industry Workspaces</span>
                      <span className="font-mono">Demo Password: Campus@2026</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SEEDED_INDUSTRY_ACCOUNTS.map((acct) => (
                        <button
                          key={acct.id}
                          type="button"
                          onClick={() => {
                            setEmail(acct.email);
                            setPassword(acct.defaultPassword);
                            setLoginError(null);
                            setStatusNotice(
                              `Prefilled ${acct.industryLabel} (${acct.email}). Click Sign In above.`
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-500 text-[10px] font-semibold text-slate-700 transition"
                        >
                          {acct.industryLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {staffProfiles.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-slate-200/70">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Provisioned Staff / Faculty Accounts (Pwd: Campus@2026)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {staffProfiles.slice(0, 5).map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => {
                              setEmail(sp.workEmail);
                              setPassword('Campus@2026');
                              setLoginError(null);
                              setStatusNotice(
                                `Prefilled ${sp.fullName} (${sp.designation}). Click Sign In above.`
                              );
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-teal-500 text-[10px] font-semibold text-slate-700 transition"
                          >
                            {sp.workEmail}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              New organization?{' '}
              <Link href="/register" className="font-bold text-blue-600 hover:underline">
                Provision a workspace →
              </Link>
            </span>
            {useCustom && <span className="text-[11px] text-slate-400">{branding.footerText}</span>}
          </div>
        </div>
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
