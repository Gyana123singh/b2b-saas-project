'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Flag,
  IndianRupee,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import { jobsApi } from '@/lib/jobs-api';
import {
  formatEmploymentType,
  formatIstDate,
  formatJobSalary,
} from '@/lib/jobs-i18n';
import { useAuthStore } from '@/store/auth-store';
import { JobsMarketplaceShell, useJobsLanguage } from '@/components/jobs/JobsMarketplaceShell';

export default function JobDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { lang, setLang } = useJobsLanguage();
  const { isAuthenticated } = useAuthStore();

  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [applyOpen, setApplyOpen] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [resumes, setResumes] = useState<any[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [applyBusy, setApplyBusy] = useState(false);
  const [applySuccess, setApplySuccess] = useState('');
  const [applyError, setApplyError] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('FAKE_JOB');
  const [reportDesc, setReportDesc] = useState('');
  const [reportMessage, setReportMessage] = useState('');

  useEffect(() => {
    if (!params?.slug) return;
    jobsApi
      .getJobBySlug(params.slug)
      .then((res) => setJob(res))
      .catch(() => setError('This job listing is unavailable or has expired.'))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  useEffect(() => {
    if (!applyOpen || !isAuthenticated) return;
    jobsApi
      .getSeekerMe()
      .then((data) => {
        setResumes(data?.resumes || []);
        const def = (data?.resumes || []).find((r: any) => r.isDefault) || data?.resumes?.[0];
        if (def) setSelectedResumeId(def._id);
      })
      .catch(() => {});
  }, [applyOpen, isAuthenticated]);

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push('/job-seeker/dashboard');
      return;
    }
    setApplyBusy(true);
    setApplyError('');
    try {
      await jobsApi.applyForJob({
        jobId: job._id,
        resumeId: selectedResumeId || undefined,
        coverNote: coverNote.trim() || undefined,
        screeningAnswers: Object.entries(answers).map(([questionId, answer]) => ({
          questionId,
          answer,
        })),
      });
      setApplySuccess('Application submitted! Track your status live in your Candidate Portal.');
      setApplyOpen(false);
    } catch (err: any) {
      setApplyError(err?.response?.data?.error?.message || 'Unable to submit application.');
    } finally {
      setApplyBusy(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push('/job-seeker/dashboard');
      return;
    }
    try {
      await jobsApi.submitReport({
        targetType: 'JOB_LISTING',
        targetId: job._id,
        reasonCode: reportReason,
        description: reportDesc,
      });
      setReportMessage('Submitted to Trust & Safety team for investigation.');
      setReportOpen(false);
      setReportDesc('');
    } catch (err: any) {
      setReportMessage(err?.response?.data?.error?.message || 'Could not submit report.');
    }
  };

  return (
    <JobsMarketplaceShell lang={lang} onLangChange={setLang}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {loading ? (
          <div className="h-64 rounded-3xl bg-white border border-slate-200 animate-pulse" />
        ) : error || !job ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3">
            <h1 className="text-lg font-extrabold text-slate-900">{error || 'Job not found'}</h1>
            <Link href="/jobs/search" className="text-xs font-bold text-indigo-600 hover:underline">
              Browse active openings →
            </Link>
          </div>
        ) : (
          <>
            {applySuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-xs font-bold flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {applySuccess}
                </span>
                <Link href="/job-seeker/applications" className="underline">
                  View My Applications →
                </Link>
              </div>
            )}

            {reportMessage && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3 text-xs font-semibold">
                {reportMessage}
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">
                      {formatEmploymentType(job.employmentType)}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                      {job.workMode?.replace('_', ' ')}
                    </span>
                    {job.isUrgent && (
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold">
                        Urgent Hiring
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{job.title}</h1>

                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                    <Link
                      href={`/jobs/companies/${job.companySlug}`}
                      className="font-bold text-indigo-700 hover:underline inline-flex items-center gap-1"
                    >
                      <Building2 className="w-4 h-4" /> {job.companyName}
                    </Link>
                    {job.employerVerified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                        <BadgeCheck className="w-3.5 h-3.5" /> Verified Employer
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAuthenticated) {
                        router.push('/job-seeker/dashboard');
                        return;
                      }
                      jobsApi.saveJob(job._id).catch(() => {});
                    }}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Bookmark className="w-4 h-4" /> Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAuthenticated) {
                        router.push('/job-seeker/dashboard');
                        return;
                      }
                      setApplyOpen(true);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                  >
                    Apply Now
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-100 text-xs">
                <div>
                  <span className="text-slate-400 block font-semibold">Compensation</span>
                  <strong className="text-slate-900 inline-flex items-center gap-1 mt-0.5">
                    <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                    {formatJobSalary(job)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Location</span>
                  <strong className="text-slate-900 inline-flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                    {job.location?.city}, {job.location?.district}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Experience</span>
                  <strong className="text-slate-900 inline-flex items-center gap-1 mt-0.5">
                    <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                    {job.experienceMinYears}–{job.experienceMaxYears} years
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Vacancies &amp; Posted</span>
                  <strong className="text-slate-900 inline-flex items-center gap-1 mt-0.5">
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    {job.vacanciesCount} • {formatIstDate(job.publishedAt)}
                  </strong>
                </div>
              </div>

              <div className="space-y-4 text-sm text-slate-700">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 mb-1.5">Job Description</h2>
                  <p className="whitespace-pre-line leading-relaxed">{job.description}</p>
                </div>

                {job.responsibilities?.length > 0 && (
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 mb-1.5">Responsibilities</h2>
                    <ul className="list-disc pl-5 space-y-1">
                      {job.responsibilities.map((r: string, i: number) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {job.requiredSkills?.length > 0 && (
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 mb-2">Required Skills</h2>
                    <div className="flex flex-wrap gap-2">
                      {job.requiredSkills.map((s: string) => (
                        <span key={s} className="px-3 py-1 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-1">
                  <div><strong>Job Address:</strong> {job.location?.address}, {job.location?.city}, {job.location?.district}, {job.location?.state} {job.location?.pincode || ''}</div>
                  <div><strong>Minimum Education:</strong> {job.minimumEducation}</div>
                  {job.walkInDetails && <div><strong>Walk-In Details:</strong> {job.walkInDetails}</div>}
                  {job.applicationDeadline && (
                    <div className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                      <Clock className="w-3.5 h-3.5" /> Apply Before: {formatIstDate(job.applicationDeadline)} (IST)
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  Barina Jobs never permits advance fees for job offers. Report suspicious listings immediately.
                </span>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="text-rose-600 hover:underline font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Flag className="w-3.5 h-3.5" /> Report Job
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* APPLY MODAL */}
      {applyOpen && job && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleApplySubmit}
            className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Apply for {job.title}</h3>
              <button type="button" onClick={() => setApplyOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {applyError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                {applyError}
              </div>
            )}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Resume</label>
                {resumes.length === 0 ? (
                  <p className="text-slate-500">
                    No resume uploaded yet. You can apply with your profile or{' '}
                    <Link href="/job-seeker/resume" className="text-indigo-600 font-bold underline">
                      upload a PDF/DOCX resume
                    </Link>
                    .
                  </p>
                ) : (
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    {resumes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.label} ({r.originalFileName})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {job.screeningQuestions?.map((q: any) => (
                <div key={q.id}>
                  <label className="block font-bold text-slate-700 mb-1">
                    {q.question} {q.required && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    required={q.required}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              ))}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Cover Note (Optional)</label>
                <textarea
                  rows={3}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Briefly describe your availability and relevant experience..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={applyBusy}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-60"
            >
              {applyBusy ? 'Submitting Application...' : 'Submit Application'}
            </button>
          </form>
        </div>
      )}

      {/* REPORT JOB MODAL */}
      {reportOpen && job && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleReportSubmit} className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Report Suspicious Listing</h3>
              <button type="button" onClick={() => setReportOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              <option value="ADVANCE_FEE_SCAM">Asking for registration / advance money</option>
              <option value="FAKE_JOB">Fake job advertisement</option>
              <option value="MISLEADING_SALARY">Misleading salary or details</option>
              <option value="INAPPROPRIATE_CONTENT">Inappropriate or discriminatory content</option>
              <option value="DUPLICATE_LISTING">Duplicate spam listing</option>
            </select>
            <textarea
              required
              minLength={10}
              rows={3}
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
              placeholder="Describe the issue (minimum 10 characters)..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold">
              Submit Report
            </button>
          </form>
        </div>
      )}
    </JobsMarketplaceShell>
  );
}
