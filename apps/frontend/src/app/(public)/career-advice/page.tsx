'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, ShieldAlert } from 'lucide-react';
import { JobsMarketplaceShell, useJobsLanguage } from '@/components/jobs/JobsMarketplaceShell';

export default function CareerAdvicePage() {
  const { lang, setLang } = useJobsLanguage();

  const guides = [
    {
      title: 'How to Prepare a Crisp 1-Page Resume for Local & Technical Roles',
      points: [
        'Lead with clear contact details, city/locality (e.g. Berhampur, Ganjam), and languages known (Odia, English, Hindi).',
        'Highlight practical tools and certifications (Tally Prime, MS Excel, Electrician Trade, React, Nursing registration).',
        'Keep work history chronological and mention verifiable employer names.',
      ],
    },
    {
      title: 'Walk-In Interview Readiness Checklist',
      points: [
        'Carry 2 printed copies of your updated resume and valid government ID.',
        'Verify the employer profile and Verified badge on Barina Jobs before attending.',
        'Reach the venue 15 minutes ahead of IST schedule and confirm the contact person name.',
      ],
    },
  ];

  return (
    <JobsMarketplaceShell lang={lang} onLangChange={setLang}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="bg-slate-900 text-white rounded-3xl p-8 space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-300 uppercase">
            <BookOpen className="w-4 h-4" /> Career &amp; Hiring Guidance
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Career Advice &amp; Safe Hiring Guidelines</h1>
          <p className="text-sm text-slate-300">
            Practical preparation tips for freshers, skilled technicians, graduates, and experienced professionals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {guides.map((g) => (
            <div key={g.title} className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">{g.title}</h2>
              <ul className="space-y-2 text-xs text-slate-700">
                {g.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0" />
            <div className="text-xs text-amber-950 space-y-1">
              <div className="font-extrabold text-sm">Zero-Fee Candidate Protection Policy</div>
              <p>
                Genuine employers on Barina Jobs never ask candidates for security deposits or job registration fees. Always report suspicious listings using the Report Job button.
              </p>
            </div>
          </div>
          <Link href="/jobs/search" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold whitespace-nowrap">
            Browse Jobs →
          </Link>
        </div>
      </div>
    </JobsMarketplaceShell>
  );
}
