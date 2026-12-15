'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileCheck2,
  Flame,
  LayoutDashboard,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  ApplicationStatus,
  InterviewType,
  JobEmploymentType,
  SalaryType,
  SalaryVisibility,
  WorkMode,
} from '@businessos/shared';
import { apiClient } from '@/lib/api-client';
import { jobsApi } from '@/lib/jobs-api';
import {
  formatEmploymentType,
  formatIstDate,
  formatJobSalary,
  statusBadgeClass,
} from '@/lib/jobs-i18n';
import { useAuthStore } from '@/store/auth-store';
import { PortalNavItem, PortalShell } from './PortalShell';

export type EmployerSection =
  | 'dashboard'
  | 'company-profile'
  | 'verification'
  | 'jobs'
  | 'jobs-create'
  | 'jobs-edit'
  | 'applications'
  | 'candidates'
  | 'shortlisted'
  | 'interviews'
  | 'recruitment'
  | 'team'
  | 'subscriptions'
  | 'billing'
  | 'analytics'
  | 'settings';

const EMPLOYER_NAV: PortalNavItem[] = [
  { label: 'Dashboard', href: '/employer/dashboard', icon: LayoutDashboard },
  { label: 'Company Profile', href: '/employer/company-profile', icon: Building2 },
  { label: 'Verification', href: '/employer/verification', icon: ShieldCheck },
  { label: 'Job Vacancies', href: '/employer/jobs', icon: Briefcase },
  { label: 'Post New Job', href: '/employer/jobs/create', icon: PlusCircle },
  { label: 'Applications', href: '/employer/applications', icon: FileCheck2 },
  { label: 'Shortlisted', href: '/employer/shortlisted', icon: CheckCircle2 },
  { label: 'Interviews (IST)', href: '/employer/interviews', icon: Calendar },
  { label: 'ATS Pipeline', href: '/employer/recruitment', icon: Users },
  { label: 'Recruiters & Team', href: '/employer/team', icon: Users },
  { label: 'Plans & Billing', href: '/employer/subscriptions', icon: CreditCard },
  { label: 'Analytics', href: '/employer/analytics', icon: BarChart3 },
  { label: 'Settings', href: '/employer/settings', icon: Settings },
];

