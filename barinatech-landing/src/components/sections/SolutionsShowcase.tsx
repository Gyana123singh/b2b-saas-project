'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Globe,
  Layers,
  MonitorSmartphone,
  Smartphone,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { CORE_SERVICES } from '@/data/platform-data';
import { SectionHeader } from '@/components/ui/Primitives';
import { Reveal } from '@/components/ui/MotionPrimitives';
import { useSmoothScroll } from '@/components/layout/SmoothScrollProvider';

const SERVICE_ICONS = {
  'web-apps': Globe,
  'mobile-apps': Smartphone,
  'unified-saas': Layers,
};

export function SolutionsShowcase() {
  const [activeId, setActiveId] = useState<'web-apps' | 'mobile-apps' | 'unified-saas'>('web-apps');
  const { scrollTo } = useSmoothScroll();
  const current = CORE_SERVICES.find((s) => s.id === activeId) || CORE_SERVICES[0];
  const ActiveIcon = SERVICE_ICONS[current.id];

  return (
    <section
      id="services"
      className="relative py-24 lg:py-32 bg-white border-y border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Software • SaaS • Digital Solutions"
          title="Websites, Mobile Apps &"
          highlight="One Unified SaaS Platform."
          description="BarinaTech delivers both bespoke Web & Mobile Application development and our flagship BusinessOS Unified SaaS Platform—engineered on one proven architecture."
          tone="brand"
          theme="light"
        />

        {/* Interactive 3-Pillar Selector */}
        <Reveal className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          {CORE_SERVICES.map((service) => {
            const Icon = SERVICE_ICONS[service.id];
            const isActive = service.id === current.id;
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => setActiveId(service.id)}
                className={`relative text-left rounded-2xl p-5 border transition-all ${
                  isActive
                    ? 'border-[#2255EE] bg-gradient-to-br from-blue-50/90 to-violet-50/90 shadow-lg shadow-blue-500/10'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div
                    className={`h-11 w-11 rounded-xl flex items-center justify-center bg-gradient-to-br ${service.gradient} text-white shadow-md`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-slate-200 text-brand-navy">
                    {service.highlightMetric.value}
                  </span>
                </div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2255EE]">
                  {service.badge}
                </p>
                <h3 className="text-base font-extrabold text-brand-navy mt-1">
                  {service.title}
                </h3>
              </button>
            );
          })}
        </Reveal>

        {/* Detailed Animated Service Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28 }}
            className="rounded-3xl bg-brand-navy text-white p-7 sm:p-10 shadow-[0_28px_70px_-24px_rgba(6,19,43,0.55)] border border-[#2255EE]/30 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-sky-300">
                <ActiveIcon className="w-4 h-4 text-[#0088FF]" />
                <span>{current.subtitle}</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {current.title}
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {current.description}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {current.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="font-mono text-xs px-3 py-1 rounded-lg bg-white/10 border border-white/15 text-sky-200"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="pt-2">
                <Link
                  href="/contact"
                  onClick={(e) => {
                    const el = document.querySelector('#contact');
                    if (el) {
                      e.preventDefault();
                      scrollTo('#contact');
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 hover:brightness-110 transition"
                >
                  <span>Build with {current.badge}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-[#0B1B3B]/90 border border-sky-400/20 p-6 space-y-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <MonitorSmartphone className="w-4 h-4" />
                  <span>Included Deliverables</span>
                </div>
                <span className="font-mono text-[11px] text-emerald-300">
                  {current.highlightMetric.label}
                </span>
              </div>

              {current.deliverables.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-slate-100"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0088FF] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
