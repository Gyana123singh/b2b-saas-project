'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Award, Building2, Code2, MapPin, ShieldCheck } from 'lucide-react';
import { ABOUT_VALUES, AUDITED_STATS, COMPANY_INFO } from '@/data/platform-data';
import { SectionHeader } from '@/components/ui/Primitives';
import { Reveal, SpotlightCard, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';

const VALUE_ICONS = [ShieldCheck, Code2, MapPin];

export function AboutSection({ compact = false }: { compact?: boolean }) {
  return (
    <section
      id="about"
      className="relative py-24 lg:py-32 bg-white border-t border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="About BarinaTech"
          title="Built in Bhubaneswar."
          highlight="Engineered for Enterprise Scale."
          description="BarinaTech is a software, SaaS, and digital solutions engineering studio uniting full-stack web craftsmanship, native mobile apps, and multi-tenant ERP architecture."
          tone="violet"
          theme="light"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-12">
          {/* Mission & Studio Card */}
          <Reveal className="lg:col-span-7">
            <SpotlightCard className="p-8 sm:p-10 h-full flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#2255EE]">
                  <Building2 className="w-4 h-4" />
                  <span>Who We Are • {COMPANY_INFO.domain}</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-brand-navy leading-tight">
                  One Engineering Partner for Websites, Mobile Apps &amp; Unified SaaS Platforms.
                </h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Organizations shouldn&apos;t have to coordinate separate vendors for their public
                  website, iOS/Android mobile apps, and internal ERP. From our engineering hub in{' '}
                  <strong className="text-brand-navy">
                    Niladri Vihar, Chandrashekharpur, Bhubaneswar, Odisha
                  </strong>
                  , BarinaTech builds cohesive software products grounded in strict TypeScript
                  contracts, real-time cloud infrastructure, and human-friendly design.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-200/80">
                {AUDITED_STATS.map((stat) => (
                  <div key={stat.label} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="text-xl font-extrabold text-brand-navy">
                      {stat.value}
                      {stat.suffix}
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </Reveal>

          {/* Brand Card + HQ Details */}
          <Reveal delay={0.1} className="lg:col-span-5">
            <div className="rounded-3xl bg-brand-navy text-white p-8 h-full flex flex-col justify-between shadow-xl border border-[#2255EE]/30 space-y-6">
              <div className="space-y-5">
                <div className="inline-block rounded-2xl bg-white px-4 py-2.5">
                  <div className="relative h-12 w-44">
                    <Image
                      src={COMPANY_INFO.logoPath}
                      alt="BarinaTech Official Logo"
                      fill
                      sizes="176px"
                      className="object-contain object-left"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs font-mono text-sky-300">
                    <Award className="w-4 h-4" />
                    <span>Software • SaaS • Digital Solutions</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Whether launching a school or residential college ERP, a healthcare clinic
                    portal, retail POS, or a custom consumer mobile app, our team delivers end-to-end
                    architecture and dedicated support.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#040C1E]/75 border border-white/10 p-4 text-xs space-y-1.5">
                <p className="font-bold text-sky-300 uppercase tracking-wider">Odisha Studio HQ</p>
                <p className="text-slate-200">{COMPANY_INFO.address.full}</p>
                <p className="font-mono text-emerald-300">{COMPANY_INFO.phoneDisplay}</p>
              </div>

              {compact && (
                <Link
                  href="/about"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-brand py-3 text-sm font-semibold text-white hover:brightness-110 transition"
                >
                  <span>Read Full Story &amp; Team Vision</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </Reveal>
        </div>

        {/* Values Grid */}
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ABOUT_VALUES.map((val, idx) => {
            const Icon = VALUE_ICONS[idx % VALUE_ICONS.length];
            return (
              <StaggerItem key={val.title}>
                <SpotlightCard className="p-6 h-full">
                  <div className="h-11 w-11 rounded-xl bg-gradient-brand text-white flex items-center justify-center mb-4 shadow-md">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="text-lg font-extrabold text-brand-navy mb-2">{val.title}</h4>
                  <p className="text-sm text-slate-600 leading-relaxed">{val.description}</p>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
