'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShieldAlert,
  LayoutDashboard,
  BarChart3,
  Activity,
  FolderTree,
  Layers,
  Sliders,
  Compass,
  Users,
  CreditCard,
  KeyRound,
  FileText,
  Settings,
  GitBranch,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
  Bell,
  Sparkles,
  ExternalLink,
  Check,
  X,
  Server,
  Database,
  ArrowUpRight,
  GraduationCap,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  SlidersHorizontal,
  FolderKanban,
  AlertCircle,
  Globe,
  LogOut,
} from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { isPlatformRootHostClient } from '@/lib/white-label';
import { useAuthStore } from '@/store/auth-store';
import { CreateCompanyModal } from '@/components/super-admin/CreateCompanyModal';

interface INavItem {
  label: string;
  href: string;
  icon: any;
  badge?: string;
  badgeColor?: string;
}

interface INavGroup {
  group: string;
  items: INavItem[];
}

const SUPER_ADMIN_NAV: INavGroup[] = [
  {
    group: 'PLATFORM OVERVIEW',
    items: [
      { label: 'Control Center Dashboard', href: '/super-admin/dashboard', icon: LayoutDashboard },
      { label: 'Website Leads & CRM', href: '/super-admin/leads', icon: Sparkles, badge: 'LIVE', badgeColor: 'bg-emerald-500/20 text-emerald-400' },
      { label: 'Platform Analytics', href: '/super-admin/analytics', icon: BarChart3 },
      { label: 'System Health & Infra', href: '/super-admin/monitoring', icon: Activity, badge: 'HEALTHY', badgeColor: 'bg-emerald-500/20 text-emerald-400' },
    ],
  },
  {
    group: 'BARINA JOBS MARKETPLACE',
    items: [
      { label: 'Jobs Marketplace Hub', href: '/super-admin/jobs', icon: Briefcase, badge: 'JOBS', badgeColor: 'bg-indigo-500/20 text-indigo-400' },
      { label: 'Job Approvals Queue', href: '/super-admin/jobs/approvals', icon: FolderTree },
      { label: 'Employers & Verification', href: '/super-admin/jobs/employers', icon: Building2 },
      { label: 'Categories & Locations', href: '/super-admin/jobs/categories', icon: Globe },
      { label: 'Trust & Safety Reports', href: '/super-admin/jobs/reports', icon: ShieldAlert },
      { label: 'Marketplace Analytics', href: '/super-admin/jobs/analytics', icon: BarChart3 },
    ],
  },
  {
    group: 'INDUSTRY CONTROL CENTER',
    items: [
      { label: 'Universal Industry Hub', href: '/super-admin/industries', icon: FolderTree, badge: '6 Core', badgeColor: 'bg-indigo-500/20 text-indigo-400' },
      { label: 'Education & Institution Hub', href: '/super-admin/education', icon: GraduationCap, badge: 'ERP+SIS+LMS', badgeColor: 'bg-emerald-500/20 text-emerald-400' },
      { label: 'Module Registry', href: '/super-admin/modules', icon: Layers, badge: '48' },
      { label: 'Feature Registry', href: '/super-admin/features', icon: Sliders, badge: '184' },
      { label: 'Navigation Builder', href: '/super-admin/navigation-builder', icon: Compass },
      { label: 'Dashboard Builder', href: '/super-admin/dashboard-builder', icon: SlidersHorizontal },
      { label: 'Version Control', href: '/super-admin/version-control', icon: GitBranch },
    ],
  },
  {
    group: 'BUSINESS MANAGEMENT',
    items: [
      { label: 'Companies & Tenants', href: '/super-admin/tenants', icon: Users, badge: '342' },
      { label: '+ Create Company', href: '/super-admin/tenants?create=1', icon: Plus, badge: 'NEW', badgeColor: 'bg-emerald-500/20 text-emerald-400' },
      { label: 'White-Label & Domains', href: '/super-admin/white-label', icon: Globe, badge: 'DOMAINS', badgeColor: 'bg-emerald-500/20 text-emerald-400' },
      { label: 'Custom Feature Requests', href: '/super-admin/feature-requests', icon: Sparkles, badge: '14 Pending', badgeColor: 'bg-amber-500/20 text-amber-400' },
      { label: 'Tenant Workspace Preview', href: '/super-admin/workspace-preview', icon: ExternalLink },
    ],
  },
  {
    group: 'SUBSCRIPTION & BILLING',
    items: [
      { label: 'Plans & Feature Pricing', href: '/super-admin/subscriptions', icon: CreditCard },
      { label: 'Escrow Settlements', href: '/super-admin/settlements', icon: BarChart3 },
    ],
  },
  {
    group: 'USER & ACCESS MANAGEMENT',
    items: [
      { label: 'Roles & Permission Matrix', href: '/super-admin/permissions', icon: KeyRound },
      { label: 'Audit Logs & Trails', href: '/super-admin/audit-logs', icon: FileText },
    ],
  },
  {
    group: 'PLATFORM OPERATIONS',
    items: [
      { label: 'System Settings', href: '/super-admin/settings', icon: Settings },
    ],
  },
];

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, switchIndustry, logout, isAuthenticated, _hasHydrated } = useAuthStore();

  const isCustomDomainHost =
    typeof window !== 'undefined' && !isPlatformRootHostClient(window.location.hostname);

  useEffect(() => {
    if (isCustomDomainHost) {
      logout();
      router.replace('/login');
      return;
    }
    if (_hasHydrated && (!isAuthenticated || !user?.isPlatformAdmin)) {
      router.replace('/login');
    }
  }, [isCustomDomainHost, _hasHydrated, isAuthenticated, user?.isPlatformAdmin, logout, router]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryType>(IndustryType.REAL_ESTATE);
  const [showIndustryDropdown, setShowIndustryDropdown] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showCreateCompanyModal, setShowCreateCompanyModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Shortcut Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowIndustryDropdown(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const currentIndDef = INDUSTRY_REGISTRY[selectedIndustry] || INDUSTRY_REGISTRY[IndustryType.REAL_ESTATE];
  const CurrentIcon = currentIndDef.icon;

  const allIndustries = Object.values(INDUSTRY_REGISTRY).filter((i) => i.id !== IndustryType.CUSTOM);

  if (isCustomDomainHost || !_hasHydrated || !isAuthenticated || !user?.isPlatformAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-xs text-slate-400">
        Verifying Super Admin session...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100 font-sans antialiased">
      {/* =========================================================================
          SUPER ADMIN MASTER SIDEBAR (Collapsible 260px expanded / 76px collapsed)
         ========================================================================= */}
      <aside
        className={`bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 transition-all duration-200 z-30 sticky top-0 h-screen select-none ${
          isSidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Top Brand Header */}
          <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/80">
            {!isSidebarCollapsed ? (
              <div className="flex items-center gap-3 truncate">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-primary text-white flex items-center justify-center font-bold text-sm shadow-md shadow-indigo-500/20 shrink-0">
                  <ShieldAlert className="w-5 h-5 text-white" />
                </div>
                <div className="truncate">
                  <div className="font-extrabold text-sm tracking-tight text-white flex items-center gap-1.5">
                    <span>Barina</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                      CONTROL
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider truncate">
                    Universal Platform Admin
                  </p>
                </div>
              </div>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm mx-auto shadow-md">
                <ShieldAlert className="w-5 h-5" />
              </div>
            )}

            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Universal Industry Switcher Selector (Section 1 & 5) */}
          {!isSidebarCollapsed && (
            <div className="p-3 border-b border-slate-800/80 bg-slate-950/40 relative">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5 px-1">
                Universal Industry Scope:
              </span>
              <button
                onClick={() => setShowIndustryDropdown(!showIndustryDropdown)}
                className="w-full p-2 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-indigo-500 flex items-center justify-between transition text-left group"
              >
                <div className="flex items-center gap-2 truncate">
                  <div
                    style={{ backgroundColor: currentIndDef.accentColor }}
                    className="w-6 h-6 rounded-lg text-white flex items-center justify-center shrink-0 text-xs"
                  >
                    <CurrentIcon className="w-3.5 h-3.5" />
                  </div>
                  <div className="truncate">
                    <span className="text-xs font-bold text-white block truncate">{currentIndDef.name}</span>
                    <span className="text-[10px] text-slate-400 block truncate">{currentIndDef.badge}</span>
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-white shrink-0 ml-1" />
              </button>

              {/* Universal Industry Switcher Dropdown */}
              {showIndustryDropdown && (
                <div className="absolute left-3 right-3 top-16 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100 space-y-1">
                  <div className="px-2 py-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800 mb-1">
                    Universal Scope Select
                  </div>
                  {allIndustries.map((ind) => {
                    const Icon = ind.icon;
                    const isSelected = selectedIndustry === ind.id;
                    return (
                      <button
                        key={ind.id}
                        onClick={() => {
                          setSelectedIndustry(ind.id);
                          setShowIndustryDropdown(false);
                          router.push(`/super-admin/industries?industry=${ind.id}`);
                        }}
                        className={`w-full text-left p-2 rounded-xl flex items-center justify-between text-xs transition ${
                          isSelected ? 'bg-indigo-600/20 text-indigo-300 font-bold border border-indigo-500/30' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <div style={{ backgroundColor: ind.accentColor }} className="w-5 h-5 rounded text-white flex items-center justify-center shrink-0">
                            <Icon className="w-3 h-3" />
                          </div>
                          <span className="truncate">{ind.name}</span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                      </button>
                    );
                  })}
                  <div className="pt-1.5 mt-1.5 border-t border-slate-800">
                    <Link
                      href="/super-admin/industries"
                      onClick={() => setShowIndustryDropdown(false)}
                      className="w-full p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <FolderTree className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Open Industry Hub</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation Groups */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-4">
            {SUPER_ADMIN_NAV.map((grp) => (
              <div key={grp.group} className="space-y-1">
                {!isSidebarCollapsed && (
                  <h4 className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {grp.group}
                  </h4>
                )}
                <div className="space-y-0.5">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                          isActive
                            ? 'bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/30'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800'
                        } ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
                        title={isSidebarCollapsed ? item.label : undefined}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-white" />
                          {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </div>
                        {!isSidebarCollapsed && item.badge && (
                          <span
                            className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                              item.badgeColor || (isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400')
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

          {/* Sidebar Bottom: Return to Business Workspace */}
          <div className="p-3 border-t border-slate-800 bg-slate-950/60">
            {!isSidebarCollapsed ? (
              <div className="space-y-2">
                <Link
                  href="/dashboard"
                  onClick={() => switchIndustry(selectedIndustry)}
                  className="flex items-center justify-between p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
                >
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-indigo-400" />
                    <span>Launch Tenant View</span>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-between p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-xs font-semibold text-rose-300 hover:text-rose-200 transition"
                >
                  <div className="flex items-center gap-2">
                    <LogOut className="w-4 h-4 text-rose-400" />
                    <span>Logout</span>
                  </div>
                  <span className="text-[10px] text-rose-400/80">Exit</span>
                </button>
                <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
                  <span>Version: v2.4.0-universal</span>
                  <span className="text-emerald-400">● Live</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Link href="/dashboard" className="flex justify-center text-indigo-400 p-2" title="Launch Tenant View">
                  <Compass className="w-5 h-5" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex justify-center text-rose-400 hover:text-rose-300 p-2 rounded-lg hover:bg-rose-500/10 transition"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* =========================================================================
          RIGHT MAIN CANVAS: Top Cockpit Header & Page Content
         ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Cockpit Top Navigation Header */}
        <header className="h-16 px-6 bg-slate-900 border-b border-slate-800 flex items-center justify-between sticky top-0 z-20 shadow-sm">
          {/* Left: Breadcrumbs & Cluster Health Status */}
          <div className="flex items-center gap-3 truncate">
            <span className="text-xs font-bold text-slate-400">Super Admin Cockpit</span>
            <span className="text-slate-600">/</span>
            <span className="text-xs font-bold text-white truncate">
              {pathname === '/super-admin/dashboard'
                ? 'Universal Platform Overview'
                : pathname.replace('/super-admin/', '').replace('-', ' ').toUpperCase()}
            </span>
            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>All {allIndustries.length} Industries Operational</span>
            </div>
          </div>

          {/* Right: Quick Search, Quick Actions, Admin Profile */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCommandPalette(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-950 hover:border-slate-700 text-slate-400 hover:text-white text-xs transition"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search control center...</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setShowCreateCompanyModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/25 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Company</span>
            </button>

            <Link
              href="/super-admin/industries"
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>Industry Hub</span>
            </Link>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs ring-2 ring-indigo-400/20">
                SA
              </div>
              <div className="hidden lg:block text-left text-xs">
                <span className="font-bold text-white block leading-none">
                  {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Super Administrator'}
                </span>
                <span className="text-[10px] text-slate-400">Root Governance</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="ml-1 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:text-white text-xs font-semibold transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Master Page Content Canvas */}
        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* CREATE COMPANY MODAL */}
      {showCreateCompanyModal && (
        <CreateCompanyModal
          defaultIndustry={selectedIndustry}
          onClose={() => setShowCreateCompanyModal(false)}
          onCreated={(tenant) => {
            setShowCreateCompanyModal(false);
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('barina:tenant-created', { detail: tenant }));
            }
            router.push(`/super-admin/tenants?created=${encodeURIComponent(tenant.name)}`);
          }}
        />
      )}

      {/* COMMAND PALETTE MODAL */}
      {showCommandPalette && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-3 border-b border-slate-800 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search industries, modules, tenants, settings..."
                className="flex-1 text-xs bg-transparent border-none text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button onClick={() => setShowCommandPalette(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1 text-xs">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-500 uppercase">
                Direct Navigation
              </div>
              {SUPER_ADMIN_NAV.flatMap((g) => g.items)
                .filter((item) => item.label.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      onClick={() => {
                        setShowCommandPalette(false);
                        router.push(item.href);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center justify-between transition text-slate-300 hover:text-white"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-indigo-400" />
                        <span>{item.label}</span>
                      </div>
                      <span className="text-[10px] text-slate-500">{item.href}</span>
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
