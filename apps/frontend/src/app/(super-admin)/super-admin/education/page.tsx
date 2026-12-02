'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Building2,
  Users,
  BookOpen,
  Award,
  CreditCard,
  Layers,
  Sparkles,
  Search,
  Filter,
  Plus,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Sliders,
  Compass,
  FileCheck,
  Globe,
  Settings,
  Truck,
  HeartPulse,
  HardDrive,
  BarChart3,
  Calendar,
  Check,
  ChevronRight,
  Shield,
  Clock,
} from 'lucide-react';
import { IndustryType, TenantStatus } from '@businessos/shared';

interface EducationTenant {
  id: string;
  name: string;
  slug: string;
  type: string;
  curriculum: string[];
  campusesCount: number;
  studentsCount: number;
  teachersCount: number;
  plan: 'Starter' | 'Growth' | 'Enterprise';
  status: TenantStatus;
  mrr: number;
  country: string;
}

const DEMO_EDUCATION_INSTITUTIONS: EducationTenant[] = [
  {
    id: 'inst-01',
    name: 'Beacon Academy & Institute',
    slug: 'beacon-academy',
    type: 'International K-12 School',
    curriculum: ['IB DP', 'Cambridge IGCSE', 'CBSE'],
    campusesCount: 3,
    studentsCount: 2840,
    teachersCount: 164,
    plan: 'Enterprise',
    status: TenantStatus.ACTIVE,
    mrr: 2400,
    country: 'United States',
  },
  {
    id: 'inst-02',
    name: 'Horizon STEM Collegiate',
    slug: 'horizon-stem',
    type: 'Higher Secondary & Pre-University',
    curriculum: ['American AP', 'State Board'],
    campusesCount: 2,
    studentsCount: 1920,
    teachersCount: 94,
    plan: 'Enterprise',
    status: TenantStatus.ACTIVE,
    mrr: 1800,
    country: 'United Kingdom',
  },
  {
    id: 'inst-03',
    name: 'Apex IIT-JEE & Medical Coaching Institute',
    slug: 'apex-coaching',
    type: 'Competitive Test Prep Institute',
    curriculum: ['Custom Competitive Syllabus', 'CBSE'],
    campusesCount: 5,
    studentsCount: 4600,
    teachersCount: 180,
    plan: 'Enterprise',
    status: TenantStatus.ACTIVE,
    mrr: 3200,
    country: 'India',
  },
  {
    id: 'inst-04',
    name: 'St. Jude International Convent',
    slug: 'st-jude-convent',
    type: 'Private Secondary School',
    curriculum: ['ICSE', 'British Curriculum'],
    campusesCount: 1,
    studentsCount: 1150,
    teachersCount: 62,
    plan: 'Growth',
    status: TenantStatus.ACTIVE,
    mrr: 1100,
    country: 'Singapore',
  },
  {
    id: 'inst-05',
    name: 'Oakridge Montessori & Primary Academy',
    slug: 'oakridge-primary',
    type: 'Primary & Pre-K School',
    curriculum: ['IB PYP', 'Reggio Emilia'],
    campusesCount: 1,
    studentsCount: 680,
    teachersCount: 38,
    plan: 'Starter',
    status: TenantStatus.ACTIVE,
    mrr: 650,
    country: 'Canada',
  },
];

const CURRICULUM_REGISTRY = [
  { id: 'CBSE', name: 'CBSE (Central Board of Secondary Education)', region: 'National / International', standard: '10th & 12th Board', activeTenants: 48 },
  { id: 'ICSE', name: 'ICSE / ISC (Council for the Indian School Certificate)', region: 'National', standard: 'Comprehensive English Medium', activeTenants: 26 },
  { id: 'IB_PYP', name: 'IB PYP (Primary Years Programme)', region: 'International Baccalaureate (Geneva)', standard: 'Inquiry-based Early Learning', activeTenants: 32 },
  { id: 'IB_MYP', name: 'IB MYP (Middle Years Programme)', region: 'International Baccalaureate (Geneva)', standard: 'Holistic Middle Years', activeTenants: 29 },
  { id: 'IB_DP', name: 'IB DP (Diploma Programme)', region: 'International Baccalaureate (Geneva)', standard: 'Pre-University Rigorous Track', activeTenants: 34 },
  { id: 'CAMBRIDGE', name: 'Cambridge International & IGCSE', region: 'Cambridge Assessment International', standard: 'Checkpoint, IGCSE, AS/A Levels', activeTenants: 41 },
  { id: 'AMERICAN', name: 'American Curriculum (AP & High School Diploma)', region: 'US Standards / College Board', standard: 'Credits, GPA & Advanced Placement', activeTenants: 24 },
  { id: 'BRITISH', name: 'British National Curriculum (GCSE & A-Levels)', region: 'United Kingdom (Ofqual)', standard: 'Key Stages 1-5, GCSE & A-Levels', activeTenants: 28 },
  { id: 'STATE_BOARDS', name: 'State / Provincial Educational Boards', region: 'Regional Departments of Education', standard: 'Local State Board Syllabi', activeTenants: 52 },
  { id: 'CUSTOM_INSTITUTIONAL', name: 'Custom Institutional Curriculum & Coaching Framework', region: 'Global / Enterprise', standard: 'Test Prep, Vocational & University', activeTenants: 19 },
];

