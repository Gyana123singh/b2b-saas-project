'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { JobEmploymentType, WorkMode } from '@businessos/shared';
import { Filter, MapPin, Search, ShieldCheck, X } from 'lucide-react';
import { jobsApi } from '@/lib/jobs-api';
import { JOBS_LOCALE_LABELS, formatEmploymentType } from '@/lib/jobs-i18n';
import { JobListingCard, PublicJobCardData } from './JobListingCard';
import { JobsMarketplaceShell, useJobsLanguage } from './JobsMarketplaceShell';

export function JobSearchConsole({
  pageTitle,
  pageSubtitle,
  presetFilters = {},
}: {
  pageTitle: string;
  pageSubtitle: string;
  presetFilters?: Record<string, any>;
}) {
  const { lang, setLang } = useJobsLanguage();
  const labels = JOBS_LOCALE_LABELS[lang];

  const [q, setQ] = useState('');
  const [city, setCity] = useState(presetFilters.city || '');
  const [district, setDistrict] = useState(presetFilters.district || '');
  const [category, setCategory] = useState(presetFilters.category || '');
  const [employmentType, setEmploymentType] = useState(presetFilters.employmentType || '');
  const [workMode, setWorkMode] = useState(presetFilters.workMode || '');
  const [minSalary, setMinSalary] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(Boolean(presetFilters.urgentOnly));
  const [walkInOnly, setWalkInOnly] = useState(Boolean(presetFilters.walkInOnly));
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [jobs, setJobs] = useState<PublicJobCardData[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await jobsApi.searchJobs({
        q: q || undefined,
        city: city || undefined,
        district: district || undefined,
        category: category || undefined,
        employmentType: employmentType || undefined,
        workMode: workMode || undefined,
        minSalary: minSalary || undefined,
        verifiedOnly: verifiedOnly ? 'true' : undefined,
        urgentOnly: urgentOnly ? 'true' : undefined,
        walkInOnly: walkInOnly ? 'true' : undefined,
        sort,
        page,
        limit: 12,
      });
      setJobs(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 0);
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Unable to load job listings right now.');
    } finally {
      setLoading(false);
    }
  }, [q, city, district, category, employmentType, workMode, minSalary, verifiedOnly, urgentOnly, walkInOnly, sort, page]);

  useEffect(() => {
    Promise.all([jobsApi.getCategories().catch(() => []), jobsApi.getLocations().catch(() => [])]).then(
      ([cats, locs]) => {
        setCategories(cats || []);
        setLocations(locs || []);
      }
    );
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleToggleSave = async (jobId: string) => {
    try {
      if (savedIds.has(jobId)) {
        await jobsApi.unsaveJob(jobId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(jobId);
          return next;
        });
      } else {
        await jobsApi.saveJob(jobId);
        setSavedIds((prev) => new Set(prev).add(jobId));
      }
    } catch {
      // Unauthenticated user can sign in from Job Detail or Candidate Portal
    }
  };

  const uniqueCities = Array.from(new Set(locations.map((l) => l.city).filter(Boolean)));

  return (
    <JobsMarketplaceShell lang={lang} onLangChange={setLang}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              {labels.brandTag}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{pageTitle}</h1>
            <p className="text-sm text-slate-300">{pageSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-white/10 p-2 rounded-2xl backdrop-blur">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                value={q}
                onChange={(e) => {
                  setPage(1);
                  setQ(e.target.value);
                }}
                placeholder={labels.searchPlaceholder}
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-white text-slate-900 text-xs font-medium focus:outline-none"
              />
            </div>
            <div className="md:col-span-3 relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                list="jobs-city-suggestions"
                value={city}
                onChange={(e) => {
                  setPage(1);
                  setCity(e.target.value);
                }}
                placeholder={labels.locationPlaceholder}
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-white text-slate-900 text-xs font-medium focus:outline-none"
              />
              <datalist id="jobs-city-suggestions">
                {uniqueCities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white text-slate-900 text-xs font-semibold focus:outline-none"
              >
                <option value="recent">Newest First</option>
                <option value="relevant">Most Relevant</option>
                <option value="salary_desc">Salary: High to Low</option>
                <option value="salary_asc">Salary: Low to High</option>
              </select>
            </div>
            <button
              type="button"
              onClick={loadJobs}
              className="md:col-span-2 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition"
            >
              {labels.searchBtn}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* FILTER SIDEBAR */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Filter className="w-4 h-4 text-indigo-600" /> Filters
              </h2>
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  setCity('');
                  setDistrict('');
                  setCategory('');
                  setEmploymentType('');
                  setWorkMode('');
                  setMinSalary('');
                  setVerifiedOnly(false);
                  setUrgentOnly(false);
                  setWalkInOnly(false);
                  setPage(1);
                }}
                className="text-[11px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-0.5"
              >
                <X className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">District</label>
                <input
                  value={district}
                  onChange={(e) => {
                    setPage(1);
                    setDistrict(e.target.value);
                  }}
                  placeholder="e.g. Ganjam"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => {
                    setPage(1);
                    setCategory(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Employment Type</label>
                <select
                  value={employmentType}
                  onChange={(e) => {
                    setPage(1);
                    setEmploymentType(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                >
                  <option value="">All Types</option>
                  {Object.values(JobEmploymentType).map((t) => (
                    <option key={t} value={t}>
                      {formatEmploymentType(t)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Work Mode</label>
                <select
                  value={workMode}
                  onChange={(e) => {
                    setPage(1);
                    setWorkMode(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                >
                  <option value="">Any Mode</option>
                  {Object.values(WorkMode).map((m) => (
                    <option key={m} value={m}>
                      {m.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Minimum Monthly Pay (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={minSalary}
                  onChange={(e) => {
                    setPage(1);
                    setMinSalary(e.target.value);
                  }}
                  placeholder="e.g. 12000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => {
                      setPage(1);
                      setVerifiedOnly(e.target.checked);
                    }}
                  />
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{labels.verifiedEmployer}</span>
                </label>

                <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={urgentOnly}
                    onChange={(e) => {
                      setPage(1);
                      setUrgentOnly(e.target.checked);
                    }}
                  />
                  <span>{labels.urgentTab}</span>
                </label>

                <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={walkInOnly}
                    onChange={(e) => {
                      setPage(1);
                      setWalkInOnly(e.target.checked);
                    }}
                  />
                  <span>{labels.walkInTab}</span>
                </label>
              </div>
            </div>
          </aside>

          {/* RESULTS LIST */}
          <div className="lg:col-span-9 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Showing <strong>{jobs.length}</strong> of <strong>{total}</strong> published jobs
              </span>
              {totalPages > 1 && (
                <span>
                  Page {page} of {totalPages}
                </span>
              )}
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-52 rounded-2xl bg-white border border-slate-200 animate-pulse"
                  />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center space-y-2">
                <h3 className="text-base font-bold text-slate-900">{labels.emptyJobsTitle}</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">{labels.emptyJobsDesc}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {jobs.map((job) => (
                  <JobListingCard
                    key={job._id}
                    job={job}
                    isSaved={savedIds.has(job._id)}
                    onToggleSave={handleToggleSave}
                    applyLabel={labels.applyNow}
                  />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </JobsMarketplaceShell>
  );
}
