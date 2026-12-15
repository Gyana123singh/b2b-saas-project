'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Flag,
  FolderTree,
  MapPin,
  Settings,
  ShieldAlert,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { EmployerVerificationStatus, JobReportStatus } from '@businessos/shared';
import { jobsApi } from '@/lib/jobs-api';
import { formatIstDate, formatJobSalary, statusBadgeClass } from '@/lib/jobs-i18n';

export type AdminJobsSection =
  | 'overview'
  | 'approvals'
  | 'employers'
  | 'job-seekers'
  | 'recruiters'
  | 'categories'
  | 'locations'
  | 'reports'
  | 'featured'
  | 'analytics'
  | 'audit-logs'
  | 'settings';

export function SuperAdminJobsView({ section }: { section: AdminJobsSection }) {
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [analytics, setAnalytics] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [employersData, setEmployersData] = useState<any>({ employers: [], verifications: [] });
  const [seekers, setSeekers] = useState<any[]>([]);
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [locForm, setLocForm] = useState({ state: 'Odisha', district: 'Ganjam', city: '', locality: '', pincode: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const [statsRes, jobsRes, empRes, catsRes, locsRes, repsRes, setRes] = await Promise.all([
        jobsApi.adminGetMarketplaceAnalytics().catch(() => null),
        jobsApi.adminGetJobs().catch(() => []),
        jobsApi.adminGetEmployers().catch(() => ({ employers: [], verifications: [] })),
        jobsApi.adminGetCategories().catch(() => []),
        jobsApi.adminGetLocations().catch(() => []),
        jobsApi.adminGetReports().catch(() => []),
        jobsApi.adminGetSettings().catch(() => null),
      ]);

      setAnalytics(statsRes);
      setJobs(jobsRes || []);
      setEmployersData(empRes || { employers: [], verifications: [] });
      setCategories(catsRes || []);
      setLocations(locsRes || []);
      setReports(repsRes || []);
      setSettings(setRes);

      if (section === 'job-seekers') {
        setSeekers((await jobsApi.adminGetJobSeekers().catch(() => [])) || []);
      }
      if (section === 'recruiters') {
        setRecruiters((await jobsApi.adminGetRecruiters().catch(() => [])) || []);
      }
      if (section === 'audit-logs') {
        setAuditLogs((await jobsApi.adminGetAuditLogs().catch(() => [])) || []);
      }
    } catch (e: any) {
      setErr(e?.response?.data?.error?.message || 'Unable to load marketplace admin data.');
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const adminNav = [
    { label: 'Overview', href: '/super-admin/jobs', key: 'overview', icon: BarChart3 },
    { label: 'Approvals', href: '/super-admin/jobs/approvals', key: 'approvals', icon: CheckCircle2 },
    { label: 'Employers', href: '/super-admin/jobs/employers', key: 'employers', icon: Building2 },
    { label: 'Categories', href: '/super-admin/jobs/categories', key: 'categories', icon: FolderTree },
    { label: 'Locations', href: '/super-admin/jobs/locations', key: 'locations', icon: MapPin },
    { label: 'Job Seekers', href: '/super-admin/jobs/job-seekers', key: 'job-seekers', icon: Users },
    { label: 'Reports', href: '/super-admin/jobs/reports', key: 'reports', icon: Flag },
    { label: 'Featured', href: '/super-admin/jobs/featured', key: 'featured', icon: Sparkles },
    { label: 'Settings', href: '/super-admin/jobs/marketplace-settings', key: 'settings', icon: Settings },
  ];

  const kpis = analytics?.kpis || {};
  const visibleJobs =
    section === 'approvals'
      ? jobs.filter((j) => j.status === 'PENDING_APPROVAL')
      : section === 'featured'
      ? jobs.filter((j) => j.status === 'PUBLISHED')
      : jobs;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
            Barina Jobs Marketplace Governance
          </div>
          <h1 className="text-2xl font-extrabold mt-0.5">Super Admin Jobs Control Plane</h1>
          <p className="text-xs text-slate-300 mt-1">
            Moderation queues, employer verification, Odisha/India taxonomy, trust reports, and live revenue analytics.
          </p>
        </div>
        <Link href="/jobs" target="_blank" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold whitespace-nowrap">
          Open Public Marketplace →
        </Link>
      </div>

      {/* SUBNAV */}
      <div className="flex flex-wrap gap-1.5 bg-surface-card border border-line rounded-2xl p-2">
        {adminNav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              section === n.key ? 'bg-indigo-600 text-white' : 'text-ink-secondary hover:bg-surface-subtle'
            }`}
          >
            <n.icon className="w-3.5 h-3.5" />
            <span>{n.label}</span>
          </Link>
        ))}
      </div>

      {msg && <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">{msg}</div>}
      {err && <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">{err}</div>}

      {(section === 'overview' || section === 'analytics') && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Published Jobs', value: kpis.publishedJobs ?? 0 },
              { label: 'Pending Job Approvals', value: kpis.pendingApprovals ?? 0 },
              { label: 'Verified / Total Employers', value: `${kpis.verifiedEmployers ?? 0} / ${kpis.totalEmployers ?? 0}` },
              { label: 'Registered Candidates', value: kpis.totalCandidates ?? 0 },
              { label: 'Total Applications', value: kpis.totalApplications ?? 0 },
              { label: 'Interviews Scheduled', value: kpis.interviewsScheduled ?? 0 },
              { label: 'Reported Hires', value: kpis.successfulHires ?? 0 },
              { label: 'Revenue (Plans + Boosts)', value: `₹${((kpis.subscriptionRevenueInr || 0) + (kpis.featuredRevenueInr || 0)).toLocaleString('en-IN')}` },
            ].map((k) => (
              <div key={k.label} className="bg-surface-card border border-line rounded-2xl p-4 shadow-card">
                <div className="text-[11px] font-semibold text-ink-muted">{k.label}</div>
                <div className="text-2xl font-extrabold text-ink-primary mt-1">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-3">
            <h2 className="text-base font-extrabold text-ink-primary">Applications by City</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {(analytics?.appsByCity || []).map((c: any) => (
                <div key={c._id || 'unknown'} className="p-3 rounded-2xl bg-surface-subtle border border-line">
                  <div className="font-bold text-ink-primary">{c._id || 'Unspecified'}</div>
                  <div className="text-ink-muted">{c.jobs} jobs • {c.applications} applications</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {(section === 'overview' || section === 'approvals' || section === 'featured') && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink-primary">
            {section === 'approvals'
              ? `Pending Job Moderation Queue (${visibleJobs.length})`
              : section === 'featured'
              ? `Featured Job Controls (${visibleJobs.length})`
              : `Marketplace Job Listings (${visibleJobs.length})`}
          </h2>
          {loading ? (
            <div className="h-32 bg-surface-subtle rounded-2xl animate-pulse" />
          ) : visibleJobs.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-line text-center text-xs text-ink-muted">
              No job listings in this queue.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {visibleJobs.map((j) => (
                <div key={j._id} className="p-4 rounded-2xl bg-surface-subtle border border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-ink-primary">{j.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(j.status)}`}>{j.status}</span>
                      {j.isFeatured && <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">Featured</span>}
                    </div>
                    <div className="text-ink-muted">
                      {j.companyName} • {j.location?.city}, {j.location?.district} • {formatJobSalary(j)}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {j.status !== 'PUBLISHED' && (
                      <button type="button" onClick={() => jobsApi.adminApproveJob(j._id).then(() => { setMsg('Job approved.'); loadAll(); })} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Publish
                      </button>
                    )}
                    {j.status === 'PENDING_APPROVAL' && (
                      <button type="button" onClick={() => jobsApi.adminRejectJob(j._id, 'Incomplete or invalid listing details').then(() => { setMsg('Job rejected.'); loadAll(); })} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    )}
                    {j.status === 'PUBLISHED' && (
                      <>
                        <button type="button" onClick={() => jobsApi.adminFeatureJob(j._id, !j.isFeatured).then(loadAll)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold">
                          {j.isFeatured ? 'Unfeature' : 'Make Featured'}
                        </button>
                        <button type="button" onClick={() => jobsApi.adminSuspendJob(j._id, 'Suspended by moderator').then(loadAll)} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 font-bold">
                          Suspend
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'employers' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink-primary">
            Employers &amp; Verification Queue ({employersData.employers?.length || 0})
          </h2>
          <div className="space-y-3 text-xs">
            {(employersData.employers || []).map((e: any) => (
              <div key={e._id} className="p-4 rounded-2xl bg-surface-subtle border border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-ink-primary">{e.companyName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(e.verificationStatus)}`}>{e.verificationStatus}</span>
                    {e.isSuspended && <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">SUSPENDED</span>}
                  </div>
                  <div className="text-ink-muted">
                    {e.businessEmail} • {e.businessPhone} • {e.city}, {e.district} • Plan: {e.subscriptionTier}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {e.verificationStatus !== 'VERIFIED' && (
                    <button type="button" onClick={() => jobsApi.adminVerifyEmployer(e._id, EmployerVerificationStatus.VERIFIED, 'Verified by Admin').then(loadAll)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1">
                      <BadgeCheck className="w-3.5 h-3.5" /> Verify Employer
                    </button>
                  )}
                  <button type="button" onClick={() => jobsApi.adminSuspendEmployer(e._id, !e.isSuspended, 'Policy enforcement').then(loadAll)} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 font-bold">
                    {e.isSuspended ? 'Reactivate' : 'Suspend'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'categories' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink-primary">Dynamic Job Categories ({categories.length})</h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <input value={catForm.name} onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))} placeholder="New Category Name *" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={catForm.description} onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))} placeholder="Description" className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button
              type="button"
              onClick={async () => {
                if (!catForm.name.trim()) return;
                await jobsApi.adminCreateCategory(catForm);
                setCatForm({ name: '', description: '' });
                setMsg('Category added.');
                loadAll();
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold"
            >
              + Add Category
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
            {categories.map((c) => (
              <div key={c._id} className="p-3 rounded-2xl bg-surface-subtle border border-line flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-primary">{c.name}</div>
                  <div className="text-[11px] text-ink-muted">/{c.slug}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                  {c.isActive ? 'ACTIVE' : 'OFF'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'locations' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink-primary">Districts, Cities &amp; Localities ({locations.length})</h2>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-xs">
            <input value={locForm.state} onChange={(e) => setLocForm((f) => ({ ...f, state: e.target.value }))} placeholder="State" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={locForm.district} onChange={(e) => setLocForm((f) => ({ ...f, district: e.target.value }))} placeholder="District" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={locForm.city} onChange={(e) => setLocForm((f) => ({ ...f, city: e.target.value }))} placeholder="City *" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={locForm.locality} onChange={(e) => setLocForm((f) => ({ ...f, locality: e.target.value }))} placeholder="Locality" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={locForm.pincode} onChange={(e) => setLocForm((f) => ({ ...f, pincode: e.target.value }))} placeholder="Pincode" className="px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button
              type="button"
              onClick={async () => {
                if (!locForm.city.trim()) return;
                await jobsApi.adminCreateLocation({ country: 'India', ...locForm });
                setLocForm({ state: 'Odisha', district: 'Ganjam', city: '', locality: '', pincode: '' });
                setMsg('Location added.');
                loadAll();
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold"
            >
              Add Location
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            {locations.map((l) => (
              <div key={l._id} className="p-3 rounded-2xl bg-surface-subtle border border-line">
                <div className="font-bold text-ink-primary">{l.city} {l.locality ? `• ${l.locality}` : ''}</div>
                <div className="text-ink-muted">{l.district}, {l.state} {l.pincode ? `(${l.pincode})` : ''}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'reports' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink-primary flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" /> Trust, Fraud &amp; Abuse Reports ({reports.length})
          </h2>
          {reports.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-line text-center text-xs text-ink-muted">No open reports.</div>
          ) : (
            <div className="space-y-3 text-xs">
              {reports.map((r) => (
                <div key={r._id} className="p-4 rounded-2xl bg-surface-subtle border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-ink-primary">{r.targetType} • {r.reasonCode} ({r.status})</div>
                    <div className="text-ink-secondary">{r.description}</div>
                    <div className="text-[11px] text-ink-muted">Reported by {r.reporterId?.email} on {formatIstDate(r.createdAt)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => jobsApi.adminResolveReport(r._id, JobReportStatus.ACTION_TAKEN, 'Listing/account actioned').then(loadAll)} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold">
                      Take Action
                    </button>
                    <button type="button" onClick={() => jobsApi.adminResolveReport(r._id, JobReportStatus.DISMISSED, 'Reviewed — no violation').then(loadAll)} className="px-3 py-1.5 rounded-lg border border-line font-bold">
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'job-seekers' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-3 text-xs">
          <h2 className="text-base font-extrabold text-ink-primary">Registered Job Seekers ({seekers.length})</h2>
          {seekers.map((s) => (
            <div key={s._id} className="p-3 rounded-2xl bg-surface-subtle border border-line flex justify-between">
              <div>
                <div className="font-bold text-ink-primary">{s.userId?.firstName} {s.userId?.lastName} ({s.userId?.email})</div>
                <div className="text-ink-muted">{s.headline || 'Candidate'} • {s.currentLocation?.city} • Skills: {(s.skills || []).join(', ') || 'None yet'}</div>
              </div>
              <span className="font-bold text-indigo-600">{s.profileCompletionPct}% complete</span>
            </div>
          ))}
        </div>
      )}

      {section === 'recruiters' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-3 text-xs">
          <h2 className="text-base font-extrabold text-ink-primary">Authorized Recruiters ({recruiters.length})</h2>
          {recruiters.map((r) => (
            <div key={r._id} className="p-3 rounded-2xl bg-surface-subtle border border-line flex justify-between">
              <div>
                <div className="font-bold text-ink-primary">{r.userId?.firstName} {r.userId?.lastName} ({r.userId?.email})</div>
                <div className="text-ink-muted">Assigned to: {r.employerId?.companyName}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'audit-logs' && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-3 text-xs">
          <h2 className="text-base font-extrabold text-ink-primary">Marketplace Audit Trail ({auditLogs.length})</h2>
          {auditLogs.map((l) => (
            <div key={l._id} className="p-3 rounded-xl bg-surface-subtle border border-line flex justify-between">
              <span><strong>{l.action}</strong> • {l.userEmail || 'System'}</span>
              <span className="text-ink-muted">{formatIstDate(l.createdAt)}</span>
            </div>
          ))}
        </div>
      )}

      {section === 'settings' && settings && (
        <div className="bg-surface-card border border-line rounded-3xl p-6 space-y-4 text-xs">
          <h2 className="text-base font-extrabold text-ink-primary">Marketplace Moderation &amp; Policy Settings</h2>
          <div className="space-y-2.5">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={Boolean(settings.requireJobApprovalBeforePublish)}
                onChange={(e) => setSettings((s: any) => ({ ...s, requireJobApprovalBeforePublish: e.target.checked }))}
              />
              <span>Require Super Admin / Moderator Approval Before Publishing Jobs</span>
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={Boolean(settings.requireEmployerVerificationForPosting)}
                onChange={(e) => setSettings((s: any) => ({ ...s, requireEmployerVerificationForPosting: e.target.checked }))}
              />
              <span>Require Verified Employer Badge Before Posting Vacancies</span>
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={Boolean(settings.allowReapplyAfterWithdrawOrReject)}
                onChange={(e) => setSettings((s: any) => ({ ...s, allowReapplyAfterWithdrawOrReject: e.target.checked }))}
              />
              <span>Allow Candidate Re-Application After Withdraw or Rejection</span>
            </label>
          </div>
          <button
            type="button"
            onClick={async () => {
              await jobsApi.adminUpdateSettings({
                requireJobApprovalBeforePublish: settings.requireJobApprovalBeforePublish,
                requireEmployerVerificationForPosting: settings.requireEmployerVerificationForPosting,
                allowReapplyAfterWithdrawOrReject: settings.allowReapplyAfterWithdrawOrReject,
              });
              setMsg('Marketplace policy updated.');
            }}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold"
          >
            Save Marketplace Settings
          </button>
        </div>
      )}
    </div>
  );
}
