'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  ClipboardList,
  CreditCard,
  FileCheck,
  GraduationCap,
  Sliders,
  UserPlus,
} from 'lucide-react';
import { formatINR } from '@/store/campus-store';
import { useCollegeAdmissionsStore } from '@/store/college-admissions-store';
import { SessionsPortalConfigView, EnquiriesFollowUpsView } from '@/components/college-admissions/SessionsEnquiriesView';
import StudentApplicationWizard from '@/components/college-admissions/StudentApplicationWizard';
import DynamicFormBuilder from '@/components/college-admissions/DynamicFormBuilder';
import { ApplicationsListingAndDetails, DocumentVerificationView } from '@/components/college-admissions/ApplicationsVerificationView';
import { EligibilityExamsMeritOffersView, PaymentsScholarshipsConfirmationView } from '@/components/college-admissions/SelectionOffersPaymentsView';
import { AdmissionAnalyticsReportsView, CommunicationAuditPermissionsView } from '@/components/college-admissions/AnalyticsGovernanceView';

type TabId =
  | 'dashboard'
  | 'sessions'
  | 'enquiries'
  | 'apply'
  | 'form-builder'
  | 'applications'
  | 'verification'
  | 'selection'
  | 'payments'
  | 'governance';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Admission Dashboard & Stats', icon: BarChart3 },
  { id: 'sessions', label: 'Sessions & Portal Config', icon: Calendar },
  { id: 'enquiries', label: 'Enquiries & Follow-ups', icon: UserPlus },
  { id: 'apply', label: '8-Step Application Form', icon: ClipboardList },
  { id: 'form-builder', label: 'Dynamic Form Builder', icon: Sliders },
  { id: 'applications', label: 'Applications Listing', icon: GraduationCap },
  { id: 'verification', label: 'Document Verification', icon: FileCheck },
  { id: 'selection', label: 'Eligibility, Exams, Merit & Offers', icon: Award },
  { id: 'payments', label: 'Payments, Scholarships & Confirm', icon: CreditCard },
  { id: 'governance', label: 'Comms, RBAC & Audit Logs', icon: Activity },
];

function CollegeAdmissionsSuiteInner() {
  const searchParams = useSearchParams();
  const qTab = searchParams.get('tab') as TabId | null;
  const [activeTab, setActiveTab] = useState<TabId>(qTab ?? 'dashboard');

  const { applications, enquiries, payments, sessions, seatMatrix } = useCollegeAdmissionsStore();

  useEffect(() => {
    if (qTab && TABS.some((t) => t.id === qTab)) {
      setActiveTab(qTab);
    }
  }, [qTab]);

  const totalCollected = payments
    .filter((p) => p.status === 'SUCCESSFUL')
    .reduce((acc, p) => acc + p.paidINR, 0);
  const confirmedCount = applications.filter((a) => a.status === 'CONFIRMED').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* HEADER */}
      <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 text-white rounded-3xl p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/25 text-teal-100 border border-teal-400/30">
              CAMPUS OS • +2 ADMISSIONS ERP
            </span>
            <span className="text-xs text-teal-200">
              Active Session: {sessions.find((s) => s.status === 'ACTIVE')?.name ?? '2026-27'}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold mt-1">
            Residential College Admissions & Enrollment Suite
          </h1>
          <p className="text-xs text-teal-100/90 mt-0.5">
            Enquiries → Configurable 8-Step Application → Document Verification → Merit/Offer → INR Fee Payment → Student ID & Hostel Allocation
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0 text-xs">
          <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15">
            <div className="text-teal-200 text-[10px]">Applications</div>
            <div className="font-bold text-base">{applications.length}</div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15">
            <div className="text-teal-200 text-[10px]">Confirmed</div>
            <div className="font-bold text-base">{confirmedCount}</div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15">
            <div className="text-teal-200 text-[10px]">Collected INR</div>
            <div className="font-bold text-base">{formatINR(totalCollected)}</div>
          </div>
        </div>
      </div>

      {/* TAB NAV */}
      <div className="flex flex-wrap gap-1.5 bg-surface-card border border-line rounded-2xl p-2 shadow-card">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                active
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB BODY */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
              <div className="text-ink-muted font-bold">Total Enquiries</div>
              <div className="text-2xl font-extrabold text-ink-primary mt-1">{enquiries.length}</div>
              <div className="text-teal-700 mt-1 font-semibold">
                {enquiries.filter((e) => e.priority === 'HIGH').length} High priority follow-ups
              </div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
              <div className="text-ink-muted font-bold">Pending Document Checks</div>
              <div className="text-2xl font-extrabold text-amber-600 mt-1">
                {applications.filter((a) => a.documents.some((d) => d.mandatory && d.status !== 'VERIFIED')).length}
              </div>
              <div className="text-ink-muted mt-1">Applications needing verification</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
              <div className="text-ink-muted font-bold">Seat Matrix Occupancy</div>
              <div className="text-2xl font-extrabold text-ink-primary mt-1">
                {seatMatrix.reduce((a, m) => a + m.filledSeats, 0)} / {seatMatrix.reduce((a, m) => a + m.totalSeats, 0)}
              </div>
              <div className="text-emerald-700 mt-1 font-semibold">Across Science, Commerce, Arts</div>
            </div>
            <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card">
              <div className="text-ink-muted font-bold">Ready for Final Confirmation</div>
              <div className="text-2xl font-extrabold text-teal-700 mt-1">
                {applications.filter((a) => a.status === 'OFFER_ACCEPTED').length}
              </div>
              <div className="text-ink-muted mt-1">Awaiting Student ID + Hostel allotment</div>
            </div>
          </div>
          <AdmissionAnalyticsReportsView />
        </div>
      )}

      {activeTab === 'sessions' && <SessionsPortalConfigView />}
      {activeTab === 'enquiries' && (
        <EnquiriesFollowUpsView onConverted={() => setActiveTab('applications')} />
      )}
      {activeTab === 'apply' && (
        <StudentApplicationWizard onSubmitted={() => setActiveTab('applications')} />
      )}
      {activeTab === 'form-builder' && <DynamicFormBuilder />}
      {activeTab === 'applications' && <ApplicationsListingAndDetails />}
      {activeTab === 'verification' && <DocumentVerificationView />}
      {activeTab === 'selection' && <EligibilityExamsMeritOffersView />}
      {activeTab === 'payments' && <PaymentsScholarshipsConfirmationView />}
      {activeTab === 'governance' && <CommunicationAuditPermissionsView />}
    </div>
  );
}

export default function CollegeAdmissionsSuitePage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-slate-500">Loading admissions workspace...</div>}>
      <CollegeAdmissionsSuiteInner />
    </Suspense>
  );
}