export default function SuperAdminEducationHubPage() {
  const [activeTab, setActiveTab] = useState<'institutions' | 'curricula' | 'modules' | 'templates'>('institutions');
  const [search, setSearch] = useState('');
  const [selectedCurriculum, setSelectedCurriculum] = useState<string>('ALL');

  const filteredInstitutions = DEMO_EDUCATION_INSTITUTIONS.filter((inst) => {
    const matchesSearch =
      inst.name.toLowerCase().includes(search.toLowerCase()) ||
      inst.slug.toLowerCase().includes(search.toLowerCase()) ||
      inst.type.toLowerCase().includes(search.toLowerCase());
    const matchesCurr =
      selectedCurriculum === 'ALL' || inst.curriculum.some((c) => c.includes(selectedCurriculum));
    return matchesSearch && matchesCurr;
  });

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <GraduationCap className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Super Admin Education & Institution Control Center</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md border border-emerald-500/30">
                  School ERP • SIS • LMS
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Centralized management for multi-campus international schools, colleges, K-12 academies, curricula, and institutional modules.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Link
            href="/dashboard"
            target="_blank"
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 rounded-xl transition"
          >
            <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
            <span>Launch Education Sandbox</span>
          </Link>
          <button className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white rounded-xl shadow-lg shadow-emerald-600/25 transition">
            <Plus className="w-3.5 h-3.5" />
            <span>Provision New Institution</span>
          </button>
        </div>
      </div>

      {/* TOP AGGREGATE KPI CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-[11px] text-slate-400">Total Institutions</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">114</div>
          <div className="text-[10px] text-emerald-400 mt-0.5">Across 18 Countries</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-[11px] text-slate-400">Active Students</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">168,400</div>
          <div className="text-[10px] text-blue-400 mt-0.5">+14,200 this term</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-[11px] text-slate-400">Faculty & Staff</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">8,920</div>
          <div className="text-[10px] text-indigo-400 mt-0.5">99.4% onboarded</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-[11px] text-slate-400">Total Campuses</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">248</div>
          <div className="text-[10px] text-amber-400 mt-0.5">Multi-branch groups</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-[11px] text-slate-400">Education MRR</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">$148,200</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Avg ARPU: $1,300/mo</div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center space-x-2">
          {(
            [
              { id: 'institutions', label: 'All Institutions', count: DEMO_EDUCATION_INSTITUTIONS.length },
              { id: 'curricula', label: 'Curriculum Registry', count: CURRICULUM_REGISTRY.length },
              { id: 'modules', label: 'Education Modules & Features', count: 18 },
              { id: 'templates', label: 'Institution Archetypes', count: 6 },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition ${
                activeTab === t.id
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <span>{t.label}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-950/60 text-slate-300">
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: ALL INSTITUTIONS DIRECTORY */}
      {activeTab === 'institutions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-slate-900/60 border border-slate-800 rounded-2xl">
            <div className="flex items-center space-x-2 flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search school name, slug, archetype..."
                className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center space-x-2">
              <select
                value={selectedCurriculum}
                onChange={(e) => setSelectedCurriculum(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 text-xs text-slate-300 focus:outline-none"
              >
                <option value="ALL">All Curricula</option>
                <option value="IB">IB (PYP / MYP / DP)</option>
                <option value="Cambridge">Cambridge / IGCSE</option>
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="American">American AP</option>
              </select>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <table className="w-full text-left border-collapse text-xs text-slate-300">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 uppercase font-mono text-slate-400 text-[11px]">
                  <th className="py-3 px-6">Educational Institution</th>
                  <th className="py-3 px-4">Archetype & Curricula</th>
                  <th className="py-3 px-4">Scale (Students / Faculty)</th>
                  <th className="py-3 px-4">Campuses</th>
                  <th className="py-3 px-4">MRR & Plan</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {filteredInstitutions.map((inst) => (
                  <tr key={inst.id} className="hover:bg-slate-800/40 transition group">
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold font-mono">
                          {inst.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-white group-hover:text-emerald-400 transition">
                            {inst.name}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {inst.slug}.businessos.app • {inst.country}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="text-white text-xs font-medium">{inst.type}</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {inst.curriculum.map((c) => (
                          <span key={c} className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-950 text-slate-300 border border-slate-800">
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-4 px-4 font-mono">
                      <div className="text-white font-bold">{inst.studentsCount.toLocaleString()} Students</div>
                      <div className="text-[11px] text-slate-500">{inst.teachersCount} Faculty & Staff</div>
                    </td>

                    <td className="py-4 px-4 font-mono text-xs">
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                        {inst.campusesCount} {inst.campusesCount > 1 ? 'Campuses' : 'Campus'}
                      </span>
                    </td>

                    <td className="py-4 px-4 font-mono">
                      <div className="text-emerald-400 font-bold">${inst.mrr.toLocaleString()} / mo</div>
                      <span className="text-[10px] text-indigo-400 font-sans">{inst.plan} Plan</span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <Link
                        href={`/dashboard`}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-medium transition"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Inspect SIS Workspace</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CURRICULA REGISTRY */}
      {activeTab === 'curricula' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CURRICULUM_REGISTRY.map((curr) => (
            <div key={curr.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                  <span className="font-mono text-xs font-bold text-white">{curr.id}</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {curr.activeTenants} Active Institutions
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white">{curr.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{curr.region}</p>
              </div>

              <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 text-[11px] text-slate-300 font-mono">
                Grading Standard: {curr.standard}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] text-slate-500">
                <span>Multi-Term Schedules Supported</span>
                <button className="text-emerald-400 hover:text-emerald-300 font-medium">Edit Schema</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: EDUCATION MODULES REGISTRY */}
      {activeTab === 'modules' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { name: 'Student Information System (SIS)', code: 'EDU_SIS', icon: Users, items: ['360 Profile', 'Enrolment', 'Roll Allocation', 'Promotion', 'Transfer Certificates'] },
            { name: 'Academic & Timetable Engine', code: 'EDU_ACAD', icon: Clock, items: ['Multi-Term Sessions', 'Class Matrix', 'Period Allocation', 'Conflict Detector', 'Teacher Substitution'] },
            { name: 'Admissions CRM & Enrollment', code: 'EDU_ADM', icon: FileCheck, items: ['Enquiry Funnel', 'Document Checklist', 'Entrance Assessment', 'Interview Scheduler', 'Offer Letters'] },
            { name: 'Attendance & Hardware Devices', code: 'EDU_ATT', icon: Calendar, items: ['Daily Attendance', 'Period Attendance', 'RFID / Biometric Sync', 'Parent Absence Alerts', 'Leave Review'] },
            { name: 'Examinations & Question Bank', code: 'EDU_EXAM', icon: Award, items: ['Exam Planner', 'MCQ / Question Bank', 'Online Exam Engine', 'Marks Moderation', 'Report Card Generator'] },
            { name: 'Learning Management System (LMS)', code: 'EDU_LMS', icon: BookOpen, items: ['Course Catalog', 'Lesson Plans', 'Homework Upload', 'Rubric Grading', 'Student Digital Portals'] },
            { name: 'Finance, Fees & Accounting', code: 'EDU_FIN', icon: CreditCard, items: ['Configurable Fee Structures', 'Installments', 'Online UPI / Card Gateway', 'Receipt Engine', 'General Ledger'] },
            { name: 'School Transport & Fleet GPS', code: 'EDU_TRANS', icon: Truck, items: ['Vehicle Register', 'Driver Portal', 'Route & Stops Allocation', 'Live GPS Tracking', 'Pickup Alerts'] },
            { name: 'Library & Asset Tracking', code: 'EDU_LIB', icon: BookOpen, items: ['ISBN / Barcode Catalog', 'Book Issue & Return', 'Overdue Fines', 'eBook Repository', 'Member History'] },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <div key={mod.code} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <Icon className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">{mod.name}</span>
                  </div>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-950 text-slate-400 border border-slate-800">
                    {mod.code}
                  </span>
                </div>

                <div className="space-y-1">
                  {mod.items.map((it, idx) => (
                    <div key={idx} className="flex items-center space-x-2 text-xs text-slate-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      <span>{it}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-emerald-400 font-mono">Status: Production Ready</span>
                  <span className="text-slate-500">v3.1.0</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: INSTITUTION ARCHETYPES */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: 'International IB & Cambridge School', desc: 'Pre-configured for IB PYP/MYP/DP and Cambridge IGCSE with rubric-based GPA gradebooks and multi-term academic schedules.' },
            { title: 'K-12 Private & Public Academy', desc: 'Pre-configured for CBSE, ICSE, and American High School diploma standards with automatic report cards and parent communication circulars.' },
            { title: 'Coaching & Competitive Test Prep', desc: 'Configured for high-volume batches, entrance exam mock tests, test analytics, attendance SMS alerts, and installment fee collection.' },
            { title: 'Higher Secondary & Pre-University College', desc: 'Configured for specialized subject faculties, semester credits, departmental student allocations, and online assessment portals.' },
            { title: 'Multi-Campus Educational Group', desc: 'Centralized group management with cross-campus consolidated analytics, branch-level staff/student isolation, and unified billing.' },
            { title: 'Vocational & Training Institute', desc: 'Hands-on practical evaluations, certification generation, attendance compliance tracking, and corporate sponsorship invoicing.' },
          ].map((t, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">{t.title}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{t.desc}</p>
              </div>
              <button className="w-full py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-emerald-400 rounded-xl transition">
                Deploy Template
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
