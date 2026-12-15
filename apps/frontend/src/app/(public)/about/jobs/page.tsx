'use client';

import React from 'react';
import Link from 'next/link';
import { JobsMarketplaceShell, useJobsLanguage } from '@/components/jobs/JobsMarketplaceShell';

export default function AboutBarinaJobsPage() {
  const { lang, setLang } = useJobsLanguage();
  return (
    <JobsMarketplaceShell lang={lang} onLangChange={setLang}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Powered by BarinaTech BusinessOS
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900">About Barina Jobs</h1>
          <p className="text-sm text-slate-700 leading-relaxed">
            Barina Jobs is a local-first job discovery and recruitment marketplace built into the BarinaTech BusinessOS platform. Starting in Berhampur and Ganjam district, Odisha, our mission is to connect genuine local employers with skilled workers, freshers, and professionals through transparent job moderation, verified employer profiles, and multilingual access in English, Odia, and Hindi.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link href="/jobs/search" className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
              Explore Vacancies
            </Link>
            <Link href="/employer/dashboard" className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold">
              Employer Portal
            </Link>
          </div>
        </div>
      </div>
    </JobsMarketplaceShell>
  );
}
