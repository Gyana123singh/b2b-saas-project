'use client';

import React from 'react';
import Link from 'next/link';
import {
  Building2,
  ShoppingCart,
  Stethoscope,
  GraduationCap,
  UtensilsCrossed,
  Briefcase,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Dumbbell,
  Home,
} from 'lucide-react';
import { IndustryType } from '@businessos/shared';

const INDUSTRIES_DATA = [
  {
    type: IndustryType.REAL_ESTATE,
    href: '/industry/real-estate',
    title: 'Real Estate & Property Management',
    desc: 'Property listings, buyer/seller pipelines, site visit scheduling, commission management, and property documentation.',
    icon: Building2,
    accent: 'from-blue-600 to-cyan-600',
    metrics: '1,420 Properties Managed',
    features: ['Property Catalog', 'Site Visit Dispatcher', 'Broker Commission Splits', 'Escrow Documents'],
  },
  {
    type: IndustryType.RETAIL_WHOLESALE,
    href: '/industry/retail',
    title: 'Retail, Wholesale & POS Billing',
    desc: 'Point-of-Sale cash register, barcode tracking, multi-warehouse stock transfers, wholesale pricing tiers, and credit ledgers.',
    icon: ShoppingCart,
    accent: 'from-emerald-600 to-teal-600',
    metrics: '99.9% POS Uptime',
    features: ['Interactive POS Terminal', 'Barcode Engine', 'Stock Transfers', 'Wholesale Tiering'],
  },
  {
    type: IndustryType.HEALTHCARE,
    href: '/industry/healthcare',
    title: 'Healthcare & Clinical Management',
    desc: 'Patient electronic records, doctor appointments, digital prescription writer, and pharmacy inventory with HIPAA audit trails.',
    icon: Stethoscope,
    accent: 'from-rose-600 to-pink-600',
    metrics: 'Audited & Compliant',
    features: ['Doctor Schedules', 'Patient EHR Records', 'Digital Prescription Writer', 'Pharmacy Stock'],
  },
  {
    type: IndustryType.EDUCATION,
    href: '/industry/education',
    title: 'School Management (K-12)',
    desc: 'K-12 batch scheduling, student admissions, school transport GPS, fee collection, and dynamic report cards.',
    icon: GraduationCap,
    accent: 'from-indigo-600 to-violet-600',
    metrics: '1,480 School Students',
    features: ['Batch Timetables', 'Student Admissions', 'Fee Collection Ledger', 'Report Card Builder'],
  },
  {
    type: IndustryType.RESIDENTIAL_COLLEGE,
    href: '/industry/residential-college',
    title: 'Residential College ERP & Campus Management',
    desc: 'Hostel blocks, bed allocations, morning/evening/night roll call, Parent → Warden QR gate pass workflow, mess menu & gate watchman console.',
    icon: Building2,
    accent: 'from-teal-600 to-emerald-700',
    metrics: '500 College Scholars • 4 Hostels',
    features: ['Warden Command Center', 'QR Gate Pass Workflow', 'Gate Watchman & Visitors', 'Mess & Hostel Complaints'],
  },
  {
    type: IndustryType.RESTAURANT_HOTEL,
    href: '/industry/restaurant',
    title: 'Restaurant & Hospitality Suite',
    desc: 'Visual table floor plan, Kitchen Display System (KDS), menu engineering, hotel room booking engine, and guest reservations.',
    icon: UtensilsCrossed,
    accent: 'from-violet-600 to-purple-600',
    metrics: 'Real-Time KDS',
    features: ['Visual Floor Plan', 'Kitchen Display System', 'Hotel Room Bookings', 'Guest Ledger'],
  },
  {
    type: IndustryType.SERVICE_AGENCY,
    href: '/industry/agency',
    title: 'Digital & Professional Services Agency',
    desc: 'Client retainers, employee billable timesheets, project deliverables, campaign management, and branded client portals.',
    icon: Briefcase,
    accent: 'from-blue-700 to-indigo-800',
    metrics: 'Retainer Burn Tracking',
    features: ['Retainer Management', 'Timesheet Tracker', 'Campaign Pipelines', 'Milestone Invoicing'],
  },
  {
    type: IndustryType.GYM_FITNESS,
    href: '/gym-members',
    title: 'Gym & Fitness Club Suite',
    desc: '24/7 QR turnstile check-ins, membership plans & freeze management, group class waitlists, personal trainer booking, body metrics & PRs.',
    icon: Dumbbell,
    accent: 'from-rose-600 to-red-700',
    metrics: '24/7 QR Access + PT + WODs',
    features: ['24/7 QR Gate Access', 'Freeze & Auto-Renewals', 'Class Waitlists & PT', 'Body Metrics & PRs'],
  },
  {
    type: IndustryType.APARTMENT_SOCIETY,
    href: '/apt-units',
    title: 'Apartment & Residential Society ERP',
    desc: 'MyGate + ADDA-grade visitor OTP gate, daily help & guard patrols, RWA maintenance billing, helpdesk SLAs, clubhouse booking, parking & polls.',
    icon: Home,
    accent: 'from-sky-600 to-blue-700',
    metrics: '480 Flats • OTP Gate + RWA',
    features: ['Visitor OTP & Delivery Gate', 'RWA Maintenance Billing', 'Helpdesk SLAs & Amenities', 'Parking, EV & Polls'],
  },
];

export default function IndustryHubPage() {
  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl border border-slate-800">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-500/20 border border-blue-400/30 rounded-full text-xs font-semibold text-blue-300 mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Configurable Industry Engines</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
            Industry-Specific Workspaces
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            BusinessOS eliminates the need for separate software stacks. Switch between pre-configured industry templates or operate cross-industry operations under one roof with full data isolation.
          </p>
        </div>
      </div>

      {/* Industry Suites Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {INDUSTRIES_DATA.map((ind) => {
          const Icon = ind.icon;
          return (
            <div
              key={ind.type}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${ind.accent} text-white flex items-center justify-center shadow-md`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                    {ind.metrics}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition mb-2">
                  {ind.title}
                </h3>
                <p className="text-xs text-slate-500 mb-5 leading-relaxed">{ind.desc}</p>

                <div className="space-y-2 mb-6">
                  {ind.features.map((f) => (
                    <div key={f} className="flex items-center space-x-2 text-xs font-medium text-slate-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href={ind.href}
                className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold transition shadow-sm"
              >
                <span>Launch {ind.title.split('&')[0]} Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
