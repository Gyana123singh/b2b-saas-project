'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Layers,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { COMPANY_INFO } from '@/data/platform-data';
import { Badge } from '@/components/ui/Primitives';
import { MagneticButton, Reveal } from '@/components/ui/MotionPrimitives';
import { useSmoothScroll } from '@/components/layout/SmoothScrollProvider';

const WORKSPACE_MODES = [
  {
    id: 'unified-saas',
    label: 'Unified SaaS',
    icon: Layers,
    webTitle: 'BusinessOS Control Plane',
    webUrl: 'app.barinatech.online/dashboard',
    webStats: [
      { label: 'Active Verticals', value: '7 + Custom' },
      { label: 'Web + Mobile Sync', value: 'Real-Time' },
    ],
    webFeed: [
      { title: 'School & Residential College ERP', tag: '1,480 Scholars • Active' },
      { title: 'PagarBook Attendance & Payroll', tag: 'Biometric Synced' },
      { title: 'White-Label Custom Domain', tag: 'SSL + CORS Verified' },
    ],
    mobileTitle: 'Expo Mobile Suite',
    mobileBadge: 'iOS & Android',
    mobileCards: [
      { title: 'QR Gate Pass #894', meta: 'Warden Approved • 21:05' },
      { title: 'Live Bus Route #04', meta: 'Chandrashekharpur • 4 min' },
      { title: 'Instant Fee Receipt', meta: '₹18,500 Paid via UPI' },
    ],
  },
  {
    id: 'web-apps',
    label: 'Website & Web Apps',
    icon: Globe,
    webTitle: 'Custom Next.js 15 Web Studio',
    webUrl: 'portal.barinatech.online',
    webStats: [
      { label: 'Next.js App Routes', value: '124+ Pages' },
      { label: 'Tenant Isolation', value: 'JWT + Mongo' },
    ],
    webFeed: [
      { title: 'Admissions & Corporate Websites', tag: '99 Lighthouse SEO' },
      { title: 'WYSIWYG Report Card Studio', tag: 'QR PDF Export' },
      { title: 'Bursar Fee & Shift Recon', tag: 'Zero Discrepancy' },
    ],
    mobileTitle: 'Responsive Web + PWA',
    mobileBadge: 'Mobile-First',
    mobileCards: [
      { title: 'Executive KPI Cockpit', meta: 'MRR / ARR Live Charts' },
      { title: 'Online Admission Wizard', meta: 'Document Upload + Pay' },
      { title: 'No-Code Field Builder', meta: '14 Dynamic Types' },
    ],
  },
  {
    id: 'mobile-apps',
    label: 'Mobile Apps',
    icon: Smartphone,
    webTitle: 'Mobile Fleet & API Gateway',
    webUrl: 'api.barinatech.online/v1',
    webStats: [
      { label: 'Expo SDK 58 Modules', value: '178 Files' },
      { label: 'Role Portals', value: '7 Dedicated' },
    ],
    webFeed: [
      { title: 'Teacher, Parent & Student Apps', tag: '105 Routes Verified' },
      { title: 'Retail POS & Barcode Terminal', tag: 'Thermal Print Ready' },
      { title: 'Kitchen Display System (KDS)', tag: '1s Live Timers' },
    ],
    mobileTitle: 'BarinaTech Native App',
    mobileBadge: '60fps Reanimated',
    mobileCards: [
      { title: 'Staff Punch-In Verified', meta: 'Biometric • 09:00 AM' },
      { title: 'Parent Multi-Child Switch', meta: 'Grade 10-A & Grade 6-B' },
      { title: 'Doctor OPD Queue', meta: '14 Patients Waiting' },
    ],
  },
];

