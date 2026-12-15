'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { JobSearchConsole } from '@/components/jobs/JobSearchConsole';

export default function JobsByCategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const prettyName = slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <JobSearchConsole
      pageTitle={`${prettyName} Jobs`}
      pageSubtitle={`Browse published openings in ${prettyName} across Berhampur, Ganjam & Odisha.`}
      presetFilters={{ category: slug }}
    />
  );
}
