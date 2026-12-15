'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Bell,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  LayoutDashboard,
  MapPin,
  Settings,
  Sliders,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { JobEmploymentType } from '@businessos/shared';
import { apiClient } from '@/lib/api-client';
import { jobsApi } from '@/lib/jobs-api';
import { formatEmploymentType, formatIstDate, statusBadgeClass } from '@/lib/jobs-i18n';
import { useAuthStore } from '@/store/auth-store';
import { JobListingCard } from './JobListingCard';
import { PortalNavItem, PortalShell } from './PortalShell';

export type JobSeekerSection =
  | 'dashboard'
  | 'profile'
  | 'resume'
  | 'education'
  | 'experience'
  | 'skills'
  | 'preferences'
  | 'applications'
  | 'saved-jobs'
  | 'interviews'
  | 'notifications'
  | 'settings';

const NAV_ITEMS: PortalNavItem[] = [
  { label: 'Dashboard', href: '/job-seeker/dashboard', icon: LayoutDashboard },
  { label: 'Profile', href: '/job-seeker/profile', icon: User },
  { label: 'Resume Vault', href: '/job-seeker/resume', icon: FileText },
  { label: 'Education', href: '/job-seeker/education', icon: GraduationCap },
  { label: 'Experience', href: '/job-seeker/experience', icon: Briefcase },
  { label: 'Skills & Certs', href: '/job-seeker/skills', icon: Award },
  { label: 'Job Preferences', href: '/job-seeker/preferences', icon: Sliders },
  { label: 'Applications', href: '/job-seeker/applications', icon: CheckCircle2 },
  { label: 'Saved Jobs', href: '/job-seeker/saved-jobs', icon: Bookmark },
  { label: 'Interviews', href: '/job-seeker/interviews', icon: Calendar },
  { label: 'Notifications', href: '/job-seeker/notifications', icon: Bell },
  { label: 'Privacy & Settings', href: '/job-seeker/settings', icon: Settings },
];

