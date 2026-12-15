'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Building2, MapPin, Search } from 'lucide-react';
import { jobsApi } from '@/lib/jobs-api';
import { JobsMarketplaceShell, useJobsLanguage } from '@/components/jobs/JobsMarketplaceShell';

export default function JobsCompaniesDirectoryPage() {
  const { lang, setLang } = useJobsLanguage();
  const [q, setQ] = useState('');
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCompanies = async () => {
    setLoading(true);
    try {
      const data = await jobsApi.getCompanies({ q: q || undefined });
      setCompanies(data?.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  return (
    <JobsMarketplaceShell lang={lang} onLangChange={setLang}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Registered Employers</h1>
            <p className="text-xs text-slate-500 mt-1">
              Discover verified businesses, offices, clinics, hotels, and organizations hiring across Berhampur, Ganjam &amp; Odisha.
            </p>
          </div>
          <div className="flex gap-2 w-full md:w-80">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadCompanies()}
                placeholder="Search company or city..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={loadCompanies}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Find
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center text-xs text-slate-500">
            No employer organizations registered yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {companies.map((c) => (
              <Link
                key={c._id}
                href={`/jobs/companies/${c.slug}`}
                className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-5 shadow-sm transition space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  {c.verificationStatus === 'VERIFIED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                      <BadgeCheck className="w-3 h-3" /> Verified
                    </span>
                  )}
                </div>
                <div className="text-base font-extrabold text-slate-900">{c.companyName}</div>
                <div className="text-xs text-slate-500 line-clamp-2">
                  {c.tagline || c.industrySector || c.organizationType}
                </div>
                <div className="text-xs text-slate-600 flex items-center gap-1 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{c.city}, {c.district}, {c.state}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </JobsMarketplaceShell>
  );
}
