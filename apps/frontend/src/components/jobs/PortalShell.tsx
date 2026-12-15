'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LucideIcon, LogOut, Menu, X } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export interface PortalNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export function PortalShell({
  title,
  subtitle,
  accentClass = 'bg-indigo-600',
  navItems,
  children,
}: {
  title: string;
  subtitle: string;
  accentClass?: string;
  navItems: PortalNavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-200 flex flex-col justify-between transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <Link href="/jobs" className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-xl ${accentClass} flex items-center justify-center font-extrabold text-white text-sm`}>
                B
              </div>
              <div>
                <div className="font-extrabold text-sm text-white leading-none">{title}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{subtitle}</div>
              </div>
            </Link>
            <button type="button" onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-140px)]">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2 text-xs">
          <Link
            href="/jobs"
            className="block w-full text-center py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
          >
            Browse Public Jobs →
          </Link>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/jobs');
              }}
              className="w-full py-2 rounded-xl text-rose-300 hover:bg-rose-950/50 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-bold text-slate-700">{title}</span>
          </div>
          <div className="text-xs text-slate-600 flex items-center gap-3">
            {isAuthenticated && user ? (
              <span>
                Signed in as <strong className="text-slate-900">{user.firstName} {user.lastName}</strong>
              </span>
            ) : (
              <Link href="/login" className="font-bold text-indigo-600 hover:underline">
                Sign In
              </Link>
            )}
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">{children}</main>
      </div>
    </div>
  );
}