export function JobSeekerView({ section }: { section: JobSeekerSection }) {
  const { isAuthenticated, tokens, setSession } = useAuthStore();
  const hasRealJwt = Boolean(tokens?.accessToken && tokens.accessToken.split('.').length === 3);

  // Auth form for unauthenticated candidates
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Berhampur');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [me, setMe] = useState<any>(null);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [savedJobs, setSavedJobs] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Editable Profile State
  const [headline, setHeadline] = useState('');
  const [objective, setObjective] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileCity, setProfileCity] = useState('Berhampur');
  const [profileDistrict, setProfileDistrict] = useState('Ganjam');
  const [profileLocality, setProfileLocality] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [languagesText, setLanguagesText] = useState('English, Odia, Hindi');
  const [expectedMin, setExpectedMin] = useState('');
  const [expectedMax, setExpectedMax] = useState('');
  const [expYears, setExpYears] = useState('0');
  const [highestEdu, setHighestEdu] = useState('');
  const [preferredLocsText, setPreferredLocsText] = useState('Berhampur, Ganjam');
  const [preferredTypes, setPreferredTypes] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<'EMPLOYERS_ON_APPLY' | 'VERIFIED_EMPLOYERS' | 'HIDDEN'>('EMPLOYERS_ON_APPLY');

  const [educationList, setEducationList] = useState<any[]>([]);
  const [eduForm, setEduForm] = useState({ institution: '', degree: '', fieldOfStudy: '', endYear: '', gradeOrPercentage: '' });

  const [experienceList, setExperienceList] = useState<any[]>([]);
  const [expForm, setExpForm] = useState({ companyName: '', roleTitle: '', location: '', startDate: '', endDate: '', summary: '' });

  const loadData = useCallback(async () => {
    if (!hasRealJwt) return;
    setLoading(true);
    try {
      const [meData, appsData, savedData, intData, notifData, recData] = await Promise.all([
        jobsApi.getSeekerMe(),
        jobsApi.getSeekerApplications().catch(() => []),
        jobsApi.getSavedJobs().catch(() => []),
        jobsApi.getInterviews('candidate').catch(() => []),
        jobsApi.getNotifications().catch(() => []),
        jobsApi.searchJobs({ limit: 4 }).catch(() => ({ items: [] })),
      ]);

      setMe(meData);
      setApplications(appsData || []);
      setSavedJobs(savedData || []);
      setInterviews(intData || []);
      setNotifications(notifData || []);
      setRecommended(recData?.items || []);

      const p = meData?.profile;
      if (p) {
        setHeadline(p.headline || '');
        setObjective(p.objective || '');
        setProfilePhone(p.phone || meData?.user?.phone || '');
        setProfileCity(p.currentLocation?.city || 'Berhampur');
        setProfileDistrict(p.currentLocation?.district || 'Ganjam');
        setProfileLocality(p.currentLocation?.locality || '');
        setSkillsText((p.skills || []).join(', '));
        setLanguagesText((p.languages || ['English', 'Odia']).join(', '));
        setExpectedMin(p.expectedSalaryMin ? String(p.expectedSalaryMin) : '');
        setExpectedMax(p.expectedSalaryMax ? String(p.expectedSalaryMax) : '');
        setExpYears(String(p.totalExperienceYears ?? 0));
        setHighestEdu(p.highestEducation || '');
        setPreferredLocsText((p.preferredLocations || []).join(', '));
        setPreferredTypes(p.preferredEmploymentTypes || []);
        setVisibility(p.profileVisibility || 'EMPLOYERS_ON_APPLY');
        setEducationList(p.education || []);
        setExperienceList(p.experience || []);
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error?.message || 'Could not load candidate data.');
    } finally {
      setLoading(false);
    }
  }, [hasRealJwt]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCandidateAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      if (authTab === 'register') {
        const res = await jobsApi.registerSeeker({
          email: authEmail,
          password: authPassword,
          firstName,
          lastName,
          phone: phone || undefined,
          city,
        });
        setSession({
          user: res.user,
          tokens: res.tokens,
        });
      } else {
        const res = await apiClient.post('/auth/login', {
          email: authEmail,
          password: authPassword,
        });
        const data = res.data.data;
        setSession({
          user: data.user,
          tokens: data.tokens,
          availableTenants: data.availableTenants,
          activeTenant: data.activeTenant,
          activeMembership: data.activeMembership,
        });
      }
    } catch (err: any) {
      setAuthError(err?.response?.data?.error?.message || 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (extraPatch: Record<string, any> = {}) => {
    setStatusMsg('');
    setErrorMsg('');
    try {
      await jobsApi.updateSeekerProfile({
        headline: headline || undefined,
        objective: objective || undefined,
        phone: profilePhone || undefined,
        currentLocation: {
          country: 'India',
          state: 'Odisha',
          district: profileDistrict || 'Ganjam',
          city: profileCity || 'Berhampur',
          locality: profileLocality || undefined,
        },
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        languages: languagesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        expectedSalaryMin: expectedMin ? Number(expectedMin) : undefined,
        expectedSalaryMax: expectedMax ? Number(expectedMax) : undefined,
        totalExperienceYears: Number(expYears) || 0,
        highestEducation: highestEdu || undefined,
        preferredLocations: preferredLocsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferredEmploymentTypes: preferredTypes,
        profileVisibility: visibility,
        education: educationList,
        experience: experienceList,
        ...extraPatch,
      });
      setStatusMsg('Candidate profile saved.');
      loadData();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error?.message || 'Could not save profile.');
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Resume file must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await jobsApi.uploadResume({
          label: file.name.replace(/\.[^.]+$/, ''),
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          base64Data: String(reader.result || ''),
          setAsDefault: true,
        });
        setStatusMsg('Resume uploaded securely.');
        loadData();
      } catch (err: any) {
        setErrorMsg(err?.response?.data?.error?.message || 'Resume upload failed.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadResume = async (resumeId: string, fileName: string) => {
    try {
      const res = await apiClient.get(`/job-seekers/resumes/${resumeId}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMsg('Unable to download resume.');
    }
  };

  if (!isAuthenticated || !hasRealJwt) {
    return (
      <PortalShell title="Job Seeker Portal" subtitle="Barina Jobs Candidate" navItems={NAV_ITEMS}>
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold text-slate-900">Job Seeker Account</h1>
            <p className="text-xs text-slate-500">
              Free registration for candidates in Berhampur, Ganjam &amp; Odisha. Sign in or create a candidate profile.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`py-2 rounded-lg ${authTab === 'register' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}`}
            >
              Free Sign Up
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`py-2 rounded-lg ${authTab === 'login' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}`}
            >
              Sign In
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
              {authError}
            </div>
          )}

          <form onSubmit={handleCandidateAuth} className="space-y-3 text-xs">
            {authTab === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First Name *" className="px-3 py-2 rounded-xl border border-slate-200" />
                  <input required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last Name *" className="px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number (+91 ...)" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Current City (e.g. Berhampur)" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </>
            )}
            <input required type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="Email Address *" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <input required type="password" minLength={8} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Password (min 8 chars) *" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <button type="submit" disabled={authBusy} className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
              {authBusy ? 'Please wait...' : authTab === 'register' ? 'Create Candidate Account' : 'Sign In'}
            </button>
          </form>
        </div>
      </PortalShell>
    );
  }

  const stats = me?.stats || {};

  return (
    <PortalShell title="Job Seeker Portal" subtitle="Barina Jobs Candidate" navItems={NAV_ITEMS}>
      {statusMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
          {errorMsg}
        </div>
      )}

      {section === 'dashboard' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Welcome, {me?.user?.firstName} {me?.user?.lastName}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Profile Completion: <strong className="text-indigo-700">{stats.profileCompletionPct ?? 15}%</strong> • Preferred Location: {profileCity}
              </p>
            </div>
            <Link href="/jobs/search" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
              Find Jobs Near You →
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Profile Strength', value: `${stats.profileCompletionPct ?? 15}%` },
              { label: 'Submitted', value: stats.applicationsSubmitted ?? 0 },
              { label: 'Viewed', value: stats.applicationsViewed ?? 0 },
              { label: 'Shortlisted', value: stats.shortlistedCount ?? 0 },
              { label: 'Interviews / Saved', value: `${stats.upcomingInterviews ?? 0} / ${stats.savedJobsCount ?? 0}` },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
                <div className="text-xl font-extrabold text-slate-900 mt-1">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">Recommended &amp; Recent Openings</h2>
            {recommended.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs text-slate-500">
                No active vacancies published right now. Complete your profile and resume while new local employers onboard.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recommended.map((j) => (
                  <JobListingCard key={j._id} job={j} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {(section === 'profile' || section === 'skills' || section === 'preferences' || section === 'settings') && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900 capitalize">
            {section === 'profile'
              ? 'Personal & Contact Details'
              : section === 'skills'
              ? 'Skills, Languages & Certifications'
              : section === 'preferences'
              ? 'Location & Salary Preferences'
              : 'Privacy & Notification Settings'}
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Profile Headline</label>
              <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Tally Accountant • 2 yrs experience" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Mobile Number</label>
              <input value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} placeholder="+91 ..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Current City</label>
              <input value={profileCity} onChange={(e) => setProfileCity(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">District &amp; Locality</label>
              <div className="grid grid-cols-2 gap-2">
                <input value={profileDistrict} onChange={(e) => setProfileDistrict(e.target.value)} placeholder="District" className="px-3 py-2 rounded-xl border border-slate-200" />
                <input value={profileLocality} onChange={(e) => setProfileLocality(e.target.value)} placeholder="Locality" className="px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Career Objective</label>
              <textarea rows={2} value={objective} onChange={(e) => setObjective(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Skills (comma separated)</label>
              <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="Tally, Excel, Billing, Sales" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Languages Known</label>
              <input value={languagesText} onChange={(e) => setLanguagesText(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Expected Monthly Salary (Min – Max INR)</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={expectedMin} onChange={(e) => setExpectedMin(e.target.value)} placeholder="Min INR" className="px-3 py-2 rounded-xl border border-slate-200" />
                <input type="number" value={expectedMax} onChange={(e) => setExpectedMax(e.target.value)} placeholder="Max INR" className="px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Preferred Locations (comma separated)</label>
              <input value={preferredLocsText} onChange={(e) => setPreferredLocsText(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Total Experience (Years) &amp; Highest Qualification</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={0} value={expYears} onChange={(e) => setExpYears(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200" />
                <input value={highestEdu} onChange={(e) => setHighestEdu(e.target.value)} placeholder="e.g. B.Com, ITI" className="px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Profile Privacy Control</label>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value as any)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold">
                <option value="EMPLOYERS_ON_APPLY">Visible Only When I Apply</option>
                <option value="VERIFIED_EMPLOYERS">Verified Employers Only</option>
                <option value="HIDDEN">Hidden (Private)</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1.5">Preferred Employment Types</label>
              <div className="flex flex-wrap gap-2">
                {Object.values(JobEmploymentType).map((t) => {
                  const checked = preferredTypes.includes(t);
                  return (
                    <button
                      type="button"
                      key={t}
                      onClick={() =>
                        setPreferredTypes((prev) =>
                          checked ? prev.filter((x) => x !== t) : [...prev, t]
                        )
                      }
                      className={`px-3 py-1 rounded-xl border text-[11px] font-semibold ${
                        checked ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {formatEmploymentType(t)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleSaveProfile()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
          >
            Save Profile Changes
          </button>
        </div>
      )}

      {section === 'resume' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">Secure Resume Vault</h1>
              <p className="text-xs text-slate-500">
                Upload PDF, DOC, or DOCX (max 5 MB). Resumes are protected and never exposed via public links.
              </p>
            </div>
            <label className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-4 h-4" /> Upload Resume
              <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} className="hidden" />
            </label>
          </div>

          {(me?.resumes || []).length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
              No resumes uploaded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {(me?.resumes || []).map((r: any) => (
                <div key={r._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      {r.label} {r.isDefault && <span className="ml-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px]">Default</span>}
                    </div>
                    <div className="text-slate-500">
                      {r.originalFileName} • {Math.round((r.sizeBytes || 0) / 1024)} KB • Uploaded {formatIstDate(r.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadResume(r._id, r.originalFileName)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                    <button
                      type="button"
                      onClick={() => jobsApi.deleteResume(r._id).then(loadData)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'education' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5">
          <h1 className="text-lg font-extrabold text-slate-900">Education History</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <input value={eduForm.institution} onChange={(e) => setEduForm((f) => ({ ...f, institution: e.target.value }))} placeholder="School / College / University *" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <input value={eduForm.degree} onChange={(e) => setEduForm((f) => ({ ...f, degree: e.target.value }))} placeholder="Degree / Certificate (e.g. 12th, B.Sc, ITI) *" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <input value={eduForm.fieldOfStudy} onChange={(e) => setEduForm((f) => ({ ...f, fieldOfStudy: e.target.value }))} placeholder="Stream / Trade" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <input type="number" value={eduForm.endYear} onChange={(e) => setEduForm((f) => ({ ...f, endYear: e.target.value }))} placeholder="Passing Year (e.g. 2024)" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <input value={eduForm.gradeOrPercentage} onChange={(e) => setEduForm((f) => ({ ...f, gradeOrPercentage: e.target.value }))} placeholder="Marks / CGPA" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <button
              type="button"
              onClick={() => {
                if (!eduForm.institution || !eduForm.degree) return;
                const next = [
                  ...educationList,
                  {
                    institution: eduForm.institution,
                    degree: eduForm.degree,
                    fieldOfStudy: eduForm.fieldOfStudy || undefined,
                    endYear: eduForm.endYear ? Number(eduForm.endYear) : undefined,
                    gradeOrPercentage: eduForm.gradeOrPercentage || undefined,
                    isCurrent: false,
                  },
                ];
                setEducationList(next);
                setEduForm({ institution: '', degree: '', fieldOfStudy: '', endYear: '', gradeOrPercentage: '' });
                handleSaveProfile({ education: next });
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold"
            >
              Add Education
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {educationList.map((ed, idx) => (
              <div key={idx} className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">{ed.degree} — {ed.institution}</div>
                  <div className="text-slate-500">{ed.fieldOfStudy} {ed.endYear ? `• ${ed.endYear}` : ''} {ed.gradeOrPercentage ? `• ${ed.gradeOrPercentage}` : ''}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = educationList.filter((_, i) => i !== idx);
                    setEducationList(next);
                    handleSaveProfile({ education: next });
                  }}
                  className="text-rose-600 font-bold"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'experience' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5">
          <h1 className="text-lg font-extrabold text-slate-900">Work Experience</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <input value={expForm.companyName} onChange={(e) => setExpForm((f) => ({ ...f, companyName: e.target.value }))} placeholder="Company Name *" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <input value={expForm.roleTitle} onChange={(e) => setExpForm((f) => ({ ...f, roleTitle: e.target.value }))} placeholder="Role Title *" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <input value={expForm.location} onChange={(e) => setExpForm((f) => ({ ...f, location: e.target.value }))} placeholder="City" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <input value={expForm.startDate} onChange={(e) => setExpForm((f) => ({ ...f, startDate: e.target.value }))} placeholder="Start (e.g. Jan 2023) *" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <input value={expForm.endDate} onChange={(e) => setExpForm((f) => ({ ...f, endDate: e.target.value }))} placeholder="End (or Present)" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            <button
              type="button"
              onClick={() => {
                if (!expForm.companyName || !expForm.roleTitle || !expForm.startDate) return;
                const next = [...experienceList, { ...expForm, isCurrent: !expForm.endDate }];
                setExperienceList(next);
                setExpForm({ companyName: '', roleTitle: '', location: '', startDate: '', endDate: '', summary: '' });
                handleSaveProfile({ experience: next });
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold"
            >
              Add Experience
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {experienceList.map((ex, idx) => (
              <div key={idx} className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">{ex.roleTitle} at {ex.companyName}</div>
                  <div className="text-slate-500">{ex.startDate} – {ex.endDate || 'Present'} {ex.location ? `• ${ex.location}` : ''}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = experienceList.filter((_, i) => i !== idx);
                    setExperienceList(next);
                    handleSaveProfile({ experience: next });
                  }}
                  className="text-rose-600 font-bold"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'applications' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Application History &amp; Live Tracking ({applications.length})</h1>
          {loading ? (
            <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
          ) : applications.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
              You have not applied to any jobs yet.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {applications.map((app) => (
                <div key={app._id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <Link href={`/jobs/${app.jobId?.slug || ''}`} className="text-sm font-extrabold text-slate-900 hover:text-indigo-700">
                      {app.jobId?.title || 'Job Listing'}
                    </Link>
                    <div className="text-slate-600">
                      {app.jobId?.companyName} • Applied {formatIstDate(app.appliedAt)}
                    </div>
                    {app.candidateVisibleNote && (
                      <div className="text-indigo-700 font-medium">Employer Update: {app.candidateVisibleNote}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusBadgeClass(app.status)}`}>
                      {app.status}
                    </span>
                    {!['WITHDRAWN', 'SELECTED', 'REJECTED'].includes(app.status) && (
                      <button
                        type="button"
                        onClick={() => jobsApi.withdrawApplication(app._id).then(loadData)}
                        className="px-3 py-1 rounded-lg border border-rose-200 text-rose-700 font-bold hover:bg-rose-50"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'saved-jobs' && (
        <div className="space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Saved Jobs ({savedJobs.length})</h1>
          {savedJobs.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-8 text-center text-xs text-slate-500">
              No saved jobs yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedJobs.map((s) => (
                <JobListingCard
                  key={s._id}
                  job={s.jobId}
                  isSaved
                  onToggleSave={(id) => jobsApi.unsaveJob(id).then(loadData)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'interviews' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Interview Schedule (IST)</h1>
          {interviews.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
              No interviews scheduled yet.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {interviews.map((iv) => (
                <div key={iv._id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-slate-900">{iv.jobId?.title}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(iv.status)}`}>
                      {iv.status}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    {iv.employerId?.companyName} • <strong>{iv.interviewType}</strong> • {iv.interviewDate} ({iv.startTime} – {iv.endTime} {iv.timezone})
                  </div>
                  {iv.meetingUrl && (
                    <a href={iv.meetingUrl} target="_blank" rel="noreferrer" className="text-indigo-600 font-bold underline block">
                      Join Online Interview Link
                    </a>
                  )}
                  {iv.interviewLocation && (
                    <div className="text-slate-700 inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-indigo-600" /> {iv.interviewLocation}
                    </div>
                  )}
                  {iv.instructions && <div className="text-slate-500">Instructions: {iv.instructions}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'notifications' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Notifications ({notifications.length})</h1>
          {notifications.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
              No notifications yet.
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {notifications.map((n) => (
                <div key={n._id} className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${n.isRead ? 'bg-white border-slate-200' : 'bg-indigo-50/70 border-indigo-200'}`}>
                  <div>
                    <div className="font-bold text-slate-900">{n.title}</div>
                    <div className="text-slate-600">{n.message}</div>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => jobsApi.markNotificationRead(n._id).then(loadData)}
                      className="text-indigo-700 font-bold shrink-0"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PortalShell>
  );
}
