'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  Plus,
  Bell,
  HelpCircle,
  Command,
  X,
  Check,
  Sparkles,
  ExternalLink,
  CreditCard,
  LogOut,
  Building,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  User,
  Sliders,
  Settings,
  GraduationCap,
  Building2,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  Layers,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  Lock,
  Unlock,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useSubscriptionStore } from '@/store/subscription-store';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  UserRole,
  IndustryType,
  isModuleAllowedByEntitlements,
  resolveTenantEntitlements,
} from '@businessos/shared';
import { INDUSTRY_REGISTRY, INDUSTRY_ROLES, IIndustryPreviewRole } from '@/config/industry-config';
import {
  doesTenantMatchScopedDomain,
  getContrastTextColor,
  isPlatformRootHostClient,
  normalizeClientHost,
  resolveTenantBranding,
} from '@/lib/white-label';
import { CustomVisibleFieldsBar } from '@/components/branding/CustomVisibleFieldsBar';

// =========================================================================
// ROLE ISOLATION ACCESS GATE COMPONENT
// =========================================================================
function RoleAccessGate({
  activeRole,
  requestedPath,
  onSwitchAdmin,
  onReturnToWorkspace,
}: {
  activeRole: IIndustryPreviewRole;
  requestedPath: string;
  onSwitchAdmin: () => void;
  onReturnToWorkspace: () => void;
}) {
  const allowedRoutes = activeRole.allowedRoutes || [];

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="bg-white rounded-3xl border border-red-200/80 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-red-500/10 via-amber-500/10 to-transparent p-6 sm:p-8 border-b border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-red-100 border border-red-200 text-red-600 flex items-center justify-center shrink-0 shadow-sm">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                  Role Feature Isolation Enforced
                </span>
                <span className="text-xs font-semibold text-ink-muted">Access Guard</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-ink-primary mt-1">
                Access Restricted by Role Permission
              </h2>
              <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
                The requested page is an administrative module reserved for School Administrators and Trustees.
              </p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Active Context Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-surface-subtle border border-line">
              <div className="text-[11px] font-bold text-ink-muted uppercase">Current Active Preview Role</div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-base font-bold text-ink-primary">{activeRole.label}</span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${activeRole.badgeColor || 'bg-slate-100 text-slate-700'}`}>
                  {activeRole.badge}
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-1">{activeRole.subtitle}</p>
            </div>

            <div className="p-4 rounded-2xl bg-red-50/50 border border-red-200/60">
              <div className="text-[11px] font-bold text-red-700 uppercase">Restricted Target Route</div>
              <div className="text-base font-bold text-red-900 mt-2 font-mono flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-red-500" />
                <span>{requestedPath}</span>
              </div>
              <p className="text-xs text-red-700 mt-1">
                Administrative module (Requires School Owner or Administrator authority)
              </p>
            </div>
          </div>

          {/* Role Permitted Modules List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Authorized Modules for {activeRole.label} ({allowedRoutes.length} Accessible)
              </h3>
              <span className="text-xs text-ink-secondary font-medium">Click any module to open</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {allowedRoutes.map((route) => {
                const routeName = route.replace('/', '').replace(/-/g, ' ');
                return (
                  <Link
                    key={route}
                    href={route}
                    className="p-2.5 rounded-xl border border-line bg-surface-card hover:border-primary hover:bg-primary-soft/30 transition flex items-center justify-between text-xs group"
                  >
                    <span className="font-semibold text-ink-primary group-hover:text-primary capitalize truncate">
                      {route === '/teacher-workspace'
                        ? 'Teacher Workspace'
                        : route === '/class-teacher-workspace'
                        ? 'Class Teacher Portal'
                        : route === '/parent-portal'
                        ? 'Parent Portal'
                        : route === '/student-portal'
                        ? 'Student Portal'
                        : route === '/finance-portal'
                        ? 'Finance Portal'
                        : route === '/finance/accounts'
                        ? 'Student Financial Accounts'
                        : route === '/finance/receivables'
                        ? 'Receivables & Dunning'
                        : route === '/finance/payables'
                        ? 'Payables, Budgets & Payroll'
                        : route === '/finance/transactions'
                        ? 'General Ledger & Bank Recon'
                        : routeName}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-primary group-hover:translate-x-0.5 transition" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Action CTAs */}
          <div className="pt-4 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              onClick={onReturnToWorkspace}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-surface-subtle hover:bg-line-soft text-ink-primary border border-line text-xs font-bold transition flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to {activeRole.label} Workspace</span>
            </button>

            <button
              onClick={onSwitchAdmin}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Switch to School Admin (Unlock All Modules)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// SUBSCRIPTION PLAN MODULE GATE COMPONENT
// =========================================================================
function PlanModuleGate({
  planName,
  requestedPath,
  onReturnToDashboard,
  isSuperAdmin = false,
}: {
  planName: string;
  requestedPath: string;
  onReturnToDashboard: () => void;
  isSuperAdmin?: boolean;
}) {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <div className="bg-white rounded-3xl border border-amber-200 shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-amber-500/15 via-indigo-500/10 to-transparent p-6 sm:p-8 border-b border-line flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              Subscription Plan Visibility Gate
            </span>
            <h2 className="text-xl font-bold text-ink-primary mt-1">
              Module Not Included in Current Plan ({planName})
            </h2>
            <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
              Access to <code className="font-mono text-amber-800">{requestedPath}</code> is restricted by the Super Admin subscription plan assigned to this workspace.
            </p>
          </div>
        </div>
        <div className="p-6 flex flex-wrap items-center justify-between gap-3 bg-surface-subtle/50">
          <button
            onClick={onReturnToDashboard}
            className="px-4 py-2 rounded-xl bg-white border border-line text-xs font-bold text-ink-primary hover:bg-surface-subtle transition inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Dashboard</span>
          </button>
          <div className="flex items-center gap-2">
            <Link
              href="/settings"
              className="px-4 py-2 rounded-xl border border-line bg-white text-xs font-bold text-ink-primary hover:bg-surface-subtle transition"
            >
              Inspect Plan Details
            </Link>
            {isSuperAdmin && (
              <Link
                href="/super-admin/subscriptions"
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
              >
                Configure in Super Admin →
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MasterTenantLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    activeTenant,
    activeMembership,
    activeBranchId,
    branchesByTenant,
    previewRoleId,
    switchIndustry,
    setUserRole,
    setActiveBranch,
    loadBranches,
    hydrateBranding,
    refreshTenantContextFromApi,
    logout,
    isAuthenticated,
    _hasHydrated,
  } = useAuthStore();
  const { plans, hydrate: hydratePlans } = useSubscriptionStore();

  const browserCustomHost =
    typeof window !== 'undefined' && !isPlatformRootHostClient(window.location.hostname)
      ? normalizeClientHost(window.location.hostname)
      : '';
  const hasDomainMismatch = Boolean(
    _hasHydrated &&
      isAuthenticated &&
      user &&
      browserCustomHost &&
      (user.isPlatformAdmin || !doesTenantMatchScopedDomain(activeTenant, browserCustomHost, null))
  );

  useEffect(() => {
    if (_hasHydrated && (!isAuthenticated || !user)) {
      router.replace('/login');
      return;
    }
    if (hasDomainMismatch) {
      logout();
      router.replace('/login?domain_mismatch=1');
    }
  }, [_hasHydrated, isAuthenticated, user, hasDomainMismatch, logout, router]);

  useEffect(() => {
    hydratePlans();
    hydrateBranding();
    refreshTenantContextFromApi();
  }, [hydratePlans, hydrateBranding, refreshTenantContextFromApi]);

  useEffect(() => {
    if (isAuthenticated && activeTenant?.id) {
      void loadBranches();
    }
  }, [isAuthenticated, activeTenant?.id, loadBranches]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showIndustryDropdown, setShowIndustryDropdown] = useState(false);
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [industrySearch, setIndustrySearch] = useState('');

  // Active industry definition, White-Label Brand & Plan Entitlement Resolution
  const isSuperAdmin = Boolean(user?.isPlatformAdmin);
  const canSwitchIndustry = isSuperAdmin && !browserCustomHost;
  const currentIndustryKey = (activeTenant?.industry as IndustryType) || IndustryType.EDUCATION;
  const industryDef = INDUSTRY_REGISTRY[currentIndustryKey] || INDUSTRY_REGISTRY[IndustryType.EDUCATION];
  const activeBranding = resolveTenantBranding(activeTenant);
  const entitlements = useMemo(
    () =>
      activeTenant?.entitlements ||
      resolveTenantEntitlements(activeTenant, null, plans || DEFAULT_SUBSCRIPTION_PLANS),
    [activeTenant, plans]
  );
  const hidePlatformBadge =
    Boolean(activeBranding.hidePlatformBadge) &&
    Boolean(entitlements.featureFlags.hidePlatformBadgeAllowed);

  const brandAccent = activeBranding.enabled ? activeBranding.primaryColor : industryDef.accentColor;
  const brandFg = getContrastTextColor(brandAccent);
  const brandDisplayName = activeBranding.enabled
    ? activeBranding.appName
    : activeTenant?.name || industryDef.demoTenant.name;
  const rawNavigationGroups = industryDef.navigation;
  const IndustryIcon = industryDef.icon;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = activeBranding.enabled
        ? `${activeBranding.appName} — ${activeBranding.tagline}`
        : `Barina — ${industryDef.name}`;
      const iconHref = activeBranding.faviconUrl || activeBranding.logoUrl;
      if (iconHref && activeBranding.enabled) {
        let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = iconHref;
      }
    }
  }, [activeBranding.enabled, activeBranding.appName, activeBranding.tagline, activeBranding.faviconUrl, activeBranding.logoUrl, industryDef.name]);

  // Active user & preview role
  const currentRole = activeMembership?.role || UserRole.TENANT_OWNER;
  const availableIndustryRoles =
    INDUSTRY_ROLES[currentIndustryKey] || INDUSTRY_ROLES[IndustryType.EDUCATION];

  const activeRoleObj: IIndustryPreviewRole = useMemo(() => {
    if (previewRoleId) {
      const match = availableIndustryRoles.find((r) => r.id === previewRoleId);
      if (match) return match;
    }
    if (activeMembership?.title) {
      const match = availableIndustryRoles.find((r) => r.label === activeMembership.title);
      if (match) return match;
    }
    const matchBase = availableIndustryRoles.find((r) => r.baseRole === currentRole);
    return matchBase || availableIndustryRoles[0];
  }, [previewRoleId, activeMembership?.title, currentRole, availableIndustryRoles]);

  // Filter navigation groups by BOTH Super Admin Subscription Plan AND Role Isolation!
  const filteredNavGroups = useMemo(() => {
    const allowedByRole = activeRoleObj.allRoutes ? null : activeRoleObj.allowedRoutes || [];
    return rawNavigationGroups
      .map((grp) => ({
        ...grp,
        items: grp.items.filter((item) => {
          const planOk = isModuleAllowedByEntitlements(item.href, entitlements);
          const roleOk = allowedByRole === null || allowedByRole.includes(item.href);
          return planOk && roleOk;
        }),
      }))
      .filter((grp) => grp.items.length > 0);
  }, [activeRoleObj, rawNavigationGroups, entitlements]);

  // Route Guard Checks: Plan entitlement + Role permission
  const isPlanRoutePermitted = useMemo(
    () => isModuleAllowedByEntitlements(pathname, entitlements),
    [pathname, entitlements]
  );

  const isRoutePermitted = useMemo(() => {
    if (activeRoleObj.allRoutes) return true;
    const allowed = activeRoleObj.allowedRoutes || [];
    return allowed.includes(pathname);
  }, [activeRoleObj, pathname]);

  // Global Keyboard Shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowNotifications(false);
        setShowIndustryDropdown(false);
        setShowRoleDropdown(false);
        setShowUserDropdown(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filtered industries in searchable dropdown
  const filteredIndustries = useMemo(() => {
    const all = Object.values(INDUSTRY_REGISTRY).filter((ind) => ind.id !== IndustryType.CUSTOM);
    if (!industrySearch.trim()) return all;
    return all.filter(
      (ind) =>
        ind.name.toLowerCase().includes(industrySearch.toLowerCase()) ||
        ind.description.toLowerCase().includes(industrySearch.toLowerCase()) ||
        ind.tagline.toLowerCase().includes(industrySearch.toLowerCase())
    );
  }, [industrySearch]);

  // Flattened navigation items for Command Palette search (scoped to role permissions)
  const allNavItems = useMemo(() => {
    const list: Array<{ label: string; href: string; group: string; icon: any }> = [];
    filteredNavGroups.forEach((grp) => {
      grp.items.forEach((item) => {
        list.push({ ...item, group: grp.group });
      });
    });
    return list;
  }, [filteredNavGroups]);

  const searchResults = useMemo(() => {
    if (!commandQuery.trim()) return allNavItems.slice(0, 8);
    return allNavItems.filter(
      (item) =>
        item.label.toLowerCase().includes(commandQuery.toLowerCase()) ||
        item.group.toLowerCase().includes(commandQuery.toLowerCase())
    );
  }, [allNavItems, commandQuery]);

  // Grouped roles for role switcher dropdown
  const adminRoles = useMemo(
    () => availableIndustryRoles.filter((r) => r.category === 'ADMIN' || r.allRoutes),
    [availableIndustryRoles]
  );
  const staffRoles = useMemo(
    () => availableIndustryRoles.filter((r) => r.category === 'STAFF' && !r.allRoutes),
    [availableIndustryRoles]
  );
  const portalRoles = useMemo(
    () => availableIndustryRoles.filter((r) => r.category === 'PORTAL' && !r.allRoutes),
    [availableIndustryRoles]
  );

  if (!_hasHydrated || !isAuthenticated || !user || hasDomainMismatch) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-slate-500">
        Verifying workspace session...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-surface-app text-ink-primary font-sans antialiased">
      {/* =========================================================================
          LEFT SIDEBAR: Industry-Aware Dynamic Navigation (250px expanded / 72px collapsed)
         ========================================================================= */}
      <aside
        className={`bg-surface-sidebar border-r border-line flex flex-col justify-between shrink-0 transition-all duration-200 z-30 sticky top-0 h-screen select-none print:hidden ${
          isSidebarCollapsed ? 'w-[72px]' : 'w-[250px]'
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Top Brand & Industry Organization Switcher Header */}
          <div className="h-16 px-3 border-b border-line flex items-center justify-between shrink-0 bg-white">
            {!isSidebarCollapsed ? (
              <div className="relative flex-1 mr-1">
                {(() => {
                  const brandHeaderIdentity = (
                    <div className="flex items-center space-x-2.5 truncate">
                      <div
                        style={{ backgroundColor: brandAccent, color: brandFg }}
                        className="w-8 h-8 rounded-btn flex items-center justify-center font-bold text-sm shadow-subtle shrink-0 overflow-hidden"
                      >
                        {activeBranding.enabled && activeBranding.logoUrl ? (
                          <img src={activeBranding.logoUrl} alt={brandDisplayName} className="w-full h-full object-cover" />
                        ) : (
                          <IndustryIcon className="w-4 h-4" />
                        )}
                      </div>
                      <div className="truncate">
                        <div className="font-semibold text-ink-primary text-xs truncate flex items-center space-x-1">
                          <span>{brandDisplayName}</span>
                        </div>
                        <span className="text-[10px] text-ink-secondary truncate block font-medium">
                          {activeBranding.enabled && activeBranding.customDomain
                            ? activeBranding.customDomain
                            : `${industryDef.badge} • ${industryDef.name}`}
                        </span>
                      </div>
                    </div>
                  );

                  if (!canSwitchIndustry) {
                    return (
                      <div className="w-full flex items-center p-1.5 rounded-card text-left">
                        {brandHeaderIdentity}
                      </div>
                    );
                  }

                  return (
                    <button
                      onClick={() => setShowIndustryDropdown(!showIndustryDropdown)}
                      className="w-full flex items-center justify-between p-1.5 rounded-card hover:bg-surface-subtle transition text-left group"
                    >
                      {brandHeaderIdentity}
                      <ChevronDown className="w-3.5 h-3.5 text-ink-muted group-hover:text-ink-secondary shrink-0 ml-1 transition" />
                    </button>
                  );
                })()}

                {/* Searchable Industry Dropdown Modal/Card (Super Admin only on platform portal) */}
                {canSwitchIndustry && showIndustryDropdown && (
                  <div className="absolute top-12 left-0 w-80 bg-white rounded-2xl shadow-2xl border border-line p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-2 py-1.5 border-b border-line mb-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-ink-muted tracking-wider">
                          Select Industry Vertical
                        </span>
                        <span className="text-[10px] font-semibold text-primary">{filteredIndustries.length} Available</span>
                      </div>
                      <div className="relative mt-2">
                        <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2" />
                        <input
                          type="text"
                          value={industrySearch}
                          onChange={(e) => setIndustrySearch(e.target.value)}
                          placeholder="Search industry..."
                          className="w-full pl-8 pr-2.5 py-1 text-xs bg-surface-subtle border border-line rounded-lg text-ink-primary focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto space-y-1">
                      {filteredIndustries.map((ind) => {
                        const Icon = ind.icon;
                        const isSelected = ind.id === currentIndustryKey;

                        return (
                          <button
                            key={ind.id}
                            onClick={() => {
                              switchIndustry(ind.id);
                              setShowIndustryDropdown(false);
                              router.push('/dashboard');
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border transition flex items-start gap-2.5 ${
                              isSelected
                                ? 'bg-primary-soft/60 border-primary shadow-xs'
                                : 'border-transparent hover:bg-surface-subtle'
                            }`}
                          >
                            <div
                              style={{ backgroundColor: ind.accentColor }}
                              className="w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0 mt-0.5"
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className={`text-xs font-bold truncate ${isSelected ? 'text-primary' : 'text-ink-primary'}`}>
                                  {ind.name}
                                </span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                              </div>
                              <p className="text-[11px] text-ink-secondary truncate mt-0.5">
                                {ind.description}
                              </p>
                              <span className="inline-block text-[9px] font-bold text-ink-muted uppercase mt-1">
                                {ind.badge}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="border-t border-line mt-2 pt-2 text-center">
                      <Link
                        href="/register"
                        onClick={() => setShowIndustryDropdown(false)}
                        className="text-xs text-primary font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Register New Business Workspace</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{ backgroundColor: industryDef.accentColor }}
                className="w-8 h-8 rounded-btn text-white flex items-center justify-center font-bold text-sm mx-auto shadow-subtle cursor-pointer"
                onClick={() => setIsSidebarCollapsed(false)}
                title={industryDef.name}
              >
                <IndustryIcon className="w-4 h-4" />
              </div>
            )}

            {/* Collapse / Expand Toggle Button */}
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 rounded-btn text-ink-muted hover:text-ink-primary hover:bg-line-soft transition"
              title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isSidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Role Isolation Scope Indicator */}
          {!isSidebarCollapsed ? (
            activeRoleObj.allRoutes ? (
              <div className="mx-3 mt-2.5 mb-1 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 text-xs flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="font-bold text-[11px] leading-tight text-emerald-950">Universal Admin View</div>
                    <div className="text-[10px] text-emerald-700">Full Access • All Modules</div>
                  </div>
                </div>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                  ALL 22
                </span>
              </div>
            ) : (
              <div className="mx-3 mt-2.5 mb-1 p-2.5 rounded-xl bg-indigo-50/90 border border-indigo-200 text-ink-primary text-xs flex flex-col gap-1.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0" />
                    <span className="font-bold text-[11px] text-primary truncate">{activeRoleObj.label}</span>
                  </div>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded uppercase shrink-0 ${activeRoleObj.badgeColor || 'bg-indigo-100 text-primary'}`}>
                    {activeRoleObj.badge}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-ink-secondary pt-1 border-t border-indigo-100/80">
                  <span>{activeRoleObj.allowedRoutes?.length || 0} Modules Isolated</span>
                  <button
                    onClick={() => {
                      const adminRole = availableIndustryRoles.find((r) => r.allRoutes) || availableIndustryRoles[0];
                      setUserRole(adminRole.baseRole, adminRole.label, adminRole.id);
                    }}
                    className="text-primary hover:underline font-bold"
                    title="Unlock full school administrator view"
                  >
                    Unlock All →
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="my-2 flex justify-center" title={`${activeRoleObj.label} (${activeRoleObj.badge})`}>
              {activeRoleObj.allRoutes ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              ) : (
                <Lock className="w-4 h-4 text-primary" />
              )}
            </div>
          )}

          {/* Sidebar Navigation Items (Filtered by Role Isolation) */}
          <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
            {filteredNavGroups.map((group) => (
              <div key={group.group} className="space-y-1">
                {!isSidebarCollapsed && (
                  <h4 className="px-3 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    {group.group}
                  </h4>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                          isActive
                            ? 'bg-primary text-white font-semibold shadow-xs'
                            : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
                        } ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
                        title={isSidebarCollapsed ? item.label : undefined}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon className="w-4 h-4 shrink-0" />
                          {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </div>
                        {!isSidebarCollapsed && item.badge && (
                          <span
                            className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                              isActive ? 'bg-white/20 text-white' : 'bg-surface-subtle text-ink-secondary'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Sidebar Bottom: Role & Profile */}
          <div className="p-3 border-t border-line bg-surface-subtle/40">
            {!isSidebarCollapsed ? (
              <div className="space-y-2">
                <CustomVisibleFieldsBar scope="sidebar" tenant={activeTenant} compact />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] text-ink-muted font-medium">Plan:</span>
                  <span className="font-bold text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {entitlements.planName}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] text-ink-muted font-medium">Scope:</span>
                  <span className={`font-bold text-[11px] px-2 py-0.5 rounded-full ${activeRoleObj.badgeColor || 'bg-primary-soft text-primary'}`}>
                    {activeRoleObj.badge || currentRole.replace('TENANT_', '')}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <Link
                    href="/portal"
                    className="text-[11px] text-ink-secondary hover:text-primary font-semibold flex items-center gap-1"
                  >
                    <span>External Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  <Link
                    href="/jobs"
                    className="text-[11px] text-indigo-600 hover:underline font-semibold flex items-center gap-1"
                  >
                    <Briefcase className="w-3 h-3" />
                    <span>Barina Jobs</span>
                  </Link>
                  {isSuperAdmin && (
                    <Link
                      href="/super-admin/dashboard"
                      className="text-[11px] text-primary font-semibold hover:underline"
                    >
                      Super Admin →
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push('/login');
                  }}
                  className="w-full mt-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Link href="/portal" className="flex justify-center text-primary" title="External Portal">
                  <ExternalLink className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push('/login');
                  }}
                  className="flex justify-center text-rose-600 hover:text-rose-700 p-1"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* =========================================================================
          RIGHT MAIN CANVAS: Top Navigation Bar & Page Content
         ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="h-16 px-6 bg-surface-card border-b border-line flex items-center justify-between sticky top-0 z-20 shadow-xs print:hidden">
          {/* Left: Breadcrumbs & Industry Badge */}
          <div className="flex items-center gap-2.5 truncate">
            <span className="text-xs font-semibold text-ink-muted">
              {hidePlatformBadge ? brandDisplayName : 'Barina'}
            </span>
            <span className="text-ink-muted text-xs">/</span>
            <span
              style={{ color: brandAccent }}
              className="text-xs font-bold flex items-center gap-1"
            >
              <IndustryIcon className="w-3.5 h-3.5" />
              <span>{activeBranding.enabled ? activeBranding.terminology.workspaceLabel : industryDef.name}</span>
            </span>
            <span className="text-ink-muted text-xs">/</span>
            <span className="text-xs font-bold text-ink-primary truncate">
              {pathname === '/dashboard'
                ? `${industryDef.name} Dashboard`
                : pathname.replace('/', '').replace(/-/g, ' ').toUpperCase()}
            </span>
          </div>

          {/* Right: Actions, Role Selector & User Profile */}
          <div className="flex items-center gap-3">
            {/* Global Search Bar (Cmd+K) */}
            <button
              onClick={() => setShowCommandPalette(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-line bg-surface-subtle hover:bg-surface-card text-ink-secondary hover:text-ink-primary text-xs transition"
            >
              <Search className="w-3.5 h-3.5 text-ink-muted" />
              <span>Search {industryDef.name}...</span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-card border border-line text-[10px] font-mono text-ink-muted">
                ⌘K
              </kbd>
            </button>

            {/* Multi-Branch Isolation Switcher */}
            {(() => {
              const allTenantBranches = (activeTenant?.id && branchesByTenant[activeTenant.id]) || [];
              const assignedBranchIds = activeMembership?.branchIds || [];
              const isOwnerRole =
                currentRole === UserRole.TENANT_OWNER || currentRole === UserRole.SUPER_ADMIN;
              const isBranchRestricted = !isOwnerRole && assignedBranchIds.length > 0;
              const visibleBranches = isBranchRestricted
                ? allTenantBranches.filter(
                    (b) => assignedBranchIds.includes(b.id) || assignedBranchIds.includes(b.code)
                  )
                : allTenantBranches;
              const isAllBranchOwner =
                isOwnerRole || (currentRole === UserRole.TENANT_ADMIN && assignedBranchIds.length === 0);
              const currentBranch = visibleBranches.find(
                (b) => b.id === activeBranchId || b.code === activeBranchId
              );
              const branchLabel =
                !activeBranchId || activeBranchId === 'ALL'
                  ? isAllBranchOwner
                    ? 'All Branches (HQ)'
                    : visibleBranches[0]?.name || 'Main HQ'
                  : currentBranch
                  ? `${currentBranch.name} (${currentBranch.code})`
                  : activeBranchId;

              return (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBranchDropdown(!showBranchDropdown);
                      setShowRoleDropdown(false);
                      setShowUserDropdown(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line bg-surface-subtle hover:bg-surface-card text-xs font-semibold text-ink-primary transition"
                    title="Switch isolated branch workspace"
                  >
                    <Building2 className="w-3.5 h-3.5 text-teal-700" />
                    <span className="max-w-[150px] truncate">{branchLabel}</span>
                    {isBranchRestricted && <Lock className="w-3 h-3 text-amber-600" />}
                    <ChevronDown className="w-3.5 h-3.5 text-ink-muted" />
                  </button>

                  {showBranchDropdown && (
                    <div className="absolute right-0 mt-2 w-72 bg-surface-card rounded-2xl border border-line shadow-xl z-40 p-2">
                      <div className="px-2.5 py-1.5 border-b border-line mb-1.5 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                          Branch Data Isolation
                        </span>
                        <span className="text-[10px] font-mono text-teal-700 font-semibold">
                          {visibleBranches.length} Branch{visibleBranches.length === 1 ? '' : 'es'}
                        </span>
                      </div>

                      {isAllBranchOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBranch('ALL');
                            setShowBranchDropdown(false);
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between transition ${
                            !activeBranchId || activeBranchId === 'ALL'
                              ? 'bg-teal-50 text-teal-800 font-bold'
                              : 'hover:bg-surface-subtle text-ink-primary'
                          }`}
                        >
                          <div>
                            <div>All Branches (Consolidated HQ)</div>
                            <div className="text-[10px] text-ink-muted font-normal">
                              Owner cross-branch visibility
                            </div>
                          </div>
                          {(!activeBranchId || activeBranchId === 'ALL') && (
                            <Check className="w-3.5 h-3.5 text-teal-700" />
                          )}
                        </button>
                      )}

                      <div className="max-h-56 overflow-y-auto space-y-0.5 mt-1">
                        {visibleBranches.map((b) => {
                          const isSelected = activeBranchId === b.id || activeBranchId === b.code;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => {
                                setActiveBranch(b.id);
                                setShowBranchDropdown(false);
                              }}
                              className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between transition ${
                                isSelected
                                  ? 'bg-primary-soft text-primary font-bold'
                                  : 'hover:bg-surface-subtle text-ink-primary'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="truncate">{b.name}</div>
                                <div className="text-[10px] font-mono text-ink-muted">
                                  {b.code} {b.isMainBranch ? '• Main HQ' : '• Isolated Branch'}
                                </div>
                              </div>
                              {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      {isAllBranchOwner && (
                        <div className="border-t border-line mt-1.5 pt-1.5">
                          <Link
                            href="/branches"
                            onClick={() => setShowBranchDropdown(false)}
                            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-primary hover:bg-surface-subtle transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add / Manage Branches</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Industry-Aware Role Switcher Pill with Full Isolation Support */}
            <div className="relative">
              <button
                onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-subtle border border-line text-xs font-semibold text-ink-primary hover:bg-surface-card transition shadow-xs group"
                title={`Active Preview Role: ${activeRoleObj.label} (${activeRoleObj.badge})`}
              >
                <KeyRound className="w-3.5 h-3.5 text-primary group-hover:rotate-12 transition-transform shrink-0" />
                <span className="text-xs font-bold max-w-[130px] sm:max-w-[170px] truncate">
                  {activeRoleObj.label}
                </span>
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold uppercase shrink-0 ${
                    activeRoleObj.badgeColor || 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {activeRoleObj.badge}
                </span>
                <ChevronDown className="w-3 h-3 text-ink-muted group-hover:text-ink-primary transition shrink-0" />
              </button>

              {showRoleDropdown && (
                <div className="absolute right-0 top-full mt-2 w-84 sm:w-96 bg-white rounded-2xl shadow-2xl border border-line py-2.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-2 border-b border-line mb-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider">
                        Switch Preview Role
                      </span>
                      <span
                        style={{ color: industryDef.accentColor, backgroundColor: industryDef.softColor }}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                      >
                        {industryDef.badge}
                      </span>
                    </div>
                    <div className="text-[11px] text-ink-secondary mt-0.5">
                      Roles and isolated features configured for {industryDef.name}
                    </div>
                  </div>

                  <div className="max-h-[380px] overflow-y-auto px-2 space-y-3">
                    {/* Category 1: Full Administrative Access */}
                    {adminRoles.length > 0 && (
                      <div className="space-y-1">
                        <div className="px-1 text-[9px] font-bold uppercase tracking-wider text-emerald-700 flex items-center justify-between">
                          <span>Full Administrative Access</span>
                          <span className="text-[9px] font-mono font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                            Universal All Modules
                          </span>
                        </div>
                        {adminRoles.map((r) => {
                          const isSelected = activeRoleObj.id === r.id;
                          return (
                            <button
                              key={r.id}
                              onClick={() => {
                                setUserRole(r.baseRole, r.label, r.id);
                                setShowRoleDropdown(false);
                                if (r.href && pathname !== r.href) {
                                  router.push(r.href);
                                }
                              }}
                              className={`w-full text-left p-2.5 rounded-xl border transition flex items-start justify-between gap-2 ${
                                isSelected
                                  ? 'bg-emerald-50/80 border-emerald-500 text-emerald-950 font-bold shadow-xs'
                                  : 'border-transparent hover:bg-surface-subtle text-ink-primary'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold truncate">{r.label}</span>
                                  <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold uppercase ${r.badgeColor}`}>
                                    {r.badge}
                                  </span>
                                </div>
                                <div className="text-[11px] text-ink-secondary font-normal mt-0.5 leading-tight">
                                  {r.subtitle}
                                </div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Category 2: Faculty & Staff Workspaces (Isolated) */}
                    {staffRoles.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-line">
                        <div className="px-1 text-[9px] font-bold uppercase tracking-wider text-indigo-700 flex items-center justify-between">
                          <span>Faculty & Staff Workspaces</span>
                          <span className="text-[9px] font-mono font-bold bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded">
                            Role Isolated
                          </span>
                        </div>
                        {staffRoles.map((r) => {
                          const isSelected = activeRoleObj.id === r.id;
                          return (
                            <button
                              key={r.id}
                              onClick={() => {
                                setUserRole(r.baseRole, r.label, r.id);
                                setShowRoleDropdown(false);
                                if (r.href && pathname !== r.href) {
                                  router.push(r.href);
                                }
                              }}
                              className={`w-full text-left p-2.5 rounded-xl border transition flex items-start justify-between gap-2 ${
                                isSelected
                                  ? 'bg-primary-soft/70 border-primary text-primary font-bold shadow-xs'
                                  : 'border-transparent hover:bg-surface-subtle text-ink-primary'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold truncate">{r.label}</span>
                                  <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold uppercase ${r.badgeColor}`}>
                                    {r.badge}
                                  </span>
                                </div>
                                <div className="text-[11px] text-ink-secondary font-normal mt-0.5 leading-tight">
                                  {r.subtitle}
                                </div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Category 3: External Access Portals */}
                    {portalRoles.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-line">
                        <div className="px-1 text-[9px] font-bold uppercase tracking-wider text-amber-700 flex items-center justify-between">
                          <span>External Access Portals</span>
                          <span className="text-[9px] font-mono font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded">
                            Portal View
                          </span>
                        </div>
                        {portalRoles.map((r) => {
                          const isSelected = activeRoleObj.id === r.id;
                          return (
                            <button
                              key={r.id}
                              onClick={() => {
                                setUserRole(r.baseRole, r.label, r.id);
                                setShowRoleDropdown(false);
                                if (r.href && pathname !== r.href) {
                                  router.push(r.href);
                                }
                              }}
                              className={`w-full text-left p-2.5 rounded-xl border transition flex items-start justify-between gap-2 ${
                                isSelected
                                  ? 'bg-amber-50 border-amber-500 text-amber-900 font-bold shadow-xs'
                                  : 'border-transparent hover:bg-surface-subtle text-ink-primary'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold truncate">{r.label}</span>
                                  <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold uppercase ${r.badgeColor}`}>
                                    {r.badge}
                                  </span>
                                </div>
                                <div className="text-[11px] text-ink-secondary font-normal mt-0.5 leading-tight">
                                  {r.subtitle}
                                </div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="border-t border-line mt-2 pt-2 px-3 flex items-center justify-between text-xs">
                    <span className="text-[10px] text-ink-muted">
                      🔒 Active Role dynamically filters sidebar
                    </span>
                    {isSuperAdmin && (
                      <Link
                        href="/super-admin/dashboard"
                        onClick={() => setShowRoleDropdown(false)}
                        className="text-primary hover:underline font-bold text-xs"
                      >
                        Super Admin →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* External Portal Shortcut */}
            <Link
              href="/portal"
              className="p-2 rounded-xl border border-line text-ink-secondary hover:text-primary hover:bg-surface-subtle transition"
              title="Open External Customer / Student / Patient Portal"
            >
              <ExternalLink className="w-4 h-4" />
            </Link>

            {/* User Profile & Logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-line">
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center font-bold text-xs">
                {user?.firstName?.[0] || 'A'}
              </div>
              <div className="hidden lg:block text-left text-xs">
                <span className="font-bold text-ink-primary block leading-none">{user?.firstName || 'Dr. Alistair'}</span>
                <span className="text-[10px] text-ink-muted">{industryDef.demoTenant.ownerTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push('/login');
                }}
                title="Logout"
                className="ml-1 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Page Workspace Content (Protected by Plan Entitlements & Role Isolation) */}
        <main className="flex-1 p-6 overflow-y-auto print:p-0 print:overflow-visible">
          {!isPlanRoutePermitted ? (
            <PlanModuleGate
              planName={entitlements.planName}
              requestedPath={pathname}
              onReturnToDashboard={() => router.push('/dashboard')}
              isSuperAdmin={isSuperAdmin}
            />
          ) : isRoutePermitted ? (
            <div key={`${activeTenant?.id || 't'}:${activeBranchId || 'HQ-01'}`}>{children}</div>
          ) : (
            <RoleAccessGate
              activeRole={activeRoleObj}
              requestedPath={pathname}
              onSwitchAdmin={() => {
                const adminRole = availableIndustryRoles.find((r) => r.allRoutes) || availableIndustryRoles[0];
                setUserRole(adminRole.baseRole, adminRole.label, adminRole.id);
              }}
              onReturnToWorkspace={() => {
                router.push(activeRoleObj.href || '/teacher-workspace');
              }}
            />
          )}
        </main>
      </div>

      {/* =========================================================================
          COMMAND PALETTE MODAL (Cmd+K)
         ========================================================================= */}
      {showCommandPalette && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-surface-card rounded-2xl border border-line shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-3 border-b border-line flex items-center gap-2">
              <Search className="w-4 h-4 text-ink-muted" />
              <input
                type="text"
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder={`Search ${industryDef.name} modules, records, and pages...`}
                className="flex-1 text-xs bg-transparent border-none text-ink-primary placeholder:text-ink-muted focus:outline-none"
              />
              <button onClick={() => setShowCommandPalette(false)} className="text-ink-muted hover:text-ink-primary">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              <div className="px-3 py-1 text-[10px] font-bold text-ink-muted uppercase">
                {industryDef.name} Modules
              </div>
              {searchResults.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    onClick={() => {
                      setShowCommandPalette(false);
                      router.push(item.href);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-surface-subtle flex items-center justify-between text-xs transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-ink-secondary" />
                      <span className="font-semibold text-ink-primary">{item.label}</span>
                    </div>
                    <span className="text-[10px] text-ink-muted">{item.group}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
