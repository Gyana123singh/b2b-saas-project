'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Building2,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  Calendar,
  CreditCard,
  FileText,
  Clock,
  Download,
  CheckCircle2,
  Award,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { IndustryType } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { getContrastTextColor, hexToRgba, resolveTenantBranding } from '@/lib/white-label';
import { CustomVisibleFieldsBar } from '@/components/branding/CustomVisibleFieldsBar';

export default function ExternalPortalPage() {
  const { activeTenant } = useAuthStore();
  const currentIndustry = (activeTenant?.industry as IndustryType) || IndustryType.EDUCATION;
  const industryDef = INDUSTRY_REGISTRY[currentIndustry] || INDUSTRY_REGISTRY[IndustryType.EDUCATION];
  const branding = resolveTenantBranding(activeTenant);
  const accent = branding.enabled ? branding.primaryColor : industryDef.accentColor;
  const fg = getContrastTextColor(accent);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* White-Label Client Portal Header */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div
            style={{ backgroundColor: accent, color: fg }}
            className="w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-lg shrink-0 overflow-hidden shadow-sm"
          >
            {branding.enabled && branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.appName} className="w-full h-full object-cover" />
            ) : (
              (branding.enabled ? branding.appName : industryDef.demoTenant.name).slice(0, 1).toUpperCase()
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-ink-primary">
                {branding.enabled
                  ? branding.welcomeHeadline
                  : currentIndustry === IndustryType.EDUCATION
                  ? 'School Student Self-Service Portal'
                  : currentIndustry === IndustryType.RESIDENTIAL_COLLEGE
                  ? 'Residential Hosteller & Parent Portal'
                  : currentIndustry === IndustryType.HEALTHCARE
                  ? 'Patient Health & Records Portal'
                  : currentIndustry === IndustryType.REAL_ESTATE
                  ? 'Buyer & Tenant Portal'
                  : currentIndustry === IndustryType.RETAIL_WHOLESALE
                  ? 'Customer Orders & Loyalty Portal'
                  : currentIndustry === IndustryType.RESTAURANT_HOTEL
                  ? 'Guest Reservation & Booking Portal'
                  : currentIndustry === IndustryType.GYM_FITNESS
                  ? 'Member Fitness, QR Pass & Class Portal'
                  : currentIndustry === IndustryType.APARTMENT_SOCIETY
                  ? 'Resident Gate, Maintenance & Society Portal'
                  : 'Client Project & Invoicing Portal'}
              </h1>
              <span
                style={{ backgroundColor: hexToRgba(accent, 0.14), color: accent }}
                className="px-2.5 py-0.5 rounded-full text-xs font-bold"
              >
                {branding.enabled ? `${branding.terminology.customerLabel} Portal` : 'External Access'}
              </span>
              {branding.enabled && branding.customDomain && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-100 text-slate-600 border border-slate-200">
                  https://{branding.customDomain}
                </span>
              )}
            </div>
            <p className="text-sm text-ink-secondary">
              {branding.enabled
                ? branding.welcomeDescription
                : `Verified self-service portal provided by ${activeTenant?.name || industryDef.demoTenant.name}.`}
            </p>
            <CustomVisibleFieldsBar scope="portal" tenant={activeTenant} compact className="mt-2" />
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <Link
            href="/dashboard"
            style={{ color: accent }}
            className="text-xs font-semibold hover:underline"
          >
            ← Return to {branding.enabled ? branding.terminology.workspaceLabel : 'Business Workspace'}
          </Link>
          <Link
            href="/settings"
            className="text-[11px] text-ink-muted hover:text-ink-primary"
          >
            Customize Branding & Domain
          </Link>
        </div>
      </div>

      {/* =========================================================================
          PORTAL 1: EDUCATION - STUDENT PORTAL
         ========================================================================= */}
      {currentIndustry === IndustryType.EDUCATION && (
        <div className="space-y-6">
          <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h2 className="text-base font-bold text-ink-primary">Student Profile: Aria Montgomery</h2>
                <span className="text-xs text-ink-muted">Roll No: 2026-ENG-042 • Batch 2026-A (Morning)</span>
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                Active Student
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl border border-line bg-surface-subtle">
                <span className="text-xs text-ink-muted">Cumulative GPA</span>
                <div className="text-xl font-bold text-ink-primary mt-1">3.92 / 4.0</div>
                <span className="text-[11px] text-emerald-600 font-semibold">Grade: A+</span>
              </div>
              <div className="p-4 rounded-xl border border-line bg-surface-subtle">
                <span className="text-xs text-ink-muted">Attendance Rate</span>
                <div className="text-xl font-bold text-ink-primary mt-1">96.5%</div>
                <span className="text-[11px] text-emerald-600 font-semibold">Good Standing</span>
              </div>
              <div className="p-4 rounded-xl border border-line bg-surface-subtle">
                <span className="text-xs text-ink-muted">Fee Balance</span>
                <div className="text-xl font-bold text-ink-primary mt-1">$0.00</div>
                <span className="text-[11px] text-emerald-600 font-semibold">Paid in Full</span>
              </div>
            </div>

            <div className="pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-2">My Enrolled Courses</h3>
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl border border-line flex items-center justify-between">
                  <div>
                    <span className="font-bold text-ink-primary block">Neural Networks & Deep Learning (CS-401)</span>
                    <span className="text-[11px] text-ink-muted">Prof. Margaret Sterling • Lecture Hall 101</span>
                  </div>
                  <button className="px-3 py-1 bg-surface-subtle border border-line rounded-lg font-semibold text-primary">
                    Download Syllabus
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          PORTAL 2: HEALTHCARE - PATIENT PORTAL
         ========================================================================= */}
      {currentIndustry === IndustryType.HEALTHCARE && (
        <div className="space-y-6">
          <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h2 className="text-base font-bold text-ink-primary">Patient Portal: Eleanor Vance</h2>
                <span className="text-xs text-ink-muted">MRN: MRN-99201 • DOB: 1988-04-12</span>
              </div>
              <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> HIPAA Verified
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-line space-y-2">
                <span className="font-bold text-ink-secondary uppercase tracking-wider text-[10px]">Upcoming Appointment</span>
                <div className="text-sm font-bold text-ink-primary">Follow-up with Dr. Sarah Smith</div>
                <div className="text-ink-muted">June 22, 2026 at 10:00 AM • Clinical Suite 204</div>
                <button className="mt-2 px-3 py-1 bg-sky-600 text-white rounded-lg font-semibold">Reschedule</button>
              </div>

              <div className="p-4 rounded-xl border border-line space-y-2">
                <span className="font-bold text-ink-secondary uppercase tracking-wider text-[10px]">Active Prescription</span>
                <div className="text-sm font-bold text-ink-primary">Lisinopril 10mg Tablets</div>
                <div className="text-ink-muted">Refills Left: 3 • Prescribed by Dr. Smith</div>
                <button className="mt-2 px-3 py-1 border border-line rounded-lg font-semibold text-sky-700">Request Pharmacy Refill</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          PORTAL 3: REAL ESTATE - BUYER/TENANT PORTAL
         ========================================================================= */}
      {currentIndustry === IndustryType.REAL_ESTATE && (
        <div className="space-y-6">
          <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h2 className="text-base font-bold text-ink-primary">Commercial Tenant Portal: Vance Refrigeration</h2>
                <span className="text-xs text-ink-muted">Primary Contact: Marcus Vance (CFO)</span>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Lease Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-line space-y-2">
                <span className="font-bold text-ink-secondary uppercase tracking-wider text-[10px]">Leased Property</span>
                <div className="text-sm font-bold text-ink-primary">Logistics Hub 4 Industrial Depot</div>
                <div className="text-ink-muted">4,500 sq ft Cold Storage • Lease Term: 5 Years</div>
                <button className="mt-2 px-3 py-1 border border-line rounded-lg font-semibold text-emerald-700">
                  Download Executed Lease PDF
                </button>
              </div>

              <div className="p-4 rounded-xl border border-line space-y-2">
                <span className="font-bold text-ink-secondary uppercase tracking-wider text-[10px]">Scheduled Field Tour</span>
                <div className="text-sm font-bold text-ink-primary">Dock Handover Inspection</div>
                <div className="text-ink-muted">Today at 10:00 AM • Escort Broker: Alex Chen</div>
                <button className="mt-2 px-3 py-1 bg-emerald-600 text-white rounded-lg font-semibold">
                  Confirm Tour
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RESIDENTIAL COLLEGE HOSTELLER PORTAL */}
      {currentIndustry === IndustryType.RESIDENTIAL_COLLEGE && (
        <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <h2 className="text-base font-bold text-ink-primary">Hosteller Profile: Aarav Sharma (SCI-24-001)</h2>
              <span className="text-xs text-ink-muted">Vivekananda Hostel • Room 101 • 1st Year Science - A</span>
            </div>
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
              Inside Campus
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/student-portal" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold">
              Open Hosteller QR Gate Pass Portal
            </Link>
            <Link href="/parent-portal" className="px-4 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-bold text-ink-primary">
              Open Parent Outing Approval Portal
            </Link>
          </div>
        </div>
      )}

      {/* Gym Member Fitness Portal */}
      {currentIndustry === IndustryType.GYM_FITNESS && (
        <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div>
              <h2 className="text-base font-bold text-ink-primary">
                IronCore Digital Member Pass &amp; Performance Hub
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                24/7 QR Turnstile Pass: <span className="font-mono font-bold text-rose-600">QR-IC-1001</span> • IronCore Annual VIP + Sauna
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              19-Day Streak • Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-surface-subtle border border-line">
              <p className="text-ink-muted">PT Credits Remaining</p>
              <p className="text-lg font-extrabold text-ink-primary mt-1">8 Sessions</p>
              <p className="text-ink-secondary mt-0.5">Coach Rhea Nair</p>
            </div>
            <div className="p-4 rounded-xl bg-surface-subtle border border-line">
              <p className="text-ink-muted">Latest Body Check-In</p>
              <p className="text-lg font-extrabold text-ink-primary mt-1">59.8 kg • 21.2% BF</p>
              <p className="text-emerald-600 font-semibold mt-0.5">BMI 22.0 • Smart Locker L-14</p>
            </div>
            <div className="p-4 rounded-xl bg-surface-subtle border border-line">
              <p className="text-ink-muted">Top Strength PRs</p>
              <p className="text-lg font-extrabold text-ink-primary mt-1">Deadlift 105 kg × 3</p>
              <p className="text-ink-secondary mt-0.5">Back Squat 85 kg × 5</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/gym-classes"
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
            >
              Book Group Classes
            </Link>
            <Link
              href="/gym-workouts"
              className="px-4 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-bold text-ink-primary"
            >
              View Today&apos;s WOD &amp; PRs
            </Link>
          </div>
        </div>
      )}

      {/* Apartment & Society Resident Portal */}
      {currentIndustry === IndustryType.APARTMENT_SOCIETY && (
        <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div>
              <h2 className="text-base font-bold text-ink-primary">
                Skyline Crest Resident Hub — Flat A-402 (Tower A)
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Intercom #1402 • Parking B1-A402 • Vehicle OD-02-BZ-4402
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              RWA Dues Paid • Dec 2026
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-surface-subtle border border-line">
              <p className="text-ink-muted">Daily Help Inside</p>
              <p className="text-lg font-extrabold text-ink-primary mt-1">Laxmi Devi &amp; Sunita</p>
              <p className="text-emerald-600 font-semibold mt-0.5">Police Verified • Checked In</p>
            </div>
            <div className="p-4 rounded-xl bg-surface-subtle border border-line">
              <p className="text-ink-muted">Upcoming Clubhouse Booking</p>
              <p className="text-lg font-extrabold text-ink-primary mt-1">Banquet Hall</p>
              <p className="text-ink-secondary mt-0.5">2026-12-20 • 6:00 PM - 10:00 PM</p>
            </div>
            <div className="p-4 rounded-xl bg-surface-subtle border border-line">
              <p className="text-ink-muted">Open Society Poll</p>
              <p className="text-lg font-extrabold text-ink-primary mt-1">EV Fast Chargers (B2)</p>
              <p className="text-sky-600 font-semibold mt-0.5">Cast your flat vote</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/apt-gate" className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold">
              Pre-Approve Guest / Delivery
            </Link>
            <Link href="/apt-helpdesk" className="px-4 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-bold text-ink-primary">
              Raise Helpdesk Ticket
            </Link>
            <Link href="/apt-amenities" className="px-4 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-bold text-ink-primary">
              Book Clubhouse / Court
            </Link>
            <Link href="/apt-community" className="px-4 py-2 rounded-xl border border-line bg-surface-subtle text-xs font-bold text-ink-primary">
              Notices &amp; RWA Polls
            </Link>
          </div>
        </div>
      )}

      {/* Fallback for other industries */}
      {(currentIndustry === IndustryType.RETAIL_WHOLESALE ||
        currentIndustry === IndustryType.RESTAURANT_HOTEL ||
        currentIndustry === IndustryType.SERVICE_AGENCY) && (
        <div className="bg-surface-card p-6 rounded-2xl border border-line shadow-card space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-base font-bold text-ink-primary">{industryDef.name} Client Portal</h2>
            <span className="text-xs font-bold text-primary bg-primary-soft px-2.5 py-0.5 rounded-full">Verified Account</span>
          </div>
          <p className="text-xs text-ink-secondary">
            View orders, invoices, service contracts, and schedule appointments directly with{' '}
            {branding.enabled ? branding.appName : activeTenant?.name || industryDef.demoTenant.name}.
          </p>
        </div>
      )}

      {/* White-Label Branded Portal Footer */}
      <div className="pt-4 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
        <div className="space-y-0.5 text-center sm:text-left">
          <div>{branding.footerText}</div>
          {branding.addressSummary && (
            <div className="text-[11px] text-ink-secondary">{branding.addressSummary}</div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span>Support: {branding.supportEmail}</span>
          {branding.supportPhone && <span>• {branding.supportPhone}</span>}
          {!branding.hidePlatformBadge && (
            <span className="text-[10px] text-slate-400">Powered by Barina</span>
          )}
        </div>
      </div>
    </div>
  );
}
