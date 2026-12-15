'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { JobSearchConsole } from '@/components/jobs/JobSearchConsole';

function SearchPageInner() {
  const searchParams = useSearchParams();
  const city = searchParams.get('city') || '';
  const category = searchParams.get('category') || '';
  return (
    <JobSearchConsole
      pageTitle="Search Local & Regional Jobs"
      pageSubtitle="Filter vacancies across Berhampur, Ganjam, Odisha & India by salary, work mode, education, and verification."
      presetFilters={{ city, category }}
    />
  );
}

export default function JobsSearchPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading job search...</div>}>
      <SearchPageInner />
    </Suspense>
  );
}
