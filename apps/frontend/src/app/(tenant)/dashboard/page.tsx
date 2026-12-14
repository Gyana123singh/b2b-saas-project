'use client';

import React from 'react';
import Link from 'next/link';
import {
  Clock,
  MessageSquare,
  ShoppingBag,
  ArrowUpRight,
  Plus,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useWebCampusStore } from '@/store/campus-store';
import { useStaffDirectoryStore } from '@/store/staff-directory-store';
import { useCollegeAdmissionsStore } from '@/store/college-admissions-store';
import { IndustryType, UserRole } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { ResidentialCollegeDashboard } from '@/components/dashboard/ResidentialCollegeDashboard';
import { GymDashboard } from '@/components/dashboard/GymDashboard';
import { ApartmentDashboard } from '@/components/dashboard/ApartmentDashboard';

export default function MasterDynamicDashboard() {
  const { activeTenant, activeMembership, activeBranchId, branchesByTenant } = useAuthStore();
  const branchStudents = useWebCampusStore((s) => s.students);
  const branchStaff = useStaffDirectoryStore((s) => s.profiles);
  const branchApplications = useCollegeAdmissionsStore((s) => s.applications);

  const currentIndustry = (activeTenant?.industry as IndustryType) || IndustryType.EDUCATION;
  const currentRole = activeMembership?.role || UserRole.TENANT_OWNER;
  const industryDef = INDUSTRY_REGISTRY[currentIndustry] || INDUSTRY_REGISTRY[IndustryType.EDUCATION];

  const tenantBranches = (activeTenant?.id && branchesByTenant[activeTenant.id]) || [];
  const activeBranchObj = tenantBranches.find((b) => b.id === activeBranchId || b.code === activeBranchId);
  const activeBranchLabel =
    !activeBranchId || activeBranchId === 'ALL'
      ? 'All Branches (HQ)'
      : activeBranchObj
      ? `${activeBranchObj.name} (${activeBranchObj.code})`
      : activeBranchId;

  const totalPendingFeesINR = branchStudents.reduce(
    (sum, s) => sum + Math.max(0, (s.totalFeesINR || 0) - (s.feesPaidINR || 0)),
    0,
  );
  const pendingAccountsCount = branchStudents.filter(
    (s) => (s.totalFeesINR || 0) > (s.feesPaidINR || 0),
  ).length;
  const presentTodayCount = branchStudents.filter((s) => s.movementStatus !== 'OUTSIDE_CAMPUS').length;
  const attendancePct =
    branchStudents.length > 0 ? Math.round((presentTodayCount / branchStudents.length) * 1000) / 10 : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* =========================================================================
          TOP BANNER: Industry Greeting, Branch Context & Quick Action Bar
         ========================================================================= */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <h1 className="text-2xl font-bold text-ink-primary tracking-tight">
              {industryDef.name} Dashboard
            </h1>
            <span
              style={{ backgroundColor: industryDef.softColor, color: industryDef.accentColor }}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold"
            >
              <industryDef.icon className="w-3.5 h-3.5" />
              {industryDef.badge}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface-subtle text-ink-secondary border border-line">
              {activeTenant?.name || industryDef.demoTenant.name}
            </span>
          </div>
          <p className="text-sm text-ink-secondary">
            {industryDef.tagline} • Role: <strong className="text-ink-primary">{currentRole.replace('TENANT_', '')}</strong> • Branch: <strong className="text-ink-primary">{activeBranchLabel}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href={
              currentIndustry === IndustryType.EDUCATION
                ? '/students'
                : currentIndustry === IndustryType.RESIDENTIAL_COLLEGE
                ? '/warden-portal'
                : currentIndustry === IndustryType.REAL_ESTATE
                ? '/properties'
                : currentIndustry === IndustryType.RETAIL_WHOLESALE
                ? '/pos'
                : currentIndustry === IndustryType.HEALTHCARE
                ? '/appointments'
                : currentIndustry === IndustryType.RESTAURANT_HOTEL
                ? '/tables'
                : currentIndustry === IndustryType.GYM_FITNESS
                ? '/gym-checkins'
                : currentIndustry === IndustryType.APARTMENT_SOCIETY
                ? '/apt-gate'
                : '/projects'
            }
            style={{ backgroundColor: industryDef.accentColor }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-xs hover:opacity-90 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {currentIndustry === IndustryType.EDUCATION
                ? 'Admit Student'
                : currentIndustry === IndustryType.RESIDENTIAL_COLLEGE
                ? 'Open Warden Center'
                : currentIndustry === IndustryType.REAL_ESTATE
                ? 'Add Property'
                : currentIndustry === IndustryType.RETAIL_WHOLESALE
                ? 'Open POS'
                : currentIndustry === IndustryType.HEALTHCARE
                ? 'Book Appointment'
                : currentIndustry === IndustryType.RESTAURANT_HOTEL
                ? 'View Tables'
                : currentIndustry === IndustryType.GYM_FITNESS
                ? 'QR Gate Check-In'
                : currentIndustry === IndustryType.APARTMENT_SOCIETY
                ? 'Visitor OTP Gate'
                : 'New Project'}
            </span>
          </Link>
        </div>
      </div>

      {/* =========================================================================
          WORKSPACE 2: RESIDENTIAL COLLEGE ERP — PREMIUM SMART ANALYTICS DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.RESIDENTIAL_COLLEGE && (
        <ResidentialCollegeDashboard />
      )}

      {/* =========================================================================
          WORKSPACE 1: EDUCATION & COACHING DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.EDUCATION && (
        <div className="space-y-6">
          {/* 8 Education Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold uppercase text-ink-secondary">Total Students</span>
                <div className="text-2xl font-bold text-ink-primary mt-1">{branchStudents.length} Active</div>
              </div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5" /> {branchApplications.length} admissions in {activeBranchLabel}
              </span>
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold uppercase text-ink-secondary">Faculty & Teachers</span>
                <div className="text-2xl font-bold text-ink-primary mt-1">{branchStaff.length} Staff</div>
              </div>
              <span className="mt-2 text-xs text-primary font-semibold">
                {branchStaff.length > 0 ? `1:${Math.max(1, Math.round(branchStudents.length / branchStaff.length))} staff-to-student ratio` : 'No staff assigned in this branch'}
              </span>
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold uppercase text-ink-secondary">Today&apos;s Attendance</span>
                <div className="text-2xl font-bold text-ink-primary mt-1">{attendancePct}% Campus</div>
              </div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold">
                {presentTodayCount} of {branchStudents.length} students on campus
              </span>
            </div>

            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold uppercase text-ink-secondary">Pending Term Fees</span>
                <div className="text-2xl font-bold text-ink-primary mt-1">
                  ₹{totalPendingFeesINR.toLocaleString('en-IN')}
                </div>
              </div>
              <span className="mt-2 text-xs text-amber-600 font-semibold">
                Across {pendingAccountsCount} student accounts
              </span>
            </div>
          </div>

          {/* Education Charts: Enrollment Trend & Attendance Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-surface-card p-6 rounded-2xl border border-line shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-ink-primary">Student Enrollment Growth Trend</h2>
                  <p className="text-xs text-ink-secondary">Academic session admissions trajectory across cohorts</p>
                </div>
                <span className="text-xs font-semibold text-primary bg-primary-soft px-2.5 py-1 rounded-full">
                  2026 Admissions
                </span>
              </div>

              {/* Area SVG */}
              <div className="w-full h-56 pt-2">
                <svg viewBox="0 0 600 180" className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="eduGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 20 150 Q 140 120 260 80 T 420 50 T 580 20 L 580 170 L 20 170 Z"
                    fill="url(#eduGrad)"
                  />
                  <path
                    d="M 20 150 Q 140 120 260 80 T 420 50 T 580 20"
                    fill="none"
                    stroke="#4F46E5"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <text x="20" y="180" fontSize="10" fill="#94A3B8" textAnchor="middle">Term 1</text>
                  <text x="160" y="180" fontSize="10" fill="#94A3B8" textAnchor="middle">Term 2</text>
                  <text x="300" y="180" fontSize="10" fill="#94A3B8" textAnchor="middle">Term 3</text>
                  <text x="440" y="180" fontSize="10" fill="#94A3B8" textAnchor="middle">Mid-Year</text>
                  <text x="580" y="180" fontSize="10" fill="#94A3B8" textAnchor="middle">Current</text>
                </svg>
              </div>
            </div>

            <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card flex flex-col justify-between">
              <div>
                <h2 className="text-base font-bold text-ink-primary">Upcoming Examinations</h2>
                <p className="text-xs text-ink-secondary mb-4">Summer term finals countdown</p>

                <div className="space-y-3">
                  {[
                    { exam: 'Neural Networks & Deep Learning', batch: 'Batch 2026-A', date: 'July 02', daysLeft: '14 days' },
                    { exam: 'Clinical Pathology Practicum', batch: 'Pre-Med', date: 'July 05', daysLeft: '17 days' },
                    { exam: 'Corporate Valuation Exam', batch: 'Executive MBA', date: 'July 08', daysLeft: '20 days' },
                  ].map((ex) => (
                    <div key={ex.exam} className="p-3 rounded-xl border border-line bg-surface-subtle/50 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-ink-primary">{ex.exam}</span>
                        <span className="text-[10px] font-bold text-primary bg-white border border-line px-1.5 py-0.2 rounded">
                          {ex.daysLeft}
                        </span>
                      </div>
                      <span className="text-[11px] text-ink-muted mt-0.5 block">{ex.batch} • {ex.date}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link href="/examinations" className="mt-4 pt-3 border-t border-line text-xs font-semibold text-primary hover:underline block text-center">
                View Full Exam Schedule →
              </Link>
            </div>
          </div>

          {/* Education Widgets: Today's Classes & Important Circulars */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  <h2 className="text-base font-bold text-ink-primary">Today&apos;s Class Schedule</h2>
                </div>
                <Link href="/timetable" className="text-xs font-semibold text-primary hover:underline">
                  Full Timetable →
                </Link>
              </div>

              <div className="space-y-3">
                {[
                  { time: '08:30 - 10:00 AM', subject: 'Neural Networks (CS-401)', room: 'Hall 101', prof: 'Prof. Margaret Sterling' },
                  { time: '10:15 - 11:45 AM', subject: 'Biomedical Genetics', room: 'Lab Wing B', prof: 'Dr. Harrison Wells' },
                  { time: '01:30 - 03:00 PM', subject: 'Corporate Finance (BUS)', room: 'Room 302', prof: 'Elena Rostova, MBA' },
                ].map((slot, i) => (
                  <div key={i} className="p-3.5 rounded-xl border border-line flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-primary text-[11px] block">{slot.time}</span>
                      <span className="font-bold text-ink-primary">{slot.subject}</span>
                      <span className="text-[11px] text-ink-muted block">{slot.prof}</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-surface-subtle font-semibold text-ink-secondary text-[11px]">
                      {slot.room}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <h2 className="text-base font-bold text-ink-primary">Important Institutional Circulars</h2>
                </div>
                <Link href="/parent-communication" className="text-xs font-semibold text-primary hover:underline">
                  Broadcast Portal →
                </Link>
              </div>

              <div className="space-y-3">
                {[
                  { title: 'Summer Term Examination Seating Plans Finalized', date: 'June 15', audience: 'All Faculty & Students' },
                  { title: 'Parent-Teacher Academic Progress Conference Announced', date: 'June 10', audience: 'All Guardians' },
                  { title: 'Pre-Medical Science Lab Safety Certification Complete', date: 'June 05', audience: 'Pre-Med Cohort' },
                ].map((circ, i) => (
                  <div key={i} className="p-3.5 rounded-xl border border-line bg-surface-subtle/40 text-xs">
                    <span className="font-bold text-ink-primary block leading-tight">{circ.title}</span>
                    <span className="text-[11px] text-ink-muted mt-1 block">
                      Audience: {circ.audience} • Published on {circ.date}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          WORKSPACE 2: REAL ESTATE & LAND DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.REAL_ESTATE && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Total Properties</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">312 Assets</div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold block">48 available listings</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Site Visits Scheduled</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">8 Today</div>
              <span className="mt-2 text-xs text-primary font-semibold block">3 completed this morning</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Active Pipeline</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">$1.77M</div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold block">across 84 deal stages</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Broker Commissions</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">$102,600</div>
              <span className="mt-2 text-xs text-ink-muted block">Q2 closed deals</span>
            </div>
          </div>

          <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-ink-primary">Real Estate Property Portfolio Summary</h2>
              <Link href="/properties" className="text-xs font-semibold text-emerald-600 hover:underline">
                View All Properties →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl border border-line bg-surface-subtle">
                <span className="text-xs text-ink-muted">Commercial Units</span>
                <div className="text-xl font-bold text-ink-primary mt-1">142 Listings</div>
              </div>
              <div className="p-4 rounded-xl border border-line bg-surface-subtle">
                <span className="text-xs text-ink-muted">Residential Complexes</span>
                <div className="text-xl font-bold text-ink-primary mt-1">118 Listings</div>
              </div>
              <div className="p-4 rounded-xl border border-line bg-surface-subtle">
                <span className="text-xs text-ink-muted">Land & Development Parcels</span>
                <div className="text-xl font-bold text-ink-primary mt-1">52 Listings</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          WORKSPACE 3: RETAIL & WHOLESALE DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.RETAIL_WHOLESALE && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Today&apos;s Store Sales</span>
              <div className="text-2xl font-bold text-blue-600 mt-1">$14,890.00</div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold block">+18% vs yesterday</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Total Active SKUs</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">2,420 Items</div>
              <span className="mt-2 text-xs text-primary font-semibold block">Barcode scanned inventory</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Low Stock Alerts</span>
              <div className="text-2xl font-bold text-rose-600 mt-1">3 Products</div>
              <span className="mt-2 text-xs text-rose-700 font-semibold block">Reorder threshold breached</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Warehouse Inventory Value</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">$482,000</div>
              <span className="mt-2 text-xs text-ink-muted block">Central warehouse depot</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-6 h-6 text-blue-600" />
              <div>
                <h3 className="text-sm font-bold text-blue-900">POS Checkout Register Ready</h3>
                <p className="text-xs text-blue-700">Station #01 is online and synced with barcode scanner hardware.</p>
              </div>
            </div>
            <Link href="/pos" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700">
              Open POS Terminal →
            </Link>
          </div>
        </div>
      )}

      {/* =========================================================================
          WORKSPACE 4: HEALTHCARE & CLINICS DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.HEALTHCARE && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Registered Patients</span>
              <div className="text-2xl font-bold text-sky-700 mt-1">3,840 Patients</div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold block">HIPAA Encrypted EHR</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Today&apos;s Appointments</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">24 Scheduled</div>
              <span className="mt-2 text-xs text-primary font-semibold block">18 completed consultations</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Doctors on Duty</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">12 Specialists</div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold block">Full clinic coverage</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Active Prescriptions (RX)</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">142 Digital RX</div>
              <span className="mt-2 text-xs text-ink-muted block">Pharmacy verified</span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          WORKSPACE 5: RESTAURANT & HOTEL DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.RESTAURANT_HOTEL && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Active Floor Tables</span>
              <div className="text-2xl font-bold text-amber-700 mt-1">18 / 24 Occupied</div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold block">75% floor capacity</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Hotel Room Occupancy</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">88% Occupied</div>
              <span className="mt-2 text-xs text-primary font-semibold block">34 of 38 suites booked</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Live Kitchen Orders</span>
              <div className="text-2xl font-bold text-rose-600 mt-1">6 Tickets</div>
              <span className="mt-2 text-xs text-rose-700 font-semibold block">Avg ticket prep: 11 mins</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Today&apos;s Revenue</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">$14,250</div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold block">Bistro & room service</span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          WORKSPACE 6: DIGITAL & SERVICE AGENCY DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.SERVICE_AGENCY && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Retainer MRR</span>
              <div className="text-2xl font-bold text-violet-700 mt-1">$84,000 / mo</div>
              <span className="mt-2 text-xs text-emerald-600 font-semibold block">Across 14 agency retainers</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Active Client Sprints</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">12 Projects</div>
              <span className="mt-2 text-xs text-primary font-semibold block">94% sprint on-time delivery</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Team Billable Utilization</span>
              <div className="text-2xl font-bold text-emerald-600 mt-1">92.4%</div>
              <span className="mt-2 text-xs text-emerald-700 font-semibold block">18 engineers & designers</span>
            </div>
            <div className="bg-surface-card p-5 rounded-2xl border border-line shadow-card">
              <span className="text-xs font-semibold uppercase text-ink-secondary">Outstanding Invoices</span>
              <div className="text-2xl font-bold text-ink-primary mt-1">$24,500</div>
              <span className="mt-2 text-xs text-amber-600 font-semibold block">Net 30 terms active</span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          WORKSPACE 7: GYM & FITNESS CLUB DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.GYM_FITNESS && <GymDashboard />}

      {/* =========================================================================
          WORKSPACE 8: APARTMENT & SOCIETY ERP DASHBOARD
         ========================================================================= */}
      {currentIndustry === IndustryType.APARTMENT_SOCIETY && <ApartmentDashboard />}
    </div>
  );
}
