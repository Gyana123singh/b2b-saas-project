'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase, Building2, Compass, Globe, Search, Shield, UserCheck } from 'lucide-react';
import { JobLanguageCode } from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';

export function useJobsLanguage() {
  const [lang, setLang] = useState<JobLanguageCode>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('barina_jobs_lang') as JobLanguageCode | null;
      if (saved === 'en' || saved === 'or' || saved === 'hi') {
        setLang(saved);
      }
    } catch {
      // Ignore storage access
    }
  }, []);

  const updateLang = (next: JobLanguageCode) => {
    setLang(next);
    try {
      window.localStorage.setItem('barina_jobs_lang', next);
    } catch {
      // Ignore storage write
    }
  };

  return { lang, setLang: updateLang };
}

export function JobsMarketplaceShell({
  children,
  lang,
  onLangChange,
}: {
  children: React.ReactNode;
  lang?: JobLanguageCode;
  onLangChange?: (lang: JobLanguageCode) => void;
}) {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuthStore();

  const navLinks = [
    { href: '/jobs', label: 'Jobs Home', icon: Compass },
    { href: '/jobs/search', label: 'Search Jobs', icon: Search },
    { href: '/jobs/companies', label: 'Employers', icon: Building2 },
    { href: '/career-advice', label: 'Career Advice', icon: Briefcase },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <Link href="/jobs" className="flex items-center gap-2.5 shrink-0">
              <img
                src="/images/barina-logo.png"
                alt="Barina Jobs"
                className="w-8 h-8 rounded-lg object-contain"
              />
              <div>
                <div className="font-extrabold text-base tracking-tight text-slate-900 leading-none">
                  Barina Jobs
                </div>
                <div className="text-[10px] font-semibold text-indigo-600">
                  Berhampur • Odisha • India
                </div>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((n) => {
                const active = pathname === n.href;
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                      active
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <n.icon className="w-3.5 h-3.5" />
                    {n.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {onLangChange && lang && (
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                <Globe className="w-3.5 h-3.5 text-slate-400 mx-1.5 hidden sm:block" />
                {(['en', 'or', 'hi'] as JobLanguageCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onLangChange(code)}
                    className={`px-2 py-1 rounded-lg transition ${
                      lang === code ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'or' ? 'ଓଡ଼ିଆ' : 'हिंदी'}
                  </button>
                ))}
              </div>
            )}

            <Link
              href="/job-seeker/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Candidate</span>
            </Link>

            <Link
              href="/employer/dashboard"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold whitespace-nowrap transition"
            >
              Post a Job
            </Link>

            {isAuthenticated && user?.isPlatformAdmin && (
              <Link
                href="/super-admin/jobs"
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                <Shield className="w-3.5 h-3.5" /> Admin
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
          <div className="space-y-2">
            <div className="text-base font-extrabold text-white">Barina Jobs</div>
            <p className="text-slate-400 leading-relaxed">
              Local-first job discovery &amp; recruitment ecosystem by BarinaTech, launching across Berhampur, Ganjam &amp; Odisha.
            </p>
          </div>
          <div className="space-y-2">
            <div className="font-bold text-white uppercase tracking-wider text-[11px]">Discover</div>
            <div className="flex flex-col gap-1.5">
              <Link href="/jobs/search" className="hover:text-white">All Jobs</Link>
              <Link href="/jobs/urgent" className="hover:text-white">Urgent Hiring</Link>
              <Link href="/jobs/walk-in" className="hover:text-white">Walk-in Interviews</Link>
              <Link href="/jobs/internships" className="hover:text-white">Internships</Link>
              <Link href="/jobs/remote" className="hover:text-white">Work From Home</Link>
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-bold text-white uppercase tracking-wider text-[11px]">Portals</div>
            <div className="flex flex-col gap-1.5">
              <Link href="/job-seeker/dashboard" className="hover:text-white">Job Seeker Portal</Link>
              <Link href="/employer/dashboard" className="hover:text-white">Employer Portal</Link>
              <Link href="/about/jobs" className="hover:text-white">About Barina Jobs</Link>
              <Link href="/contact/jobs" className="hover:text-white">Support &amp; Trust Desk</Link>
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-bold text-white uppercase tracking-wider text-[11px]">BarinaTech Support</div>
            <p className="text-slate-400">Berhampur / Bhubaneswar, Odisha, India</p>
            <p className="text-slate-400">Email: contact.barinatech@gmail.com</p>
            <p className="text-slate-400">Helpline: +91 63703 62109</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
