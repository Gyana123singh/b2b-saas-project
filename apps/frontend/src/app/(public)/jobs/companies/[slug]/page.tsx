'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { BadgeCheck, Globe, MapPin, ShieldAlert } from 'lucide-react';
import { jobsApi } from '@/lib/jobs-api';
import { JobListingCard } from '@/components/jobs/JobListingCard';
import { JobsMarketplaceShell, useJobsLanguage } from '@/components/jobs/JobsMarketplaceShell';

export default function CompanyPublicProfilePage() {
  const params = useParams<{ slug: string }>();
  const { lang, setLang } = useJobsLanguage();
  const [data, setData] = useState<{ company: any; jobs: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params?.slug) return;
    jobsApi
      .getCompanyBySlug(params.slug)
      .then((res) => setData(res))
      .catch(() => setError('Company profile not found'))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  return (
    <JobsMarketplaceShell lang={lang} onLangChange={setLang}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {loading ? (
          <div className="h-48 rounded-3xl bg-white border border-slate-200 animate-pulse" />
        ) : error || !data?.company ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3">
            <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
            <div className="text-sm font-bold text-slate-900">{error || 'Not found'}</div>
            <Link href="/jobs/companies" className="text-xs font-bold text-indigo-600 hover:underline">
              Back to Employers
            </Link>
          </div>
        ) : (
          <>
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-extrabold text-slate-900">
                      {data.company.companyName}
                    </h1>
                    {data.company.verificationStatus === 'VERIFIED' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                        <BadgeCheck className="w-3.5 h-3.5" /> Verified Employer
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                        Unverified Organization
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {data.company.organizationType}
                    {data.company.industrySector ? ` • ${data.company.industrySector}` : ''}
                  </p>
                </div>
                {data.company.website && (
                  <a
                    href={data.company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <Globe className="w-3.5 h-3.5" /> Website
                  </a>
                )}
              </div>

              {data.company.about && (
                <p className="text-sm text-slate-700 leading-relaxed">{data.company.about}</p>
              )}

              <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  {data.company.address}, {data.company.city}, {data.company.district}, {data.company.state}
                </span>
                {data.company.employeeCountRange && (
                  <span>Team Size: {data.company.employeeCountRange}</span>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                Published Vacancies ({data.jobs.length})
              </h2>
              {data.jobs.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs text-slate-500">
                  This employer currently has no published openings.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.jobs.map((job) => (
                    <JobListingCard key={job._id} job={job} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </JobsMarketplaceShell>
  );
}