export function EmployerView({
  section,
  editJobId,
}: {
  section: EmployerSection;
  editJobId?: string;
}) {
  const router = useRouter();
  const { isAuthenticated, tokens, setSession } = useAuthStore();
  const hasRealJwt = Boolean(tokens?.accessToken && tokens.accessToken.split('.').length === 3);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [employerData, setEmployerData] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [team, setTeam] = useState<any[]>([]);
  const [plansData, setPlansData] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);

  // Onboarding / Company profile form
  const [companyForm, setCompanyForm] = useState({
    companyName: '',
    tradeName: '',
    organizationType: 'Private Business',
    industrySector: '',
    tagline: '',
    about: '',
    contactPerson: '',
    businessEmail: '',
    businessPhone: '',
    website: '',
    address: '',
    state: 'Odisha',
    district: 'Ganjam',
    city: 'Berhampur',
    locality: '',
    pincode: '',
    employeeCountRange: '1-10',
  });

  // Verification form
  const [verifForm, setVerifForm] = useState({
    legalName: '',
    registrationNumber: '',
    gstOrPanNumber: '',
    docLabel: 'Shop & Establishment / GST Certificate',
    docFileName: '',
    notes: '',
  });

  // Job composer form
  const [jobForm, setJobForm] = useState({
    title: '',
    categoryId: '',
    description: '',
    responsibilitiesText: '',
    skillsText: '',
    benefitsText: '',
    employmentType: JobEmploymentType.FULL_TIME,
    workMode: WorkMode.ON_SITE,
    experienceMinYears: 0,
    experienceMaxYears: 3,
    minimumEducation: 'Any / 10th+',
    vacanciesCount: 1,
    salaryType: SalaryType.MONTHLY,
    salaryMin: '',
    salaryMax: '',
    salaryNegotiable: true,
    salaryVisibility: SalaryVisibility.EXACT_RANGE,
    state: 'Odisha',
    district: 'Ganjam',
    city: 'Berhampur',
    locality: '',
    address: '',
    pincode: '',
    interviewType: InterviewType.IN_PERSON,
    walkInDetails: '',
    contactPerson: '',
    contactPhone: '',
    isUrgent: false,
    screeningQuestion: '',
  });

  // Candidate review / ATS state
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [privateNote, setPrivateNote] = useState('');
  const [visibleNote, setVisibleNote] = useState('');
  const [interviewForm, setInterviewForm] = useState({
    applicationId: '',
    interviewType: InterviewType.IN_PERSON,
    interviewDate: '',
    startTime: '11:00',
    endTime: '11:30',
    meetingUrl: '',
    interviewLocation: '',
    instructions: '',
    interviewerName: '',
  });

  const [recruiterEmail, setRecruiterEmail] = useState('');

  const loadEmployerState = useCallback(async () => {
    if (!hasRealJwt) return;
    setLoading(true);
    setErr('');
    try {
      const [meRes, cats] = await Promise.all([
        jobsApi.getEmployerMe(),
        jobsApi.getCategories().catch(() => []),
      ]);
      setNeedsOnboarding(false);
      setEmployerData(meRes);
      setCategories(cats || []);
      if (cats?.length && !jobForm.categoryId) {
        setJobForm((f) => ({ ...f, categoryId: cats[0]._id }));
      }

      const emp = meRes?.employer;
      if (emp) {
        setCompanyForm({
          companyName: emp.companyName || '',
          tradeName: emp.tradeName || '',
          organizationType: emp.organizationType || 'Private Business',
          industrySector: emp.industrySector || '',
          tagline: emp.tagline || '',
          about: emp.about || '',
          contactPerson: emp.contactPerson || '',
          businessEmail: emp.businessEmail || '',
          businessPhone: emp.businessPhone || '',
          website: emp.website || '',
          address: emp.address || '',
          state: emp.state || 'Odisha',
          district: emp.district || 'Ganjam',
          city: emp.city || 'Berhampur',
          locality: emp.locality || '',
          pincode: emp.pincode || '',
          employeeCountRange: emp.employeeCountRange || '1-10',
        });
      }

      const [jobsList, appsList, ivList, teamList, plans, ordList, statsData] = await Promise.all([
        jobsApi.getEmployerJobs().catch(() => []),
        jobsApi.getEmployerApplications().catch(() => []),
        jobsApi.getInterviews().catch(() => []),
        jobsApi.getEmployerTeam().catch(() => []),
        jobsApi.getEmployerPlans().catch(() => null),
        jobsApi.getEmployerOrders().catch(() => []),
        jobsApi.getEmployerAnalytics().catch(() => null),
      ]);

      setJobs(jobsList || []);
      setApplications(appsList || []);
      setInterviews(ivList || []);
      setTeam(teamList || []);
      setPlansData(plans);
      setOrders(ordList || []);
      setAnalytics(statsData);

      if (section === 'jobs-edit' && editJobId) {
        const target = (jobsList || []).find((j: any) => j._id === editJobId);
        if (target) {
          setJobForm({
            title: target.title || '',
            categoryId: target.categoryId?._id || target.categoryId || '',
            description: target.description || '',
            responsibilitiesText: (target.responsibilities || []).join('\n'),
            skillsText: (target.requiredSkills || []).join(', '),
            benefitsText: (target.benefits || []).join(', '),
            employmentType: target.employmentType || JobEmploymentType.FULL_TIME,
            workMode: target.workMode || WorkMode.ON_SITE,
            experienceMinYears: target.experienceMinYears ?? 0,
            experienceMaxYears: target.experienceMaxYears ?? 3,
            minimumEducation: target.minimumEducation || 'Any / 10th+',
            vacanciesCount: target.vacanciesCount ?? 1,
            salaryType: target.salaryType || SalaryType.MONTHLY,
            salaryMin: target.salaryMin ? String(target.salaryMin) : '',
            salaryMax: target.salaryMax ? String(target.salaryMax) : '',
            salaryNegotiable: Boolean(target.salaryNegotiable),
            salaryVisibility: target.salaryVisibility || SalaryVisibility.EXACT_RANGE,
            state: target.location?.state || 'Odisha',
            district: target.location?.district || 'Ganjam',
            city: target.location?.city || 'Berhampur',
            locality: target.location?.locality || '',
            address: target.location?.address || '',
            pincode: target.location?.pincode || '',
            interviewType: target.interviewType || InterviewType.IN_PERSON,
            walkInDetails: target.walkInDetails || '',
            contactPerson: target.contactPerson || '',
            contactPhone: target.contactPhone || '',
            isUrgent: Boolean(target.isUrgent),
            screeningQuestion: target.screeningQuestions?.[0]?.question || '',
          });
        }
      }
    } catch (error: any) {
      if (error?.response?.status === 404 || error?.response?.status === 403) {
        setNeedsOnboarding(true);
      } else {
        setErr(error?.response?.data?.error?.message || 'Unable to load employer workspace.');
      }
    } finally {
      setLoading(false);
    }
  }, [hasRealJwt, section, editJobId]);

  useEffect(() => {
    loadEmployerState();
  }, [loadEmployerState]);

  const handleEmployerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const res = await apiClient.post('/auth/login', {
        email: loginEmail,
        password: loginPassword,
      });
      const data = res.data.data;
      setSession({
        user: data.user,
        tokens: data.tokens,
        availableTenants: data.availableTenants,
        activeTenant: data.activeTenant,
        activeMembership: data.activeMembership,
      });
    } catch (e: any) {
      setAuthError(e?.response?.data?.error?.message || 'Invalid credentials');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      if (needsOnboarding) {
        await jobsApi.onboardEmployer(companyForm);
        setMsg('Employer organization created cleanly!');
        setNeedsOnboarding(false);
      } else {
        await jobsApi.updateEmployerProfile(companyForm);
        setMsg('Company profile updated.');
      }
      loadEmployerState();
    } catch (e: any) {
      setErr(e?.response?.data?.error?.message || 'Failed to save company profile.');
    }
  };

  const handleSaveJob = async (submitForApproval: boolean) => {
    setMsg('');
    setErr('');
    try {
      const payload = {
        title: jobForm.title,
        categoryId: jobForm.categoryId,
        description: jobForm.description,
        responsibilities: jobForm.responsibilitiesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        requiredSkills: jobForm.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        benefits: jobForm.benefitsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        employmentType: jobForm.employmentType,
        workMode: jobForm.workMode,
        experienceMinYears: Number(jobForm.experienceMinYears) || 0,
        experienceMaxYears: Number(jobForm.experienceMaxYears) || 0,
        minimumEducation: jobForm.minimumEducation,
        vacanciesCount: Number(jobForm.vacanciesCount) || 1,
        salaryType: jobForm.salaryType,
        salaryMin: jobForm.salaryMin ? Number(jobForm.salaryMin) : undefined,
        salaryMax: jobForm.salaryMax ? Number(jobForm.salaryMax) : undefined,
        salaryNegotiable: jobForm.salaryNegotiable,
        salaryVisibility: jobForm.salaryVisibility,
        location: {
          country: 'India',
          state: jobForm.state,
          district: jobForm.district,
          city: jobForm.city,
          locality: jobForm.locality || undefined,
          address: jobForm.address,
          pincode: jobForm.pincode || undefined,
          remoteEligible: jobForm.workMode === WorkMode.REMOTE,
        },
        interviewType: jobForm.interviewType,
        walkInDetails: jobForm.walkInDetails || undefined,
        contactPerson: jobForm.contactPerson || undefined,
        contactPhone: jobForm.contactPhone || undefined,
        isUrgent: jobForm.isUrgent,
        screeningQuestions: jobForm.screeningQuestion.trim()
          ? [{ id: 'sq-1', question: jobForm.screeningQuestion.trim(), required: false, type: 'TEXT' }]
          : [],
        submitForApproval,
      };

      if (section === 'jobs-edit' && editJobId) {
        await jobsApi.updateEmployerJob(editJobId, payload);
        setMsg('Job vacancy updated.');
      } else {
        await jobsApi.createEmployerJob(payload);
        setMsg(
          submitForApproval
            ? 'Job submitted for moderation approval!'
            : 'Job saved as draft.'
        );
      }
      router.push('/employer/jobs');
    } catch (e: any) {
      setErr(e?.response?.data?.error?.message || 'Failed to save job listing.');
    }
  };

  if (!isAuthenticated || !hasRealJwt) {
    return (
      <PortalShell title="Employer Portal" subtitle="Barina Jobs Hiring" navItems={EMPLOYER_NAV}>
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-sm">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Employer &amp; Recruiter Sign In</h1>
            <p className="text-xs text-slate-500 mt-1">
              Sign in with your BusinessOS account to onboard your company and post vacancies, or register a new organization.
            </p>
          </div>
          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
              {authError}
            </div>
          )}
          <form onSubmit={handleEmployerLogin} className="space-y-3 text-xs">
            <input required type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="Business Email" className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Password" className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            <button type="submit" disabled={authBusy} className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold">
              {authBusy ? 'Signing in...' : 'Sign In to Employer Portal'}
            </button>
          </form>
          <div className="text-center text-xs text-slate-500">
            New business?{' '}
            <Link href="/register" className="font-bold text-indigo-600 hover:underline">
              Register Business Organization
            </Link>
          </div>
        </div>
      </PortalShell>
    );
  }

  if (needsOnboarding || section === 'company-profile') {
    return (
      <PortalShell title="Employer Portal" subtitle="Barina Jobs Hiring" navItems={EMPLOYER_NAV}>
        {msg && <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">{msg}</div>}
        {err && <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">{err}</div>}
        <form onSubmit={handleSaveCompany} className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-xl font-extrabold text-slate-900">
            {needsOnboarding ? 'Complete Employer Organization Onboarding' : 'Employer Company Profile'}
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <input required value={companyForm.companyName} onChange={(e) => setCompanyForm((f) => ({ ...f, companyName: e.target.value }))} placeholder="Company / Organization Name *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input value={companyForm.tradeName} onChange={(e) => setCompanyForm((f) => ({ ...f, tradeName: e.target.value }))} placeholder="Trade / Brand Name" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={companyForm.contactPerson} onChange={(e) => setCompanyForm((f) => ({ ...f, contactPerson: e.target.value }))} placeholder="Hiring Contact Person *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required type="email" value={companyForm.businessEmail} onChange={(e) => setCompanyForm((f) => ({ ...f, businessEmail: e.target.value }))} placeholder="Business Email *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={companyForm.businessPhone} onChange={(e) => setCompanyForm((f) => ({ ...f, businessPhone: e.target.value }))} placeholder="Business Phone (+91 ...) *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input value={companyForm.industrySector} onChange={(e) => setCompanyForm((f) => ({ ...f, industrySector: e.target.value }))} placeholder="Sector (e.g. Retail, IT, Hospitality)" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={companyForm.address} onChange={(e) => setCompanyForm((f) => ({ ...f, address: e.target.value }))} placeholder="Full Business Address *" className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={companyForm.city} onChange={(e) => setCompanyForm((f) => ({ ...f, city: e.target.value }))} placeholder="City (e.g. Berhampur) *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={companyForm.district} onChange={(e) => setCompanyForm((f) => ({ ...f, district: e.target.value }))} placeholder="District (e.g. Ganjam) *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <textarea rows={3} value={companyForm.about} onChange={(e) => setCompanyForm((f) => ({ ...f, about: e.target.value }))} placeholder="About your company..." className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200" />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
            {needsOnboarding ? 'Create Employer Profile' : 'Save Company Profile'}
          </button>
        </form>
      </PortalShell>
    );
  }

  const stats = employerData?.stats || {};
  const employer = employerData?.employer;

  const filteredApps =
    section === 'shortlisted'
      ? applications.filter((a) => a.status === ApplicationStatus.SHORTLISTED)
      : applications;

  return (
    <PortalShell title="Employer Portal" subtitle={employer?.companyName || 'Hiring Console'} navItems={EMPLOYER_NAV}>
      {msg && <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">{msg}</div>}
      {err && <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">{err}</div>}

      {section === 'dashboard' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900">{employer?.companyName}</h1>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadgeClass(employer?.verificationStatus || '')}`}>
                  {employer?.verificationStatus}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Plan: <strong>{employer?.subscriptionTier}</strong> (Limit {employer?.activeListingsLimit} active listings) • {employer?.city}, {employer?.district}
              </p>
            </div>
            <Link href="/employer/jobs/create" className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4" /> Post New Vacancy
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Active Vacancies', value: stats.activeVacancies ?? 0 },
              { label: 'Pending Approvals', value: stats.pendingApprovals ?? 0 },
              { label: 'Total Applications', value: stats.totalApplications ?? 0 },
              { label: 'New Applications', value: stats.newApplications ?? 0 },
              { label: 'Shortlisted', value: stats.shortlistedCandidates ?? 0 },
              { label: 'Interviews Scheduled', value: stats.interviewsScheduled ?? 0 },
              { label: 'Positions Filled', value: stats.positionsFilled ?? 0 },
              { label: 'Authorized Recruiters', value: stats.recruiterCount ?? 0 },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{k.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'verification' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">Employer Verification</h1>
              <p className="text-xs text-slate-500">Verification documents are restricted to moderation admins and never shown publicly.</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusBadgeClass(employer?.verificationStatus || '')}`}>
              <BadgeCheck className="w-3.5 h-3.5 inline mr-1" /> {employer?.verificationStatus}
            </span>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await jobsApi.submitEmployerVerification({
                  legalName: verifForm.legalName,
                  registrationNumber: verifForm.registrationNumber || undefined,
                  gstOrPanNumber: verifForm.gstOrPanNumber || undefined,
                  documentReferences: [
                    { label: verifForm.docLabel, fileName: verifForm.docFileName || 'business-doc.pdf', mimeType: 'application/pdf' },
                  ],
                  notes: verifForm.notes || undefined,
                });
                setMsg('Verification documents submitted for review.');
                loadEmployerState();
              } catch (ex: any) {
                setErr(ex?.response?.data?.error?.message || 'Submission failed.');
              }
            }}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs"
          >
            <input required value={verifForm.legalName} onChange={(e) => setVerifForm((f) => ({ ...f, legalName: e.target.value }))} placeholder="Registered Legal Entity Name *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input value={verifForm.registrationNumber} onChange={(e) => setVerifForm((f) => ({ ...f, registrationNumber: e.target.value }))} placeholder="MSME / Shop Act / CIN Number" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input value={verifForm.gstOrPanNumber} onChange={(e) => setVerifForm((f) => ({ ...f, gstOrPanNumber: e.target.value }))} placeholder="GSTIN / PAN Number" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={verifForm.docFileName} onChange={(e) => setVerifForm((f) => ({ ...f, docFileName: e.target.value }))} placeholder="Verification File Name (e.g. gst-cert.pdf) *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <textarea rows={2} value={verifForm.notes} onChange={(e) => setVerifForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Additional notes for reviewer..." className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200" />
            <button type="submit" className="md:col-span-2 py-2.5 rounded-xl bg-indigo-600 text-white font-bold">
              Submit Verification Dossier
            </button>
          </form>
        </div>
      )}

      {(section === 'jobs-create' || section === 'jobs-edit') && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">
            {section === 'jobs-edit' ? 'Edit Job Vacancy' : 'Create Job Vacancy'}
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <input required value={jobForm.title} onChange={(e) => setJobForm((f) => ({ ...f, title: e.target.value }))} placeholder="Job Title (e.g. Front Desk Executive) *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <select value={jobForm.categoryId} onChange={(e) => setJobForm((f) => ({ ...f, categoryId: e.target.value }))} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold">
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            <select value={jobForm.employmentType} onChange={(e) => setJobForm((f) => ({ ...f, employmentType: e.target.value as any }))} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50">
              {Object.values(JobEmploymentType).map((t) => (
                <option key={t} value={t}>{formatEmploymentType(t)}</option>
              ))}
            </select>
            <select value={jobForm.workMode} onChange={(e) => setJobForm((f) => ({ ...f, workMode: e.target.value as any }))} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50">
              {Object.values(WorkMode).map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <input type="number" value={jobForm.salaryMin} onChange={(e) => setJobForm((f) => ({ ...f, salaryMin: e.target.value }))} placeholder="Minimum Salary (INR)" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input type="number" value={jobForm.salaryMax} onChange={(e) => setJobForm((f) => ({ ...f, salaryMax: e.target.value }))} placeholder="Maximum Salary (INR)" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={jobForm.city} onChange={(e) => setJobForm((f) => ({ ...f, city: e.target.value }))} placeholder="City (Berhampur) *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={jobForm.district} onChange={(e) => setJobForm((f) => ({ ...f, district: e.target.value }))} placeholder="District (Ganjam) *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input value={jobForm.locality} onChange={(e) => setJobForm((f) => ({ ...f, locality: e.target.value }))} placeholder="Locality (e.g. Gandhinagar)" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input required value={jobForm.address} onChange={(e) => setJobForm((f) => ({ ...f, address: e.target.value }))} placeholder="Full Job Address *" className="px-3 py-2.5 rounded-xl border border-slate-200" />
            <input value={jobForm.skillsText} onChange={(e) => setJobForm((f) => ({ ...f, skillsText: e.target.value }))} placeholder="Required Skills (comma separated)" className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200" />
            <textarea required rows={4} value={jobForm.description} onChange={(e) => setJobForm((f) => ({ ...f, description: e.target.value }))} placeholder="Detailed Job Description (min 20 chars) *" className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200" />
            <textarea rows={2} value={jobForm.responsibilitiesText} onChange={(e) => setJobForm((f) => ({ ...f, responsibilitiesText: e.target.value }))} placeholder="Responsibilities (one per line)" className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200" />
            <input value={jobForm.screeningQuestion} onChange={(e) => setJobForm((f) => ({ ...f, screeningQuestion: e.target.value }))} placeholder="Optional Screening Question (e.g. Do you reside in Berhampur?)" className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200" />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => handleSaveJob(false)} className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold">
              Save as Draft
            </button>
            <button type="button" onClick={() => handleSaveJob(true)} className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
              Submit for Approval
            </button>
          </div>
        </div>
      )}

      {section === 'jobs' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-extrabold text-slate-900">Your Job Vacancies ({jobs.length})</h1>
            <Link href="/employer/jobs/create" className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
              + Create Vacancy
            </Link>
          </div>
          {loading ? (
            <div className="h-32 bg-slate-100 rounded-2xl animate-pulse" />
          ) : jobs.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
              No job vacancies created yet.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {jobs.map((j) => (
                <div key={j._id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">{j.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(j.status)}`}>{j.status}</span>
                    </div>
                    <div className="text-slate-600">
                      {j.location?.city} • {formatJobSalary(j)} • Views: {j.viewsCount} • Applicants: {j.applicationsCount}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/employer/jobs/${j._id}/edit`} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold">Edit</Link>
                    {j.status === 'DRAFT' && (
                      <button type="button" onClick={() => jobsApi.submitEmployerJob(j._id).then(loadEmployerState)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold">
                        Submit
                      </button>
                    )}
                    {j.status === 'PUBLISHED' && (
                      <>
                        <button type="button" onClick={() => jobsApi.promoteEmployerJob(j._id, 'FEATURED').then(loadEmployerState)} className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Feature
                        </button>
                        <button type="button" onClick={() => jobsApi.promoteEmployerJob(j._id, 'URGENT').then(loadEmployerState)} className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold inline-flex items-center gap-1">
                          <Flame className="w-3 h-3" /> Urgent
                        </button>
                        <button type="button" onClick={() => jobsApi.pauseEmployerJob(j._id).then(loadEmployerState)} className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold">
                          Pause
                        </button>
                        <button type="button" onClick={() => jobsApi.closeEmployerJob(j._id).then(loadEmployerState)} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 font-bold">
                          Close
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

      {(section === 'applications' || section === 'candidates' || section === 'shortlisted' || section === 'recruitment') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <h1 className="text-base font-extrabold text-slate-900">
              {section === 'shortlisted' ? 'Shortlisted Candidates' : 'Applications Pipeline'} ({filteredApps.length})
            </h1>
            {filteredApps.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                No candidate applications yet.
              </div>
            ) : (
              filteredApps.map((app) => (
                <button
                  type="button"
                  key={app._id}
                  onClick={async () => {
                    const detail = await jobsApi.getEmployerApplicationById(app._id).catch(() => app);
                    setSelectedApp(detail);
                    setPrivateNote(detail.employerPrivateNote || '');
                    setVisibleNote(detail.candidateVisibleNote || '');
                    setInterviewForm((f) => ({ ...f, applicationId: detail._id }));
                    loadEmployerState();
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition text-xs space-y-1 ${
                    selectedApp?._id === app._id ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-900">
                      {app.candidateId?.firstName} {app.candidateId?.lastName}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(app.status)}`}>
                      {app.status}
                    </span>
                  </div>
                  <div className="text-slate-600">{app.jobId?.title} • Applied {formatIstDate(app.appliedAt)}</div>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-5 space-y-4">
            {!selectedApp ? (
              <div className="p-10 text-center text-xs text-slate-500">
                Select a candidate on the left to review their profile, download authorized resume, update ATS status, or schedule an interview.
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {selectedApp.candidateId?.firstName} {selectedApp.candidateId?.lastName}
                    </h2>
                    <div className="text-slate-500">
                      {selectedApp.candidateId?.email} {selectedApp.candidateId?.phone ? `• ${selectedApp.candidateId.phone}` : ''}
                    </div>
                  </div>
                  {selectedApp.resumeId?._id && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiClient.get(`/job-seekers/resumes/${selectedApp.resumeId._id}/download`, { responseType: 'blob' });
                        const url = URL.createObjectURL(res.data);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = selectedApp.resumeId.originalFileName || 'resume.pdf';
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Resume
                    </button>
                  )}
                </div>

                {selectedApp.coverNote && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <strong>Cover Note:</strong> {selectedApp.coverNote}
                  </div>
                )}

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <textarea value={privateNote} onChange={(e) => setPrivateNote(e.target.value)} rows={2} placeholder="Private Employer Note (never shown to candidate)" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  <input value={visibleNote} onChange={(e) => setVisibleNote(e.target.value)} placeholder="Update Message Visible to Candidate (optional)" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                  <div className="flex flex-wrap gap-2">
                    {[
                      ApplicationStatus.SHORTLISTED,
                      ApplicationStatus.INTERVIEW_COMPLETED,
                      ApplicationStatus.SELECTED,
                      ApplicationStatus.REJECTED,
                    ].map((st) => (
                      <button
                        type="button"
                        key={st}
                        onClick={async () => {
                          await jobsApi.updateApplicationStatus(selectedApp._id, {
                            status: st,
                            employerPrivateNote: privateNote,
                            candidateVisibleNote: visibleNote,
                          });
                          setMsg(`Candidate marked ${st}.`);
                          loadEmployerState();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                      >
                        Mark {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <div className="font-extrabold text-slate-900">Schedule Interview (IST)</div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={interviewForm.interviewType} onChange={(e) => setInterviewForm((f) => ({ ...f, interviewType: e.target.value as any }))} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                      {Object.values(InterviewType).map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <input type="date" value={interviewForm.interviewDate} onChange={(e) => setInterviewForm((f) => ({ ...f, interviewDate: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200" />
                    <input value={interviewForm.startTime} onChange={(e) => setInterviewForm((f) => ({ ...f, startTime: e.target.value }))} placeholder="Start (11:00)" className="px-3 py-2 rounded-xl border border-slate-200" />
                    <input value={interviewForm.endTime} onChange={(e) => setInterviewForm((f) => ({ ...f, endTime: e.target.value }))} placeholder="End (11:30)" className="px-3 py-2 rounded-xl border border-slate-200" />
                    <input value={interviewForm.interviewerName} onChange={(e) => setInterviewForm((f) => ({ ...f, interviewerName: e.target.value }))} placeholder="Interviewer Name" className="col-span-2 px-3 py-2 rounded-xl border border-slate-200" />
                    <input value={interviewForm.interviewLocation || interviewForm.meetingUrl} onChange={(e) => setInterviewForm((f) => ({ ...f, interviewLocation: e.target.value, meetingUrl: e.target.value.startsWith('http') ? e.target.value : '' }))} placeholder="Venue Address or Online Meeting URL" className="col-span-2 px-3 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await jobsApi.scheduleInterview({ ...interviewForm, applicationId: selectedApp._id });
                        setMsg('Interview scheduled and candidate notified.');
                        loadEmployerState();
                      } catch (ex: any) {
                        setErr(ex?.response?.data?.error?.message || 'Failed to schedule interview.');
                      }
                    }}
                    className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold"
                  >
                    Send Interview Invitation
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'interviews' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Scheduled Interviews ({interviews.length})</h1>
          {interviews.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
              No interviews scheduled yet. Open Applications to invite a candidate.
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {interviews.map((iv) => (
                <div key={iv._id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-slate-900">
                      {iv.candidateId?.firstName} {iv.candidateId?.lastName} — {iv.jobId?.title}
                    </div>
                    <div className="text-slate-600">
                      {iv.interviewType} • {iv.interviewDate} ({iv.startTime}–{iv.endTime} {iv.timezone}) • Interviewer: {iv.interviewerName}
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(iv.status)}`}>{iv.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'team' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Recruiters &amp; Organization Team</h1>
          <div className="flex gap-2 text-xs">
            <input value={recruiterEmail} onChange={(e) => setRecruiterEmail(e.target.value)} placeholder="Registered user email to authorize as recruiter" className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200" />
            <button
              type="button"
              onClick={async () => {
                try {
                  await jobsApi.assignRecruiter({ email: recruiterEmail });
                  setRecruiterEmail('');
                  setMsg('Recruiter assigned.');
                  loadEmployerState();
                } catch (ex: any) {
                  setErr(ex?.response?.data?.error?.message || 'Unable to assign recruiter.');
                }
              }}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-bold"
            >
              Assign Recruiter
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {team.map((t) => (
              <div key={t._id} className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">{t.userId?.firstName} {t.userId?.lastName}</div>
                  <div className="text-slate-500">{t.userId?.email}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px]">RECRUITER</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(section === 'subscriptions' || section === 'billing') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {(plansData?.plans || []).map((p: any) => (
              <div key={p.tier} className={`bg-white border rounded-3xl p-5 space-y-3 ${employer?.subscriptionTier === p.tier ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-200'}`}>
                <div className="text-xs font-extrabold text-indigo-600">{p.tier}</div>
                <div className="text-2xl font-extrabold text-slate-900">
                  {p.priceMonthlyInr === 0 ? 'Free' : `₹${p.priceMonthlyInr}/mo`}
                </div>
                <p className="text-xs text-slate-600">{p.description}</p>
                <button
                  type="button"
                  disabled={employer?.subscriptionTier === p.tier}
                  onClick={() => jobsApi.upgradeEmployerPlan(p.tier).then(() => { setMsg(`Switched to ${p.name}`); loadEmployerState(); })}
                  className="w-full py-2 rounded-xl bg-slate-900 disabled:bg-emerald-600 text-white text-xs font-bold"
                >
                  {employer?.subscriptionTier === p.tier ? 'Active Plan' : `Select ${p.tier}`}
                </button>
              </div>
            ))}
          </div>
          <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 text-xs">
            <h2 className="text-base font-extrabold text-slate-900">Billing &amp; Promotion Orders ({orders.length})</h2>
            {orders.map((o) => (
              <div key={o._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between">
                <span>{o.orderType} {o.tier ? `(${o.tier})` : ''} • {o.paymentReference}</span>
                <strong>₹{o.amountInr} • {formatIstDate(o.createdAt)}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {(section === 'analytics' || section === 'settings') && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Recruitment Analytics &amp; Performance</h1>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Total Job Views</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{analytics?.summary?.totalViews ?? 0}</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Total Applications Received</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{analytics?.summary?.totalApplications ?? 0}</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Total Vacancies Created</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{analytics?.summary?.totalListings ?? 0}</div>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
