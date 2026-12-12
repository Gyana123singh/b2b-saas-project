'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Check,
  GraduationCap,
  Home,
  ShoppingCart,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import { INDUSTRY_VERTICALS } from '@/data/platform-data';
import { SectionHeader } from '@/components/ui/Primitives';
import { Reveal } from '@/components/ui/MotionPrimitives';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  EDUCATION: GraduationCap,
  RESIDENTIAL_COLLEGE: Home,
  HEALTHCARE: Stethoscope,
  REAL_ESTATE: Building2,
  RETAIL_WHOLESALE: ShoppingCart,
  RESTAURANT_HOTEL: UtensilsCrossed,
  SERVICE_AGENCY: Briefcase,
};

export function IndustryShowcase() {
  const [selectedId, setSelectedId] = useState(INDUSTRY_VERTICALS[0].id);
  const current =
    INDUSTRY_VERTICALS.find((item) => item.id === selectedId) || INDUSTRY_VERTICALS[0];
  const ActiveIcon = ICON_MAP[current.id] || Sparkles;

  return (
    <section id="industries" className="relative py-24 lg:py-32 bg-[#F8FAFF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="7 Pre-Built Verticals + Custom Blueprints"
          title="One Unified SaaS Core."
          highlight="Tailored Industry Workspaces."
          description="Switch industries without rebuilding software. Each BusinessOS vertical ships with domain-specific workflows, role permissions, custom fields, and dedicated Web + Mobile portals."
          tone="brand"
          theme="light"
        />

        {/* Pill Tabs */}
        <Reveal>
          <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
            {INDUSTRY_VERTICALS.map((ind) => {
              const Icon = ICON_MAP[ind.id] || Sparkles;
              const active = ind.id === current.id;
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() => setSelectedId(ind.id)}
                  className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors border ${
                    active
                      ? 'text-white border-transparent shadow-md'
                      : 'text-brand-navy border-slate-200 bg-white hover:border-[#2255EE]/40'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="industry-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      style={{ backgroundColor: ind.accentColor }}
                      className="absolute inset-0 rounded-full shadow-lg"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4" />
                  <span className="relative z-10">{ind.name}</span>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Interactive Detail Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="surface-light-card rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Left Overview */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-3.5">
                <div
                  style={{ backgroundColor: current.accentColor }}
                  className="h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-md"
                >
                  <ActiveIcon className="w-6 h-6" />
                </div>
                <div>
                  <span
                    style={{ color: current.accentColor }}
                    className="text-xs font-mono font-bold uppercase tracking-wider"
                  >
                    {current.badge} • {current.code}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
                    {current.name}
                  </h3>
                </div>
              </div>

              <p className="text-base font-semibold text-[#2255EE]">{current.tagline}</p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {current.description}
              </p>

              {/* Included Modules */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Verified Modules Out of the Box
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {current.modules.map((mod) => (
                    <div
                      key={mod}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm font-medium text-brand-navy"
                    >
                      <Check className="w-4 h-4 shrink-0 text-[#0088FF]" />
                      <span>{mod}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Live Workspace Snapshot in Midnight Navy */}
            <div className="lg:col-span-5 rounded-2xl border border-[#2255EE]/25 bg-brand-navy text-white p-6 space-y-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-sky-300">
                    Reference Deployment
                  </p>
                  <p className="text-base font-bold text-white mt-0.5">{current.sampleTenant}</p>
                </div>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-white/10 text-sky-200">
                  {current.samplePlan}
                </span>
              </div>

              <div className="space-y-3">
                {current.liveMetrics.map((m) => (
                  <div
                    key={m.label}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1B3B]/80 px-4 py-3"
                  >
                    <div>
                      <p className="text-xs text-slate-300">{m.label}</p>
                      <p className="text-lg font-extrabold text-white">{m.value}</p>
                    </div>
                    <span className="text-xs font-mono text-emerald-300 bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-1 rounded-md">
                      {m.delta}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
                  Dedicated Role Access
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {current.roles.map((role) => (
                    <span
                      key={role}
                      className="text-xs px-2.5 py-1 rounded-lg border border-white/15 bg-white/10 text-slate-100"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