export function HeroSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const { scrollTo } = useSmoothScroll();
  const active = WORKSPACE_MODES[activeIdx];

  return (
    <section className="relative pt-28 pb-20 lg:pt-36 lg:pb-24 overflow-hidden bg-[#F8FAFF] bg-grid-pattern-light bg-grid-48">
      {/* Ambient Brand Mesh Glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-[420px] w-[520px] rounded-full bg-[#0088FF]/14 blur-[110px]" />
      <div className="pointer-events-none absolute top-24 -right-24 h-[440px] w-[520px] rounded-full bg-[#6D28D9]/12 blur-[120px]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Editorial Pitch */}
          <div className="lg:col-span-6 space-y-6">
            <Reveal delay={0.04}>
              <Badge tone="brand" pulse>
                {COMPANY_INFO.brandSubtitle} • {COMPANY_INFO.domain}
              </Badge>
            </Reveal>

            <Reveal delay={0.1}>
              <h1 className="text-4xl sm:text-5xl xl:text-[3.7rem] font-extrabold tracking-[-0.035em] text-brand-navy leading-[1.06]">
                Software Craftsmanship.{' '}
                <span className="text-gradient-brand">
                  Websites, Mobile Apps &amp; One Unified SaaS.
                </span>
              </h1>
            </Reveal>

            <Reveal delay={0.16}>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                <strong className="text-brand-navy">{COMPANY_INFO.name}</strong> is a full-cycle IT
                &amp; SaaS engineering studio in Bhubaneswar, Odisha. We build bespoke{' '}
                <strong className="text-brand-navy">website applications</strong>, native-grade{' '}
                <strong className="text-brand-navy">iOS &amp; Android mobile apps</strong>, and our
                flagship <strong className="text-[#2255EE]">{COMPANY_INFO.productName}</strong>{' '}
                unified SaaS platform for ambitious organizations.
              </p>
            </Reveal>

            <Reveal delay={0.22}>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
                <MagneticButton>
                  <Link
                    href="/contact"
                    onClick={(e) => {
                      const el = document.querySelector('#contact');
                      if (el) {
                        e.preventDefault();
                        scrollTo('#contact');
                      }
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-brand px-7 py-4 text-sm sm:text-base font-semibold text-white shadow-[0_14px_34px_-10px_rgba(34,85,238,0.55)] hover:brightness-110 transition"
                  >
                    <span>Launch Your Project</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </MagneticButton>

                <Link
                  href="/services"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-4 text-sm sm:text-base font-semibold text-brand-navy shadow-sm hover:border-[#2255EE] hover:text-[#2255EE] transition"
                >
                  <Sparkles className="w-4 h-4 text-[#6D28D9]" />
                  <span>Explore Services</span>
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.28}>
              <div className="pt-3 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-medium text-slate-600">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#0088FF] shrink-0" />
                  <span>124+ Web App Routes</span>
                </div>
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#6D28D9] shrink-0" />
                  <span>178 Mobile Source Files</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Bhubaneswar, Odisha</span>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Right Layered Dual-Device Showcase (Web Browser + Floating Mobile Frame) */}
          <div className="lg:col-span-6">
            <Reveal delay={0.2}>
              <div className="relative pb-10 sm:pb-8 sm:pr-10">
                {/* Interactive Mode Switcher Pill */}
                <div className="flex flex-wrap items-center gap-1.5 mb-4 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm w-fit">
                  {WORKSPACE_MODES.map((mode, idx) => {
                    const Icon = mode.icon;
                    const isActive = idx === activeIdx;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                          isActive ? 'text-white' : 'text-slate-600 hover:text-brand-navy'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="hero-device-mode"
                            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                            className="absolute inset-0 rounded-xl bg-gradient-brand shadow-sm"
                          />
                        )}
                        <Icon className="relative z-10 w-3.5 h-3.5" />
                        <span className="relative z-10">{mode.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Web Application Window */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28 }}
                    className="relative"
                  >
                    <div className="rounded-3xl border border-[#2255EE]/30 bg-brand-navy text-white shadow-[0_32px_80px_-24px_rgba(6,19,43,0.6)] overflow-hidden">
                      {/* Browser Header */}
                      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#040C1E]">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                        </div>
                        <span className="font-mono text-[11px] text-sky-200/80">
                          {active.webUrl}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-300">
                          <ShieldCheck className="w-3 h-3" />
                          TLS
                        </span>
                      </div>

                      {/* Browser Body */}
                      <div className="p-5 sm:p-6 space-y-4 sm:pr-28">
                        <div>
                          <p className="text-[11px] font-mono uppercase tracking-wider text-sky-300">
                            Web Cloud Workspace
                          </p>
                          <h3 className="text-lg font-bold text-white mt-0.5">
                            {active.webTitle}
                          </h3>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          {active.webStats.map((st) => (
                            <div
                              key={st.label}
                              className="rounded-xl bg-[#0B1B3B] border border-white/10 p-3"
                            >
                              <p className="text-[11px] text-slate-300">{st.label}</p>
                              <p className="text-base font-extrabold text-white mt-0.5">
                                {st.value}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2">
                          {active.webFeed.map((item) => (
                            <div
                              key={item.title}
                              className="flex items-center justify-between gap-2 rounded-xl bg-[#040C1E]/75 border border-white/10 px-3.5 py-2.5"
                            >
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#0088FF] shrink-0" />
                                <span className="text-xs font-semibold text-white">
                                  {item.title}
                                </span>
                              </div>
                              <span className="font-mono text-[10px] text-sky-300 shrink-0">
                                {item.tag}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Floating Mobile App Device Frame */}
                    <motion.div
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                      className="mt-4 sm:mt-0 sm:absolute sm:-bottom-6 sm:right-0 sm:w-[235px] rounded-[28px] border-[4px] border-slate-800 bg-[#040C1E] text-white p-3.5 shadow-[0_24px_60px_-15px_rgba(6,19,43,0.75)]"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pb-2 mb-2.5 border-b border-white/10">
                        <span>9:41</span>
                        <span className="w-10 h-1 rounded-full bg-slate-700" />
                        <Wifi className="w-3 h-3 text-[#0088FF]" />
                      </div>

                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="text-[10px] text-sky-300 font-mono">MOBILE APP</p>
                          <p className="text-xs font-bold text-white">{active.mobileTitle}</p>
                        </div>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-gradient-brand text-white">
                          {active.mobileBadge}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {active.mobileCards.map((card) => (
                          <div
                            key={card.title}
                            className="rounded-xl bg-[#0B1B3B] border border-white/10 p-2.5"
                          >
                            <p className="text-[11px] font-semibold text-white leading-tight">
                              {card.title}
                            </p>
                            <p className="text-[10px] text-sky-200/80 mt-0.5">{card.meta}</p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
