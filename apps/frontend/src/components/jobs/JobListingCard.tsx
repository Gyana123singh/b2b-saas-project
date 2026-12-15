'use client';

import React from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Clock,
  Flame,
  IndianRupee,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  formatEmploymentType,
  formatIstDate,
  formatJobSalary,
} from '@/lib/jobs-i18n';

export interface PublicJobCardData {
  _id: string;
  title: string;
  slug: string;
  companyName: string;
  companySlug: string;
  employerVerified?: boolean;
  employmentType: string;
  workMode?: string;
  experienceMinYears?: number;
  experienceMaxYears?: number;
  minimumEducation?: string;
  vacanciesCount?: number;
  salaryMin?: number;
  salaryMax?: number;
  salaryType?: string;
  salaryVisibility?: string;
  salaryNegotiable?: boolean;
  requiredSkills?: string[];
  location?: {
    city?: string;
    district?: string;
    state?: string;
    locality?: string;
  };
  isFeatured?: boolean;
  isUrgent?: boolean;
  publishedAt?: string;
  categoryId?: { name?: string; slug?: string } | null;
}

export function JobListingCard({
  job,
  isSaved = false,
  onToggleSave,
  applyLabel = 'View & Apply',
}: {
  job: PublicJobCardData;
  isSaved?: boolean;
  onToggleSave?: (jobId: string) => void;
  applyLabel?: string;
}) {
  return (
    <div
      className={`bg-white rounded-2xl border p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4 ${
        job.isFeatured ? 'border-indigo-300 ring-1 ring-indigo-100' : 'border-slate-200'
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {job.isFeatured && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold border border-indigo-200">
                  <Sparkles className="w-3 h-3" /> Featured
                </span>
              )}
              {job.isUrgent && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200">
                  <Flame className="w-3 h-3" /> Urgent
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                {formatEmploymentType(job.employmentType)}
              </span>
              {job.workMode && (
                <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] font-semibold">
                  {job.workMode.replace('_', ' ')}
                </span>
              )}
            </div>

            <Link
              href={`/jobs/${job.slug}`}
              className="block text-base sm:text-lg font-extrabold text-slate-900 hover:text-indigo-700 transition leading-snug"
            >
              {job.title}
            </Link>

            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
              <Link
                href={`/jobs/companies/${job.companySlug}`}
                className="font-semibold text-slate-800 hover:text-indigo-700"
              >
                {job.companyName}
              </Link>
              {job.employerVerified && (
                <span
                  title="Verified Employer"
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold"
                >
                  <BadgeCheck className="w-3 h-3" /> Verified
                </span>
              )}
              {job.categoryId?.name && (
                <span className="text-slate-400">• {job.categoryId.name}</span>
              )}
            </div>
          </div>

          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(job._id)}
              aria-label={isSaved ? 'Remove saved job' : 'Save job'}
              className={`p-2 rounded-xl border transition shrink-0 ${
                isSaved
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-indigo-600' : ''}`} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
            <IndianRupee className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">{formatJobSalary(job)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="truncate">
              {job.location?.locality ? `${job.location.locality}, ` : ''}
              {job.location?.city || 'Berhampur'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>
              {job.experienceMinYears ?? 0}–{job.experienceMaxYears ?? 5} yrs
            </span>
          </div>
        </div>

        {job.requiredSkills && job.requiredSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {job.requiredSkills.slice(0, 5).map((skill) => (
              <span
                key={skill}
                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {formatIstDate(job.publishedAt)}
          </span>
          {job.vacanciesCount && (
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {job.vacanciesCount} opening{job.vacanciesCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <Link
          href={`/jobs/${job.slug}`}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white font-bold transition whitespace-nowrap"
        >
          {applyLabel}
        </Link>
      </div>
    </div>
  );
}
