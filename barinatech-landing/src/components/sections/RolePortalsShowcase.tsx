'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Shield, UserCheck } from 'lucide-react';
import { ROLE_PORTALS } from '@/data/platform-data';
import { SectionHeader } from '@/components/ui/Primitives';
import { Reveal } from '@/components/ui/MotionPrimitives';

export function RolePortalsShowcase() {
  const [activeId, setActiveId] = useState(ROLE_PORTALS[0].id);
  const current = ROLE_PORTALS.find((p) => p.id === activeId) || ROLE_PORTALS[0];

  return (
    <section id="portals" className="relative py-24 lg:py-32 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="34 RBAC Roles • 7 Dedicated Portals"
          title="Purpose-Built Experiences for"
          highlight="Every Stakeholder."
          description="Staff, faculty, wardens, parents, students, patients, clients, and hotel guests each receive a focused, permission-isolated portal across Web and Expo Mobile."
          tone="violet"
          theme="light"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Portal Selector List */}
          <Reveal className="lg:col-span-5 space-y-2.5">
            {ROLE_PORTALS.map((portal) => {
              const active = portal.id === current.id;
              return (
                <button
                  key={portal.id}
                  type="button"
                  onClick={() => setActiveId(portal.id)}
                  className={`w-full text-left relative rounded-2xl p-4 border transition-all ${
                    active
                      ? 'border-[#2255EE] bg-gradient-to-r from-blue-50 to-violet-50 shadow-sm'
                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <UserCheck
                        className={`w-4 h-4 ${active ? 'text-[#2255EE]' : 'text-slate-400'}`}
                      />
                      <span className="text-sm font-bold text-brand-navy">{portal.name}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">{portal.route}</span>
                  </div>
                </button>
              );
            })}
          </Reveal>

          {/* Active Portal Preview in Midnight Navy */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.28 }}
                className="surface-glass text-white rounded-3xl p-7 sm:p-9 h-full flex flex-col justify-between shadow-xl"
              >
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                    <div>
                      <span className="text-xs font-mono uppercase tracking-wider text-sky-300">
                        Portal Route: {current.route}
                      </span>
                      <h3 className="text-2xl font-bold text-white mt-1">{current.name}</h3>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-xs font-medium text-emerald-300">
                      <Shield className="w-3.5 h-3.5" />
                      <span>RouteGuard Enforced</span>
                    </div>
                  </div>

                  <p className="text-base text-slate-200 leading-relaxed">{current.headline}</p>

                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                      Included Portal Capabilities
                    </p>
                    {current.capabilities.map((cap) => (
                      <div
                        key={cap}
                        className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#040C1E]/60 px-4 py-3 text-sm text-slate-100"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#0088FF] shrink-0" />
                        <span>{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-white/10 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-300 mr-1">Enforced Role Keys:</span>
                  {current.roles.map((r) => (
                    <span
                      key={r}
                      className="font-mono text-[11px] px-2.5 py-1 rounded-md bg-[#2255EE]/25 border border-[#0088FF]/35 text-sky-200"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
