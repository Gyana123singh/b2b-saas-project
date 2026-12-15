'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Flame,
  GraduationCap,
  Laptop,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { jobsApi } from '@/lib/jobs-api';
import { JOBS_LOCALE_LABELS } from '@/lib/jobs-i18n';
import { JobListingCard, PublicJobCardData } from '@/components/jobs/JobListingCard';
import { JobsMarketplaceShell, useJobsLanguage } from '@/components/jobs/JobsMarketplaceShell';

export default function PublicJobsHomePage() {
  const router = useRouter();
  const { lang, setLang } = useJobsLanguage();
  const labels = JOBS_LOCALE_LABELS[lang];

  const [query, setQuery] = useState('');
  const [city, setCity] = useState('Berhampur');
  const [categories, setCategories] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [featured, setFeatured] = useState<PublicJobCardData[]>([]);
  const [latest, setLatest] = useState<PublicJobCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      jobsApi.getCategories().catch(() => []),
      jobsApi.getLocations().catch(() => []),
      jobsApi.getFeaturedJobs().catch(() => []),
      jobsApi.searchJobs({ limit: 8, sort: 'recent' }).catch(() => ({ items: [] })),
    ])
      .then(([cats, locs, feat, lat]) => {
        setCategories(cats || []);
        setLocations(locs || []);
        setFeatured(feat || []);
        setLatest(lat?.items || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city.trim()) params.set('city', city.trim());
    router.push(`/jobs/search${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const quickCities = Array.from(new Set(locations.map((l) => l.city).filter(Boolean))).slice(0, 6);

  return (
    <JobsMarketplaceShell lang={lang} onLangChange={setLang}>
      {/* HERO */}
      <section className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold">
              <MapPin className="w-3.5 h-3.5" /> {labels.brandTag}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              {labels.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {labels.heroSubtitle}
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-white p-2 rounded-2xl shadow-xl max-w-4xl"
          >
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={labels.searchPlaceholder}
                className="w-full h-11 pl-10 pr-3 rounded-xl text-slate-900 text-sm focus:outline-none"
              />
            </div>
            <div className="md:col-span-4 relative border-t md:border-t-0 md:border-l border-slate-200">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={labels.locationPlaceholder}
                className="w-full h-11 pl-10 pr-3 rounded-xl text-slate-900 text-sm focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="md:col-span-2 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition"
            >
              {labels.searchBtn}
            </button>
          </form>

          {/* QUICK DISCOVERY PILLS */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/jobs/urgent"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/20 text-rose-200 border border-rose-500/30 font-bold hover:bg-rose-500/30 transition"
            >
              <Flame className="w-3.5 h-3.5" /> {labels.urgentTab}
            </Link>
            <Link
              href="/jobs/walk-in"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 text-amber-200 border border-amber-500/30 font-bold hover:bg-amber-500/30 transition"
            >
              <Users className="w-3.5 h-3.5" /> {labels.walkInTab}
            </Link>
            <Link
              href="/jobs/internships"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 text-emerald-200 border border-emerald-500/30 font-bold hover:bg-emerald-500/30 transition"
            >
              <GraduationCap className="w-3.5 h-3.5" /> {labels.internshipTab}
            </Link>
            <Link
              href="/jobs/remote"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/20 text-sky-200 border border-sky-500/30 font-bold hover:bg-sky-500/30 transition"
            >
              <Laptop className="w-3.5 h-3.5" /> {labels.remoteTab}
            </Link>
            {quickCities.map((c) => (
              <Link
                key={c}
                href={`/jobs/search?city=${encodeURIComponent(c)}`}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-semibold transition"
              >
                {c}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* CATEGORIES GRID */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">{labels.browseCategories}</h2>
            <Link href="/jobs/search" className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1">
              Explore all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {categories.slice(0, 15).map((cat) => (
              <Link
                key={cat._id}
                href={`/jobs/category/${cat.slug}`}
                className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-4 shadow-sm hover:shadow transition space-y-1"
              >
                <div className="text-xs font-extrabold text-slate-900 line-clamp-1">{cat.name}</div>
                <div className="text-[11px] text-slate-500">
                  {cat.activeJobCount || 0} active opening{(cat.activeJobCount || 0) === 1 ? '' : 's'}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* FEATURED JOBS */}
        {featured.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">{labels.featuredJobs}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {featured.map((job) => (
                <JobListingCard key={job._id} job={job} applyLabel={labels.applyNow} />
              ))}
            </div>
          </section>
        )}

        {/* LATEST PUBLISHED JOBS */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">{labels.latestJobs}</h2>
            <Link href="/jobs/search" className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1">
              View full directory <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : latest.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center space-y-3">
              <Briefcase className="w-8 h-8 text-indigo-600 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-900">{labels.emptyJobsTitle}</h3>
              <p className="text-xs text-slate-500 max-w-lg mx-auto">{labels.emptyJobsDesc}</p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  href="/employer/dashboard"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                >
                  {labels.postAJob}
                </Link>
                <Link
                  href="/job-seeker/dashboard"
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold"
                >
                  {labels.candidatePortal}
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {latest.map((job) => (
                <JobListingCard key={job._id} job={job} applyLabel={labels.applyNow} />
              ))}
            </div>
          )}
        </section>

        {/* TRUST & PORTALS CTA */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">For Job Seekers</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Create your profile once, upload your resume securely, apply to local and regional openings in Berhampur &amp; Odisha for free, and track interview updates in real time.
            </p>
            <Link
              href="/job-seeker/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Open Candidate Portal <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">For Local &amp; Enterprise Employers</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Get your business verified, publish moderated job vacancies, shortlist local candidates, schedule online or walk-in interviews in IST, and coordinate recruiters cleanly.
            </p>
            <Link
              href="/employer/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              Open Employer Portal <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </JobsMarketplaceShell>
  );
}
